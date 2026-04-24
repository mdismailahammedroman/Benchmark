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
import { Section } from "../sections/section.model";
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
    status: ProjectStatus.LIVE,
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
  const project = await Project.findOne({
    _id: projectId,
    isDeleted: false,
  });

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
  const project = await Project.findOne({
    _id: projectId,
    isDeleted: false,
  });

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  const result = await Project.findByIdAndUpdate(
    projectId,
    { ...projectData },
    { runValidators: true, new: true }
  );
  return result;
};

// ── Update Additional Info ────────────────────
const updateAdditionalInfo = async (projectId: string, additionalInfo: string) => {
  const project = await Project.findOne({
    _id: projectId,
    isDeleted: false,
  });

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  return Project.findByIdAndUpdate(
    projectId,
    { additionalInfo },
    { new: true }
  );
};

const getAdditionalInfo = async (projectId: string) => {
  if (!Types.ObjectId.isValid(projectId)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Invalid project ID");
  }

  const project = await Project.findOne({
    _id: projectId,
    isDeleted: false,
  }).select("additionalInfo");

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  return {
    projectId: project._id,
    additionalInfo: project.additionalInfo || "",
  };
};

// ── calculateProjectStatus ────────────────────────────
const calculateProjectStatus = async (projectId: string): Promise<string> => {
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

  if (hasAlert) return "ALERT";
  if (hasWarning) return "WARNING";
  return "NORMAL";
};

// ── Delete Project (Hard Delete) ─────────────────────
const deleteProject = async (projectId: string) => {
  const project = await Project.findOne({
    _id: projectId,
    isDeleted: false,
  });

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  // Check if project has any survey readings
  const surveyCount = await SurveyReading.countDocuments({
    project: projectId,
    isDeleted: false,
  });

  if (surveyCount > 0) {
    throw new AppError(
      StatusCodes.CONFLICT,
      `Cannot delete project with ${surveyCount} survey readings. Archive or delete readings first.`,
    );
  }

  return await Project.findByIdAndDelete(projectId);
};

// ── Archive Project ────────────────────────────
const archiveProject = async (projectId: string, userId: string) => {
  const project = await Project.findOne({
    _id: projectId,
    isDeleted: false,
  });

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  if (project.owner.toString() !== userId) {
    throw new AppError(StatusCodes.FORBIDDEN, "Not authorized to archive this project");
  }

  if (project.status === ProjectStatus.ARCHIVED) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Project is already archived");
  }

  project.status = ProjectStatus.ARCHIVED;
  project.archivedAt = new Date();
  project.archivedBy = new Types.ObjectId(userId);
  await project.save();

  return project;
};

// ── Reinstate Project ────────────────────────────
const reinstateProject = async (projectId: string, userId: string) => {
  const project = await Project.findOne({
    _id: projectId,
    isDeleted: false,
  });

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  if (project.owner.toString() !== userId) {
    throw new AppError(StatusCodes.FORBIDDEN, "Not authorized to reinstate this project");
  }

  if (project.status === ProjectStatus.LIVE) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Project is already live");
  }

  project.status = ProjectStatus.LIVE;
  project.archivedAt = null;
  project.archivedBy = null;
  await project.save();

  return project;
};

// ── getProjectOverview ────────────────────────────
const getProjectOverview = async (projectId: string) => {
  const project = await Project.findOne({
    _id: projectId,
    isDeleted: false,
  });

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  const sections = await Section.find({ project: projectId, isDeleted: false });
  const targets = await Target.find({ project: projectId, isDeleted: false });

  const latestReading = await SurveyReading.findOne({ project: projectId })
    .sort({ surveyDate: -1 });

  let warningCount = 0;
  let alertCount = 0;
  let sectionsWithWarning = 0;
  let sectionsWithAlert = 0;

  for (const section of sections) {
    const sectionTargets = targets.filter(
      (t) => t.section?.toString() === section._id.toString()
    );
    let sectionHasWarning = false;
    let sectionHasAlert = false;

    for (const target of sectionTargets) {
      const latest = await SurveyReading.findOne({ target: target._id })
        .sort({ surveyDate: -1 });

      if (latest?.ragStatus) {
        if (
          latest.ragStatus.easting === "red" ||
          latest.ragStatus.northing === "red" ||
          latest.ragStatus.level === "red"
        ) {
          alertCount++;
          sectionHasAlert = true;
        } else if (
          latest.ragStatus.easting === "amber" ||
          latest.ragStatus.northing === "amber" ||
          latest.ragStatus.level === "amber"
        ) {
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

  const projectStatus = alertCount > 0 ? "ALERT" : (warningCount > 0 ? "WARNING" : "NORMAL");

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
    projectStatus,
    frequency: project.frequency,
    instrumentation: project.instrumentation,
    triggerLimits: {
      alert: {
        easting: `>= ${alertMm}mm`,
        northing: `>= ${alertMm}mm`,
        level: `>= ${alertMm}mm`,
        value: {
          easting: project.thresholds?.eastingAlert || 0.008,
          northing: project.thresholds?.northingAlert || 0.008,
          level: project.thresholds?.levelAlert || 0.008,
        },
      },
      warning: {
        easting: `>= ${warningMm}mm`,
        northing: `>= ${warningMm}mm`,
        level: `>= ${warningMm}mm`,
        value: {
          easting: project.thresholds?.eastingWarning || 0.005,
          northing: project.thresholds?.northingWarning || 0.005,
          level: project.thresholds?.levelWarning || 0.005,
        },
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
  const project = await Project.findOne({
    _id: projectId,
    isDeleted: false,
  });

  if (!project) {
    throw new AppError(StatusCodes.NOT_FOUND, "Project not found");
  }

  const overview = await getProjectOverview(projectId);
  const targetCount = await Target.countDocuments({ project: projectId, isDeleted: false });
  const sectionCount = await Section.countDocuments({ project: projectId, isDeleted: false });
  const surveyCount = await SurveyReading.countDocuments({ project: projectId, isDeleted: false });

  return {
    ...overview,
    projectId: project._id,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    statistics: {
      totalTargets: targetCount,
      totalSections: sectionCount,
      totalSurveys: surveyCount,
    },
  };
};

export const projectServices = {
  createProjectIntoDB,
  myProject,
  listProjects,
  getProject,
  updateProject,
  updateAdditionalInfo,
  getAdditionalInfo,
  calculateProjectStatus,
  deleteProject,
  getProjectOverview,
  getProjectSummary,
  archiveProject,
  reinstateProject,
};