/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from "../../helpers/AppError";
import { StatusCodes } from "http-status-codes";
import { User } from "../user/user.model";
import type { ITarget } from "./target.interface";
import { Section } from "../sections/section.model";
import { Target } from "./target.model";
import { QueryBuilder } from "../../utils/queryBuilder";
import { buildPaginationMeta, getPagination } from "../../utils/pagination";

// ── create target  ─────────────────────
const createTarget = async (userId: string, payload: ITarget) => {
  const user = await User.findById(userId);

  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  // ✅ check section exists
  const section = await Section.findById(payload.section);

  if (!section) {
    throw new AppError(StatusCodes.NOT_FOUND, "Section not found");
  }

  // ✅ company validation
  if (!section.company.equals(user.currentCompany)) {
    throw new AppError(StatusCodes.FORBIDDEN, "Unauthorized");
  }

  // 🔥 IMPORTANT: limit 3 targets per section
  const count = await Target.countDocuments({
    section: payload.section,
    isDeleted: false,
  });

  if (count >= 3) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Maximum 3 targets allowed per section",
    );
  }

  // ✅ auto order
  const last = await Target.findOne({ section: payload.section }).sort(
    "-order",
  );
  const order = last ? last.order + 1 : 1;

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



export const targetServices = {
  createTarget,
  targetList,
  getTargetById,
  updateTarget,
};
