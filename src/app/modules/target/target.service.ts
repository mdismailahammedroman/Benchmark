import { AppError } from "../../helpers/AppError";
import { StatusCodes } from "http-status-codes";
import { User } from "../user/user.model";
import type { ITarget } from "./target.interface";
import { Section } from "../sections/section.model";
import { Target } from "./target.model";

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

export const targetServices={
  createTarget,
}