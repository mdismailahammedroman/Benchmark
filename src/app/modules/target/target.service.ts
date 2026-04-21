/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from "../../helpers/AppError";
import { StatusCodes } from "http-status-codes";
import { User } from "../user/user.model";
import type { ITarget } from "./target.interface";
import { Section } from "../sections/section.model";
import { Target } from "./target.model";
import { QueryBuilder } from "../../utils/queryBuilder";
import { buildPaginationMeta, getPagination } from "../../utils/pagination";
import { Project } from "../project/project.model";

// ── create target  ─────────────────────
const createTarget = async (userId: string, payload: ITarget) => {
  const user = await User.findById(userId);

  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  // ✅ Check if section exists
  const section = await Section.findById(payload.section);
  if (!section) {
    throw new AppError(StatusCodes.NOT_FOUND, "Section not found");
  }

  // ✅ Check if project exists
  const project = await Project.findById(payload.project);
  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  // ✅ Check if section's company matches the user's company
  if (!section.company.equals(user.currentCompany)) {
    throw new AppError(StatusCodes.FORBIDDEN, "Unauthorized section");
  }

  // ✅ Check if the project and section belong to the same company
  if (!project.company.equals(section.company)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Project and section are not from the same company");
  }

  // ✅ Check if project and section are related
  if (!section.project.equals(project._id)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Section does not belong to the specified project");
  }

  // ✅ Auto order for the new target
  const lastTarget = await Target.findOne({ section: payload.section }).sort("-order");
  const order = lastTarget ? lastTarget.order + 1 : 1;

  const target = await Target.create({
    ...payload,
    company: user.currentCompany,
    order,
  });

  return target;
};
// ── list target  ─────────────────────
const targetList = async (userId: string, queryParams: Record<string, any>) => {
  const user = await User.findById(userId);

  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  // base query
  const baseQuery = Target.find({
    company: user.currentCompany,
    isDeleted: false,
  });

  // apply QueryBuilder (search/filter/sort/pagination)
  const queryBuilder = new QueryBuilder(baseQuery, queryParams)
    .search(["name"])
    .filter()
    .sort()
    .fields()
    .paginate();

  const targets = await queryBuilder.build();

  // total count (for pagination meta)
  const totalCount = await Target.countDocuments({
    company: user.currentCompany,
    isDeleted: false,
  });

  const { page, limit } = getPagination({
    page: queryParams.page,
    limit: queryParams.limit,
  });

  const meta = buildPaginationMeta(totalCount, page, limit);

  return {
    meta,
    data: targets,
  };
};
// ── get target by id ─────────────────────
const getTargetById = async (userId: string, targetId: string) => {
  const user = await User.findById(userId);

  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const target = await Target.findOne({
    _id: targetId,
    company: user.currentCompany,
    isDeleted: false,
  });

  if (!target) {
    throw new AppError(StatusCodes.NOT_FOUND, "Target not found");
  }

  return target;
};

// ── update target  ─────────────────────
const updateTarget = async (
  userId: string,
  targetId: string,
  payload: { name?: string },
) => {
  const user = await User.findById(userId);

  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const target = await Target.findOne({
    _id: targetId,
    company: user.currentCompany,
    isDeleted: false,
  });

  if (!target) {
    throw new AppError(StatusCodes.NOT_FOUND, "Target not found");
  }

  // ✅ only allow name update
  const updateData: Record<string, any> = {};

  if (payload.name !== undefined) {
    if (typeof payload.name !== "string") {
      throw new AppError(StatusCodes.BAD_REQUEST, "Name must be string");
    }

    updateData.name = payload.name.trim();
  }

  const updated = await Target.findByIdAndUpdate(targetId, updateData, {
    returnDocument: "after",
    runValidators: true,
  });

  return updated;
};

// ── delete target  ─────────────────────
const deleteTarget = async (userId: string, targetId: string) => {
  const user = await User.findById(userId);

  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }
  await Target.findByIdAndDelete(targetId);
};
// ── setBaseReading ─────────────────────
const setBaseReading = async (
  userId: string,
  targetId: string,
  payload: { easting: number; northing: number; level: number },
) => {
  const user = await User.findById(userId);
  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const target = await Target.findOne({
    _id: targetId,
    company: user.currentCompany,
    isDeleted: false,
  });

  if (!target) {
    throw new AppError(StatusCodes.NOT_FOUND, "Target not found");
  }

  const { easting, northing, level } = payload;
  if (
    typeof easting !== "number" ||
    typeof northing !== "number" ||
    typeof level !== "number"
  ) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "easting, northing, and level must be numbers",
    );
  }

  return Target.findByIdAndUpdate(
    targetId,
    {
      $set: {
        baseEasting: easting,
        baseNorthing: northing,
        baseLevel: level,
        hasBaseReading: true,
      },
    },
    { returnDocument: "after", runValidators: true },
  );
};

// ── CSV helpers ─────────────────────
interface CSVRow {
  name: string;
  easting: number;
  northing: number;
  level: number;
}

const parseCSVRows = (csv: string): CSVRow[] => {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "CSV must have a header row and at least one data row",
    );
  }

  const header = lines[0]!
    .toLowerCase()
    .split(",")
    .map((h) => h.trim());
  const nameIdx = header.indexOf("name");
  const eastingIdx = header.indexOf("easting");
  const northingIdx = header.indexOf("northing");
  const levelIdx = header.indexOf("level");

  if ([nameIdx, eastingIdx, northingIdx, levelIdx].includes(-1)) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "CSV must have columns: name, easting, northing, level",
    );
  }

  const rows: CSVRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]!.split(",").map((c) => c.trim());
    const name = cols[nameIdx] ?? "";
    if (!name) continue;

    const easting = parseFloat(cols[eastingIdx] ?? "");
    const northing = parseFloat(cols[northingIdx] ?? "");
    const level = parseFloat(cols[levelIdx] ?? "");

    if (isNaN(easting) || isNaN(northing) || isNaN(level)) {
      throw new AppError(
        StatusCodes.BAD_REQUEST,
        `Row ${i + 1}: easting, northing, level must be valid numbers`,
      );
    }

    rows.push({ name, easting, northing, level });
  }

  return rows;
};
const escapeRegex = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// ── uploadBaseReadingsCSV ─────────────────────

const uploadBaseReadingsCSV = async (
  userId: string,
  _projectId: string,
  csvContent: string,
) => {
  const user = await User.findById(userId);
  if (!user?.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const rows = parseCSVRows(csvContent);

  const updated: any[] = [];
  const notFound: string[] = [];

  for (const row of rows) {
    const target = await Target.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(row.name)}$`, "i") },
      company: user.currentCompany,
      isDeleted: false,
    });

    if (!target) {
      notFound.push(row.name);
      continue;
    }

    const updatedTarget = await Target.findByIdAndUpdate(
      target._id,
      {
        $set: {
          baseEasting: row.easting,
          baseNorthing: row.northing,
          baseLevel: row.level,
          hasBaseReading: true,
        },
      },
      { returnDocument: "after", runValidators: true },
    );

    updated.push({
      targetName: updatedTarget?.name,
      easting: updatedTarget?.baseEasting,
      northing: updatedTarget?.baseNorthing,
      level: updatedTarget?.baseLevel,
      status: "updated",
    });
  }

  return {
    updatedCount: updated.length,
    updated,
    notFound,
  };
};

// ── getBaseReadingsTemplate ─────────────────────
const getBaseReadingsTemplate = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const targets = await Target.find({
    company: user.currentCompany,
    isDeleted: false,
  })
    .select("name baseEasting baseNorthing baseLevel hasBaseReading")
    .sort("order")
    .lean();

  return targets.map((t) => ({
    name: t.name,
    easting: t.baseEasting ?? null,
    northing: t.baseNorthing ?? null,
    level: t.baseLevel ?? null,
    hasBaseReading: t.hasBaseReading,
  }));
};

export const targetServices = {
  createTarget,
  targetList,
  getTargetById,
  updateTarget,
  deleteTarget,
  setBaseReading,
  uploadBaseReadingsCSV,
  getBaseReadingsTemplate,
};
