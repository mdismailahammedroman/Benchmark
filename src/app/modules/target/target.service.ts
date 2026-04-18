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
      "Maximum 3 targets allowed per section"
    );
  }

  // ✅ auto order
  const last = await Target.findOne({ section: payload.section }).sort("-order");
  const order = last ? last.order + 1 : 1;

  const target = await Target.create({
    ...payload,
    company: user.currentCompany,
    order,
  });

  return target;
};


// ── list target  ───────────────────── 
const targetList = async (
  userId: string,
  queryParams: Record<string, any>
) => {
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


export const targetServices={
  createTarget,
  targetList,
}