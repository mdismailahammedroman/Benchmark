// modules/surveyReading/survey.service.ts
/* eslint-disable @typescript-eslint/no-explicit-any */
import { StatusCodes } from "http-status-codes";
import { AppError } from "../../helpers/AppError";
import { User } from "../user/user.model";
import type {
  ICreateSurveyReadingPayload,
  IUpdateSurveyReadingPayload,
} from "./survey.interface";
import { Section } from "../sections/section.model";
import { Project } from "../project/project.model";
import { SurveyReading } from "./survey.model";
import { Target } from "../target/target.model";
import { escapeRegex, parseCSVRows } from "../../helpers/csvUploadHelpers";
import mongoose from "mongoose";

type RAGColor = "green" | "amber" | "red";

// ── getRAGStatus Helper ─────────────────────
const getRAGStatus = (
  movement: number,
  warningThreshold: number,
  alertThreshold: number,
): RAGColor => {
  const absMovement = Math.abs(movement);

  if (absMovement >= alertThreshold) {
    return "red";
  }
  if (absMovement >= warningThreshold) {
    return "amber";
  }
  return "green";
};

// ── createSurveyReading ─────────────────────
const createSurveyReading = async (
  userId: string,
  payload: ICreateSurveyReadingPayload,
) => {
  const user = await User.findById(userId);

  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const companyId = user.currentCompany.toString();

  const target = await Target.findOne({
    _id: payload.target,
    company: companyId,
    isDeleted: false,
  });

  if (!target) {
    throw new AppError(StatusCodes.NOT_FOUND, "Target not found");
  }

  const section = await Section.findOne({
    _id: target.section,
    company: companyId,
  });

  if (!section) {
    throw new AppError(StatusCodes.NOT_FOUND, "Section not found");
  }

  const project = await Project.findOne({
    _id: target.project,
    company: companyId,
    isDeleted: false,
  });

  if (!project) {
    throw new AppError(StatusCodes.FORBIDDEN, "Unauthorized project");
  }

  if (
    target.baseEasting == null ||
    target.baseNorthing == null ||
    target.baseLevel == null
  ) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Target base readings missing. Please set base readings first.",
    );
  }

  const baseReadings = {
    easting: target.baseEasting,
    northing: target.baseNorthing,
    level: target.baseLevel,
  };

  const surveyReadings = {
    easting: payload.easting,
    northing: payload.northing,
    level: payload.level,
  };

  // Calculate movement in meters
  const movementFromBaseMeters = {
    easting: surveyReadings.easting - baseReadings.easting,
    northing: surveyReadings.northing - baseReadings.northing,
    level: surveyReadings.level - baseReadings.level,
  };

  // ✅ Convert to mm for response (and optionally store both)
  const movementFromBaseMM = {
    easting: Math.round(movementFromBaseMeters.easting * 1000 * 100) / 100, // 2 decimal places
    northing: Math.round(movementFromBaseMeters.northing * 1000 * 100) / 100,
    level: Math.round(movementFromBaseMeters.level * 1000 * 100) / 100,
  };

  // Get previous reading
  const previousReading = await SurveyReading.findOne({
    target: payload.target,
    isDeleted: false,
  }).sort({ surveyDate: -1 });

  let movementFromPreviousMeters = { easting: 0, northing: 0, level: 0 };
  let movementFromPreviousMM = { easting: 0, northing: 0, level: 0 };

  if (previousReading) {
    movementFromPreviousMeters = {
      easting: surveyReadings.easting - previousReading.surveyReadings.easting,
      northing:
        surveyReadings.northing - previousReading.surveyReadings.northing,
      level: surveyReadings.level - previousReading.surveyReadings.level,
    };
    movementFromPreviousMM = {
      easting:
        Math.round(movementFromPreviousMeters.easting * 1000 * 100) / 100,
      northing:
        Math.round(movementFromPreviousMeters.northing * 1000 * 100) / 100,
      level: Math.round(movementFromPreviousMeters.level * 1000 * 100) / 100,
    };
  }

  // RAG Status calculation using meters (thresholds are in meters)
  const thresholds = project.thresholds;
  const warningE = thresholds?.eastingWarning ?? 0.005;
  const warningN = thresholds?.northingWarning ?? 0.005;
  const warningZ = thresholds?.levelWarning ?? 0.005;
  const alertE = thresholds?.eastingAlert ?? 0.008;
  const alertN = thresholds?.northingAlert ?? 0.008;
  const alertZ = thresholds?.levelAlert ?? 0.008;

  const ragStatus = {
    easting: getRAGStatus(movementFromBaseMeters.easting, warningE, alertE),
    northing: getRAGStatus(movementFromBaseMeters.northing, warningN, alertN),
    level: getRAGStatus(movementFromBaseMeters.level, warningZ, alertZ),
  };

  // Check for existing survey
  const existingSurveyReading = await SurveyReading.findOne({
    target: payload.target,
    surveyDate: payload.surveyDate,
    isDeleted: false,
  });

  if (existingSurveyReading) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "Survey reading already exists for the same target and date.",
    );
  }

  // ✅ Store in database with meters (keep original for accuracy)
  const surveyReading = await SurveyReading.create({
    project: project._id,
    section: section._id,
    target: target._id,
    company: companyId,
    surveyDate: payload.surveyDate,
    baseReadings,
    surveyReadings,
    movementFromBase: movementFromBaseMeters,
    movementFromPrevious: movementFromPreviousMeters,
    ragStatus,
    createdBy: userId,
    isDeleted: false,
  });

  // Update target last surveyed date
  await Target.findByIdAndUpdate(target._id, {
    lastSurveyedDate: payload.surveyDate,
    ...(target.firstSurveyedDate
      ? {}
      : { firstSurveyedDate: payload.surveyDate }),
  });

  // Update project last survey date and count
  await Project.findByIdAndUpdate(project._id, {
    lastSurveyedDate: payload.surveyDate,
    $inc: { surveyCount: 1 },
  });

  // ✅ Return response with mm values directly in movementFromBase
  const response = {
    ...surveyReading.toObject(),
    movementFromBase: {
      easting: movementFromBaseMM.easting,
      northing: movementFromBaseMM.northing,
      level: movementFromBaseMM.level,
    },
    movementFromPrevious: {
      easting: movementFromPreviousMM.easting,
      northing: movementFromPreviousMM.northing,
      level: movementFromPreviousMM.level,
    },
  };

  return response;
};

// ── uploadSurveysCSV ─────────────────────

const uploadSurveysCSV = async (
  userId: string,
  _fallbackSurveyDate: string | undefined,
  csvContent: string,
) => {
  const user = await User.findById(userId);

  if (!user?.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const companyId = user.currentCompany.toString();

  const rows = parseCSVRows(csvContent);

  const created: any[] = [];
  const skipped: any[] = [];

  for (const row of rows) {
    const targetName = row.name?.trim();
    if (!targetName) continue;

    // ✅ Step 1: Check if surveyDate exists in CSV
    if (!row.surveyDate) {
      skipped.push({
        name: targetName,
        reason: "Survey date is missing in CSV row",
      });
      continue;
    }

    // ✅ Step 2: Validate date format
    const surveyDateObj = new Date(row.surveyDate);
    if (isNaN(surveyDateObj.getTime())) {
      skipped.push({
        name: targetName,
        reason: `Invalid survey date format: ${row.surveyDate}. Use YYYY-MM-DD format`,
      });
      continue;
    }

    // Normalize date to start of day (remove time part)
    const normalizedDate = new Date(surveyDateObj);
    normalizedDate.setHours(0, 0, 0, 0);

    const target = await Target.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(targetName)}$`, "i") },
      company: companyId,
      isDeleted: false,
    });

    if (!target) {
      skipped.push({ name: targetName, reason: "Target not found" });
      continue;
    }

    if (
      target.baseEasting == null ||
      target.baseNorthing == null ||
      target.baseLevel == null
    ) {
      skipped.push({ name: targetName, reason: "Base readings missing" });
      continue;
    }

    const project = await Project.findOne({
      _id: target.project,
      company: companyId,
      isDeleted: false,
    });

    if (!project) {
      skipped.push({ name: targetName, reason: "Project not found" });
      continue;
    }

    // ✅ Step 3: Check for duplicate (target + normalized date)
    const existingSurvey = await SurveyReading.findOne({
      target: target._id,
      surveyDate: normalizedDate,
      isDeleted: false,
    });

    if (existingSurvey) {
      skipped.push({
        name: targetName,
        reason: `Survey already exists for date: ${row.surveyDate}`,
      });
      continue;
    }

    const baseReadings = {
      easting: target.baseEasting,
      northing: target.baseNorthing,
      level: target.baseLevel,
    };

    const surveyReadings = {
      easting: row.easting,
      northing: row.northing,
      level: row.level,
    };

    // Calculate movement in meters
    const movementFromBaseMeters = {
      easting: surveyReadings.easting - baseReadings.easting,
      northing: surveyReadings.northing - baseReadings.northing,
      level: surveyReadings.level - baseReadings.level,
    };

    // Convert to mm
    const movementFromBaseMM = {
      easting: Math.round(movementFromBaseMeters.easting * 1000 * 100) / 100,
      northing: Math.round(movementFromBaseMeters.northing * 1000 * 100) / 100,
      level: Math.round(movementFromBaseMeters.level * 1000 * 100) / 100,
    };

    // Get previous reading
    const previousReading = await SurveyReading.findOne({
      target: target._id,
      isDeleted: false,
    }).sort({ surveyDate: -1 });

    let movementFromPreviousMeters = { easting: 0, northing: 0, level: 0 };
    let movementFromPreviousMM = { easting: 0, northing: 0, level: 0 };

    if (previousReading) {
      movementFromPreviousMeters = {
        easting: surveyReadings.easting - previousReading.surveyReadings.easting,
        northing: surveyReadings.northing - previousReading.surveyReadings.northing,
        level: surveyReadings.level - previousReading.surveyReadings.level,
      };
      movementFromPreviousMM = {
        easting: Math.round(movementFromPreviousMeters.easting * 1000 * 100) / 100,
        northing: Math.round(movementFromPreviousMeters.northing * 1000 * 100) / 100,
        level: Math.round(movementFromPreviousMeters.level * 1000 * 100) / 100,
      };
    }

    const thresholds = project.thresholds;
    const ragStatus = {
      easting: getRAGStatus(
        movementFromBaseMeters.easting,
        thresholds?.eastingWarning ?? 0.005,
        thresholds?.eastingAlert ?? 0.008,
      ),
      northing: getRAGStatus(
        movementFromBaseMeters.northing,
        thresholds?.northingWarning ?? 0.005,
        thresholds?.northingAlert ?? 0.008,
      ),
      level: getRAGStatus(
        movementFromBaseMeters.level,
        thresholds?.levelWarning ?? 0.005,
        thresholds?.levelAlert ?? 0.008,
      ),
    };

    // ✅ Create survey with normalized date
    const survey = await SurveyReading.create({
      project: target.project,
      section: target.section,
      target: target._id,
      company: companyId,
      surveyDate: normalizedDate,
      baseReadings,
      surveyReadings,
      movementFromBase: movementFromBaseMeters,
      movementFromPrevious: movementFromPreviousMeters,
      ragStatus,
      createdBy: new mongoose.Types.ObjectId(userId),
      isDeleted: false,
    });

    // Update target last surveyed date
    await Target.findByIdAndUpdate(target._id, {
      lastSurveyedDate: normalizedDate,
      $setOnInsert: { firstSurveyedDate: normalizedDate }
    });

    const formattedSurvey = {
      ...survey.toObject(),
      movementFromBase: {
        easting: movementFromBaseMM.easting,
        northing: movementFromBaseMM.northing,
        level: movementFromBaseMM.level,
      },
      movementFromPrevious: {
        easting: movementFromPreviousMM.easting,
        northing: movementFromPreviousMM.northing,
        level: movementFromPreviousMM.level,
      },
    };

    created.push(formattedSurvey);
  }

  // ✅ Update project with latest survey date
  if (created.length > 0) {
    const latestSurveyDate = created[created.length - 1].surveyDate;
    await Project.findByIdAndUpdate(created[0].project, {
      lastSurveyDate: latestSurveyDate,
      $inc: { surveyCount: created.length }
    });
  }

  return {
    total: rows.length,
    createdCount: created.length,
    skippedCount: skipped.length,
    created,
    skipped,
  };
};
// ── listSurveyReadings ─────────────────────
const listSurveyReadings = async (userId: string) => {
  const user = await User.findById(userId);

  if (!user || !user.currentCompany) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Select company first");
  }

  const companyId = user.currentCompany.toString();

  return SurveyReading.find({
    company: companyId,
    isDeleted: false,
  })
    .populate("project", "name reference")
    .populate("section", "name")
    .populate("target", "name")
    .sort({ createdAt: -1 });
};

// ── getSurveyReadingById ─────────────────────
const getSurveyReadingById = async (surveyId: string) => {
  const data = await SurveyReading.findById(surveyId)
    .populate("project", "name reference thresholds")
    .populate("section", "name")
    .populate("target", "name baseEasting baseNorthing baseLevel");

  if (!data) throw new AppError(StatusCodes.NOT_FOUND, "Survey not found");

  return data;
};

// ── getSurveyReadingsByUser ─────────────────────
const getSurveyReadingsByUser = async (userId: string) => {
  const surveyReadings = await SurveyReading.find({
    createdBy: userId,
    isDeleted: false,
  })
    .populate("project", "name")
    .populate("section", "name")
    .populate("target", "name")
    .sort({ createdAt: -1 });

  if (!surveyReadings || surveyReadings.length === 0) {
    throw new AppError(StatusCodes.NOT_FOUND, "No survey readings found");
  }

  return surveyReadings;
};

// ── updateSurveyReading ─────────────────────
const updateSurveyReading = async (
  id: string,
  payload: IUpdateSurveyReadingPayload,
) => {
  const survey = await SurveyReading.findById(id);
  if (!survey) throw new AppError(StatusCodes.NOT_FOUND, "Survey not found");

  const updateData: any = {};

  if (payload.surveyDate) updateData.surveyDate = payload.surveyDate;
  if (payload.easting !== undefined)
    updateData["surveyReadings.easting"] = payload.easting;
  if (payload.northing !== undefined)
    updateData["surveyReadings.northing"] = payload.northing;
  if (payload.level !== undefined)
    updateData["surveyReadings.level"] = payload.level;

  // Recalculate movement if readings changed
  if (
    payload.easting !== undefined ||
    payload.northing !== undefined ||
    payload.level !== undefined
  ) {
    const newEasting = payload.easting ?? survey.surveyReadings.easting;
    const newNorthing = payload.northing ?? survey.surveyReadings.northing;
    const newLevel = payload.level ?? survey.surveyReadings.level;

    updateData["movementFromBase.easting"] =
      newEasting - survey.baseReadings.easting;
    updateData["movementFromBase.northing"] =
      newNorthing - survey.baseReadings.northing;
    updateData["movementFromBase.level"] = newLevel - survey.baseReadings.level;
  }

  const updated = await SurveyReading.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  });

  return updated;
};

// ── deleteSurveyReading (soft delete) ─────────────────────
const deleteSurveyReading = async (id: string) => {
  const survey = await SurveyReading.findById(id);
  if (!survey) throw new AppError(StatusCodes.NOT_FOUND, "Survey not found");

  return SurveyReading.findByIdAndUpdate(id, {
    isDeleted: true,
    deletedAt: new Date(),
  });
};

// ── getSurveyTable ─────────────────────
const getSurveyTable = async (projectId: string) => {
  const surveys = await SurveyReading.find({
    project: projectId,
    isDeleted: false,
  })
    .populate("project", "name")
    .populate("section", "name")
    .populate("target", "name")
    .sort({ surveyDate: 1 });

  // Format response with movements in mm
  return surveys.map((survey) => ({
    _id: survey._id,
    surveyDate: survey.surveyDate,
    target: survey.target,
    section: survey.section,
    project: survey.project,
    readings: {
      easting: survey.surveyReadings.easting,
      northing: survey.surveyReadings.northing,
      level: survey.surveyReadings.level,
    },
    movementFromBase: {
      easting: survey.movementFromBase.easting,
      northing: survey.movementFromBase.northing,
      level: survey.movementFromBase.level,
      easting_mm: (survey.movementFromBase.easting * 1000).toFixed(2),
      northing_mm: (survey.movementFromBase.northing * 1000).toFixed(2),
      level_mm: (survey.movementFromBase.level * 1000).toFixed(2),
    },
    movementFromPrevious: survey.movementFromPrevious
      ? {
          easting: survey.movementFromPrevious.easting,
          northing: survey.movementFromPrevious.northing,
          level: survey.movementFromPrevious.level,
          easting_mm: (survey.movementFromPrevious.easting * 1000).toFixed(2),
          northing_mm: (survey.movementFromPrevious.northing * 1000).toFixed(2),
          level_mm: (survey.movementFromPrevious.level * 1000).toFixed(2),
        }
      : null,
    ragStatus: survey.ragStatus,
    createdBy: survey.createdBy,
    createdAt: survey.createdAt,
  }));
};

// ── copySurveyReading ─────────────────────
const copySurveyReading = async (surveyId: string) => {
  const originalSurvey = await SurveyReading.findById(surveyId);

  if (!originalSurvey) {
    throw new AppError(StatusCodes.NOT_FOUND, "Survey not found");
  }

  const newSurvey = await SurveyReading.create({
    project: originalSurvey.project,
    section: originalSurvey.section,
    target: originalSurvey.target,
    company: originalSurvey.company,
    surveyDate: new Date(),
    baseReadings: originalSurvey.baseReadings,
    surveyReadings: originalSurvey.surveyReadings,
    movementFromBase: originalSurvey.movementFromBase,
    ragStatus: originalSurvey.ragStatus,
    createdBy: originalSurvey.createdBy,
    isDeleted: false,
  });

  return newSurvey;
};

// ── getProjectSurveyStats ─────────────────────
const getProjectSurveyStats = async (projectId: string) => {
  const stats = await SurveyReading.aggregate([
    {
      $match: {
        project: new mongoose.Types.ObjectId(projectId),
        isDeleted: false,
      },
    },
    {
      $group: {
        _id: null,
        totalReadings: { $sum: 1 },
        uniqueTargets: { $addToSet: "$target" },
        firstSurveyDate: { $min: "$surveyDate" },
        lastSurveyDate: { $max: "$surveyDate" },
      },
    },
    {
      $project: {
        totalReadings: 1,
        uniqueTargetCount: { $size: "$uniqueTargets" },
        firstSurveyDate: 1,
        lastSurveyDate: 1,
      },
    },
  ]);

  return (
    stats[0] || {
      totalReadings: 0,
      uniqueTargetCount: 0,
      firstSurveyDate: null,
      lastSurveyDate: null,
    }
  );
};

export const surveyServices = {
  createSurveyReading,
  uploadSurveysCSV,
  listSurveyReadings,
  getSurveyReadingById,
  getSurveyReadingsByUser,
  updateSurveyReading,
  copySurveyReading,
  deleteSurveyReading,
  getSurveyTable,
  getProjectSurveyStats,
};
