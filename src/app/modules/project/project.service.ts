// modules/project/project.service.ts
import { QueryBuilder } from "./../../utils/queryBuilder";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../../helpers/AppError";
import { User } from "../user/user.model";
import { Project } from "./project.model";
import { ProjectStatus, type IProject } from "./project.interface";
import { UserStatus } from "../user/user.interface";
import { buildPaginationMeta, getPagination } from "../../utils/pagination";
import { Target } from "../target/target.model";
import { SurveyReading } from "../surveyReading/survey.model";
import { Section } from "../sections/section.model"; // ✅ Fixed: import Section
import { Types } from "mongoose";

// ── createProject ─────────────────────────────
const createProjectIntoDB = async (
  userId: string,
  payload: Partial<IProject>,
) => {
  const user = await User.findById(userId).populate("currentCompany");

  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  if (!user.currentCompany) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Please select a company before creating a project.",
    );
  }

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

// ── myProject ─────────────────────────────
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

// ── listProjects (Admin only) ─────────────────────────────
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

// ── Get Single Project (with authorization) ────────────────────────
const getProject = async (projectId: string, userId: string, userRole: string) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  // Check authorization: admin or owner
  if (userRole !== "admin" && project.owner.toString() !== userId) {
    throw new AppError(StatusCodes.FORBIDDEN, "Not authorized to view this project");
  }

  return project;
};

// ── Update Project ────────────────────────────
const updateProject = async (projectId: string, projectData: Partial<IProject>) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  const result = await Project.findByIdAndUpdate(
    projectId,
    { ...projectData },
    { runValidators: true, returnDocument: "after" }
  );
  return result;
};

// ── Update Additional Info ────────────────────
const updateAdditionalInfo = async (projectId: string, additionalInfo: string) => {
  return Project.findByIdAndUpdate(
    projectId,
    { additionalInfo },
    { new: true }
  );
};

// ── calculateProjectStatus ────────────────────────────
const calculateProjectStatus = async (projectId: string) => {
  const targets = await Target.find({ project: projectId, isDeleted: false });

  let hasAlert = false;
  let hasWarning = false;

  for (const target of targets) {
    const latestReading = await SurveyReading.findOne({ target: target._id })
      .sort({ surveyDate: -1 });

    if (latestReading?.ragStatus) {
      if (
        latestReading.ragStatus.easting === "red" ||
        latestReading.ragStatus.northing === "red" ||
        latestReading.ragStatus.level === "red"
      ) {
        hasAlert = true;
        break;
      }
      if (
        latestReading.ragStatus.easting === "amber" ||
        latestReading.ragStatus.northing === "amber" ||
        latestReading.ragStatus.level === "amber"
      ) {
        hasWarning = true;
      }
    }
  }

  let status = "NORMAL";
  if (hasAlert) status = "ALERT";
  else if (hasWarning) status = "WARNING";

  return status;
};

// ── Delete Project (Hard Delete) ─────────────────────
const deleteProject = async (projectId: string) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }
  return await Project.findByIdAndDelete(projectId);
};

// ── Archive Project ────────────────────────────
const archiveProject = async (projectId: string, userId: string) => {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError(404, "Project not found");
  if (project.owner.toString() !== userId) throw new AppError(403, "Not authorized");

  project.status = ProjectStatus.ARCHIVED;
  project.archivedAt = new Date();
  project.archivedBy = new Types.ObjectId(userId);
  await project.save();

  return project;
};

// ── Reinstate Project ────────────────────────────
const reinstateProject = async (projectId: string, userId: string) => {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError(404, "Project not found");
  if (project.owner.toString() !== userId) throw new AppError(403, "Not authorized");

  project.status = ProjectStatus.LIVE;
  project.archivedAt = null;
  project.archivedBy = null;
  await project.save();

  return project;
};

// // ── Upload Drawings ────────────────────────────
// const uploadDrawings = async (projectId: string, fileData: any, userId: string) => {
//   // This is a placeholder - implement with cloudinary or local storage
//   return { message: "Drawing uploaded successfully" };
// };

// // ── Delete Drawing ────────────────────────────
// const deleteDrawing = async (drawingId: string, userId: string) => {
//   return { message: "Drawing deleted successfully" };
// };

// ── getProjectOverview ────────────────────────────
const getProjectOverview = async (projectId: string) => {
  const project = await Project.findById(projectId);
  if (!project) throw new AppError(404, "Project not found");

  const sections = await Section.find({ project: projectId, isDeleted: false });
  const targets = await Target.find({ project: projectId, isDeleted: false });

  const latestReading = await SurveyReading.findOne({ project: projectId })
    .sort({ surveyDate: -1 });

  let warningCount = 0, alertCount = 0;
  let sectionsWithWarning = 0, sectionsWithAlert = 0;

  for (const section of sections) {
    const sectionTargets = targets.filter(t => t.section?.toString() === section._id.toString());
    let sectionHasWarning = false, sectionHasAlert = false;

    for (const target of sectionTargets) {
      const latest = await SurveyReading.findOne({ target: target._id })
        .sort({ surveyDate: -1 });

      if (latest?.ragStatus) {
        if (latest.ragStatus.easting === "red" || latest.ragStatus.northing === "red" || latest.ragStatus.level === "red") {
          alertCount++;
          sectionHasAlert = true;
        } else if (latest.ragStatus.easting === "amber" || latest.ragStatus.northing === "amber" || latest.ragStatus.level === "amber") {
          warningCount++;
          sectionHasWarning = true;
        }
      }
    }

    if (sectionHasAlert) sectionsWithAlert++;
    else if (sectionHasWarning) sectionsWithWarning++;
  }

  const warningMm = (project.thresholds?.eastingWarning || 0.005) * 1000;
  const alertMm = (project.thresholds?.eastingAlert || 0.008) * 1000;

  return {
    projectName: project.name,
    address: project.address,
    reference: project.reference,
    lastSurveyDate: latestReading?.surveyDate || project.lastSurveyDate,
    totalSections: sections.length,
    liveTargets: targets.length,
    warningTargets: warningCount,
    alertTargets: alertCount,
    sectionsWithWarning,
    sectionsWithAlert,
    projectStatus: alertCount > 0 ? "ALERT" : (warningCount > 0 ? "WARNING" : "NORMAL"),
    frequency: project.frequency,
    instrumentation: project.instrumentation,
    triggerLimits: {
      alert: {
        easting: `>= ${alertMm}mm`,
        northing: `>= ${alertMm}mm`,
        level: `>= ${alertMm}mm`,
      },
      warning: {
        easting: `>= ${warningMm}mm`,
        northing: `>= ${warningMm}mm`,
        level: `>= ${warningMm}mm`,
      },
      normal: {
        easting: `< ${warningMm}mm`,
        northing: `< ${warningMm}mm`,
        level: `< ${warningMm}mm`,
      },
    },
    additionalInfo: project.additionalInfo,
  };
};

// ── getProjectSummary ────────────────────────────
const getProjectSummary = async (projectId: string) => {
  const overview = await getProjectOverview(projectId);
  return {
    ...overview,
    createdAt: (await Project.findById(projectId))?.createdAt,
    updatedAt: (await Project.findById(projectId))?.updatedAt,
  };
};

export const projectServices = {
  createProjectIntoDB,
  myProject,
  listProjects,
  getProject,
  updateProject,
  updateAdditionalInfo,
  calculateProjectStatus,
  deleteProject,
  getProjectOverview,
  getProjectSummary,
  archiveProject,
  reinstateProject,
  // uploadDrawings,
  // deleteDrawing,
};