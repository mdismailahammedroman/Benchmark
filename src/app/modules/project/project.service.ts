import { QueryBuilder } from "./../../utils/queryBuilder";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../../helpers/AppError";
import { User } from "../user/user.model";
import { Project } from "./project.model";
import type { IProject } from "./project.interface";
import { UserStatus } from "../user/user.interface";
import { buildPaginationMeta, getPagination } from "../../utils/pagination";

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
const companyId = user.currentCompany._id || user.currentCompany;
const duplicate = await Project.findOne({
  name: payload.name,
  company: companyId,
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

const listProjects = async (
  userId: string,
  queryParams: Record<string, unknown>,
) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  if (user.status !== UserStatus.ACTIVE) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "User not active");
  }

  const { page, limit } = getPagination({
    page: queryParams.page as string,
    limit: queryParams.limit as string,
  });

  const baseQuery = Project.find({ isDeleted: false });

  const queryBuilder = new QueryBuilder(baseQuery, queryParams)
    .search(["name", "reference"])
    .filter()
    .sort()
    .fields()
    .paginate();

  const projects = await queryBuilder.build();

  const totalCount = await Project.countDocuments({
    isDeleted: false,
  });

  const meta = buildPaginationMeta(totalCount, page, limit);

  return {
    data: projects,
    meta,
  };
};

// ── Get Single Project ────────────────────────

const getProject = async (projectId: string) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Project not found");
  }
  return project;
};

// ── Update Project ────────────────────────────

const updateProject = async (projectId: string, projectData:Partial<IProject>) => {
  const project=await Project.findById(projectId)
  if(!project){
    throw new AppError(StatusCodes.BAD_REQUEST, "project not found")

  }
  const result=await Project.findByIdAndUpdate( projectId,
    {...projectData},
    {runValidators:true, returnDocument:"after"}

  )
    return result
  };


  // ── Update Additional Info ────────────────────
const updateAdditionalInfo = async (
  projectId: string,
  additionalInfo: string,
) => {
  return Project.findByIdAndUpdate(
    projectId,
    { additionalInfo },
    { new: true },
  );
};

// ── Delete Project  ─────────────────────
  const deleteProject = async (projectId: string, ) => {
  const project = await Project.findById(projectId);

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

return await Project.findByIdAndDelete(projectId);

};





export const projectServices = {
  createProjectIntoDB,
  myProject,
  listProjects,
  getProject,
  updateProject,
  updateAdditionalInfo,
  deleteProject,

  // archiveProject,
  // reinstateProject,
  // uploadDrawings,
  // deleteDrawing,
};

// getProjectSummary, after Finished project then implement this 