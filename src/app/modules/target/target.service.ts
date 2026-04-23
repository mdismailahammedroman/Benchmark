// modules/target/target.service.ts
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from "../../helpers/AppError";
import { StatusCodes } from "http-status-codes";
import { User } from "../user/user.model";
import type { ICreateTargetInput, IUpdateTargetInput, ISetBaseReadingInput } from "./target.interface";
import { Section } from "../sections/section.model";
import { Target } from "./target.model";
import { QueryBuilder } from "../../utils/queryBuilder";
import { buildPaginationMeta, getPagination } from "../../utils/pagination";
import { SurveyReading } from "../surveyReading/survey.model";
import { escapeRegex, parseCSVRows } from "../../helpers/csvUploadHelpers";
import { Project } from "../project/project.model";

// ── create target ─────────────────────
const createTarget = async (userId: string, payload: ICreateTargetInput) => {
  // 1. User check
  const user = await User.findById(userId);
  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  // 2. Section check
  const section = await Section.findById(payload.section);
  if (!section) {
    throw new AppError(StatusCodes.NOT_FOUND, "Section not found");
  }

  // 3. Authorization check
  if (!section.company.equals(user.currentCompany)) {
    throw new AppError(StatusCodes.FORBIDDEN, "Unauthorized section");
  }

  // 4. Get project from section
  const project = await Project.findById(section.project);
  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  // 5. ✅ Check duplicate target name in SAME PROJECT (not just section)
  const existingTarget = await Target.findOne({
    name: { $regex: new RegExp(`^${payload.name}$`, 'i') }, // case-insensitive
    project: project._id,
    isDeleted: false,
  });

  if (existingTarget) {
    throw new AppError(
      StatusCodes.CONFLICT, 
      `Target name "${payload.name}" already exists in this project. Please use a different name.`
    );
  }

  // 6. Auto order calculation for section
  const lastTarget = await Target.findOne({ 
    section: payload.section, 
    isDeleted: false 
  }).sort("-order");
  
  const order = lastTarget ? lastTarget.order + 1 : 1;

  // 7. Create target
  const target = await Target.create({
    name: payload.name,
    project: project._id,
    section: payload.section,
    company: user.currentCompany,
    order,
    baseEasting: null,
    baseNorthing: null,
    baseLevel: null,
    hasBaseReading: false,
    firstSurveyedDate: null,
    lastSurveyedDate: null,
  });

  return target;
};

// ── list targets ─────────────────────
const targetList = async (userId: string, queryParams: Record<string, any>) => {
  const user = await User.findById(userId);

  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const baseQuery = Target.find({
    company: user.currentCompany,
    isDeleted: false,
  });

  const queryBuilder = new QueryBuilder(baseQuery, queryParams)
    .search(["name"])
    .filter()
    .sort()
    .fields()
    .paginate();

  const targets = await queryBuilder.build();

  const totalCount = await Target.countDocuments({
    company: user.currentCompany,
    isDeleted: false,
  });

  const { page, limit } = getPagination({
    page: queryParams.page,
    limit: queryParams.limit,
  });

  const meta = buildPaginationMeta(totalCount, page, limit);

  return { meta, data: targets };
};

// ── get targets by section ─────────────────────
const getTargetsBySection = async (userId: string, sectionId: string) => {
  const user = await User.findById(userId);
  if (!user?.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const section = await Section.findById(sectionId);
  if (!section) {
    throw new AppError(StatusCodes.NOT_FOUND, "Section not found");
  }

  if (!section.company.equals(user.currentCompany)) {
    throw new AppError(StatusCodes.FORBIDDEN, "Unauthorized section");
  }

  const targets = await Target.find({
    section: sectionId,
    company: user.currentCompany,
    isDeleted: false,
  }).sort({ order: 1 });

  return targets;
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
  }).populate("project", "name reference")
    .populate("section", "name");

  if (!target) {
    throw new AppError(StatusCodes.NOT_FOUND, "Target not found");
  }

  return target;
};

// ── update target ─────────────────────
const updateTarget = async (
  userId: string,
  targetId: string,
  payload: IUpdateTargetInput,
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

  const updateData: Record<string, any> = {};

  if (payload.name !== undefined) {
    if (typeof payload.name !== "string") {
      throw new AppError(StatusCodes.BAD_REQUEST, "Name must be string");
    }
    
    // Check duplicate name in same section
    const existingTarget = await Target.findOne({
      name: payload.name.trim(),
      section: target.section,
      isDeleted: false,
      _id: { $ne: targetId },
    });
    
    if (existingTarget) {
      throw new AppError(StatusCodes.CONFLICT, `Target with name "${payload.name}" already exists in this section`);
    }
    
    updateData.name = payload.name.trim();
  }

  if (payload.section !== undefined) {
    const newSection = await Section.findById(payload.section);
    if (!newSection) {
      throw new AppError(StatusCodes.NOT_FOUND, "New section not found");
    }
    
    if (!newSection.company.equals(user.currentCompany)) {
      throw new AppError(StatusCodes.FORBIDDEN, "Unauthorized section");
    }
    
    updateData.section = payload.section;
    
    // Reorder in new section
    const lastTarget = await Target.findOne({ 
      section: payload.section, 
      isDeleted: false 
    }).sort("-order");
    updateData.order = lastTarget ? lastTarget.order + 1 : 1;
  }

  const updated = await Target.findByIdAndUpdate(targetId, updateData, {
    returnDocument: "after",
    runValidators: true,
  });

  return updated;
};

// ── delete target (with reading check) ─────────────────────
const deleteTarget = async (userId: string, targetId: string) => {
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

  // ✅ Check if target has survey readings
  const readingCount = await SurveyReading.countDocuments({
    target: targetId,
    isDeleted: false,
  });

  if (readingCount > 0) {
    throw new AppError(
      StatusCodes.CONFLICT,
      `Cannot delete target with ${readingCount} survey reading(s). Delete readings first.`
    );
  }

  // ✅ Soft delete
  await Target.findByIdAndUpdate(targetId, {
    isDeleted: true,
    deletedAt: new Date(),
  });

  return { message: "Target deleted successfully" };
};

// ── setBaseReading ─────────────────────
const setBaseReading = async (
  userId: string,
  targetId: string,
  payload: ISetBaseReadingInput,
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

// ── update last surveyed date (called from survey service) ─────────────────────
const updateLastSurveyedDate = async (targetId: string) => {
  return Target.findByIdAndUpdate(targetId, {
    $set: { lastSurveyedDate: new Date() },
    $setOnInsert: { firstSurveyedDate: new Date() },
  });
};

// ── update first surveyed date (called from survey service) ─────────────────────
const updateFirstSurveyedDate = async (targetId: string) => {
  const target = await Target.findById(targetId);
  if (target && !target.firstSurveyedDate) {
    await Target.findByIdAndUpdate(targetId, {
      firstSurveyedDate: new Date(),
    });
  }
};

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
  const skipped: string[] = [];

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

    if (target.hasBaseReading) {
      skipped.push(row.name);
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
    notFoundCount: notFound.length,
    skippedCount: skipped.length,
    updated,
    notFound,
    skipped,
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

// ── bulk create targets ─────────────────────
// ── bulk create targets (FIXED) ─────────────────────
const bulkCreateTargets = async (
  userId: string,
  sectionId: string,
  targetNames: string[]
) => {
  const user = await User.findById(userId);
  if (!user?.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const section = await Section.findById(sectionId);
  if (!section) {
    throw new AppError(StatusCodes.NOT_FOUND, "Section not found");
  }

  if (!section.company.equals(user.currentCompany)) {
    throw new AppError(StatusCodes.FORBIDDEN, "Unauthorized section");
  }

  // ✅ Get project ID from section
  const projectId = section.project;

  const createdTargets = [];
  const existingNames = [];

  for (const targetName of targetNames) {
    const existing = await Target.findOne({
      name: targetName,
      section: sectionId,
      isDeleted: false,
    });

    if (existing) {
      existingNames.push(targetName);
      continue;
    }

    const lastTarget = await Target.findOne({ section: sectionId, isDeleted: false }).sort("-order");
    const order = lastTarget ? lastTarget.order + 1 : 1;

    // ✅ FIXED: Added project field
    const target = await Target.create({
      name: targetName,
      project: projectId,        // ✅ Added project ID
      section: sectionId,
      company: user.currentCompany,
      order,
      firstSurveyedDate: null,
      lastSurveyedDate: null,
    });

    createdTargets.push(target);
  }

  return {
    created: createdTargets,
    existing: existingNames,
    createdCount: createdTargets.length,
    existingCount: existingNames.length,
  };
};

export const targetServices = {
  createTarget,
  targetList,
  getTargetsBySection,
  getTargetById,
  updateTarget,
  deleteTarget,
  setBaseReading,
  updateLastSurveyedDate,
  updateFirstSurveyedDate,
  uploadBaseReadingsCSV,
  getBaseReadingsTemplate,
  bulkCreateTargets,
};