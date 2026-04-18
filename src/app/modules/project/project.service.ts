import { StatusCodes } from "http-status-codes";
import { AppError } from "../../helpers/AppError";
import { User } from "../user/user.model";
import { Project } from "./project.model";
import type { IProject } from "./project.interface";

// ── createProject ─────────────────────────────
const createProjectIntoDB = async (
  userId: string,
  payload: Partial<IProject>,
) => {
  // ✅ Fetch company from user's activeCompany — never trust client to send it
  const user = await User.findById(userId).populate("currentCompany");

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  if (!user.currentCompany) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Please select a company before creating a project. " +
        "Use POST /api/v1/companies/select or POST /api/v1/companies to create one.",
    );
  }

  // Check for duplicate project name within the same company
  const duplicate = await Project.findOne({
    name: payload.name,
    company: user.currentCompany,
    isDeleted: false,
  });

  if (duplicate) {
    throw new AppError(
      StatusCodes.CONFLICT,
      "A project with this name already exists in your company",
    );
  }

  const project = await Project.create({
    ...payload,
    owner: userId,
    company: user.currentCompany,
    status: "live",
  });

  return project;
};
// ──  myProject─────────────────────────────
const myProject = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user?.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select a company first");
  }

  return Project.find({
    company: user.currentCompany,
    isDeleted: false,
  }).sort({ createdAt: -1 });
};
// ── listProjects ─────────────────────────────

const listProjects=async()=>{

}
export const projectServices = {
  createProjectIntoDB,
  myProject,
  listProjects,
};
