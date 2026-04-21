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

// ──  createSurvey ─────────────────────
const createSurveyReading = async (userId: string, payload: ICreateSurveyReadingPayload) => {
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

  if (target.baseEasting == null || target.baseNorthing == null || target.baseLevel == null) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Target base readings missing");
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

  const movementFromBase = {
    easting: surveyReadings.easting - baseReadings.easting,
    northing: surveyReadings.northing - baseReadings.northing,
    level: surveyReadings.level - baseReadings.level,
  };
  
    const existingSurveyReading = await SurveyReading.findOne({
    target: payload.target,
    surveyDate: payload.surveyDate, // Check if the same surveyDate and target already exists
    isDeleted: false,
  });

  if (existingSurveyReading) {
    throw new AppError(StatusCodes.BAD_REQUEST, "Survey reading already exists for the same target and date.");
  }

  const surveyReading = await SurveyReading.create({
    project: project._id,
    section: section._id,
    target: target._id,
    company: companyId,
    surveyDate: payload.surveyDate,
    baseReadings,
    surveyReadings,
    movementFromBase,
    createdBy: userId,
    isDeleted: false,
  });

  return surveyReading;
};


const uploadSurveysCSV = async (
  userId: string,
  fallbackSurveyDate: string | undefined,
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

    const movementFromBase = {
      easting: surveyReadings.easting - baseReadings.easting,
      northing: surveyReadings.northing - baseReadings.northing,
      level: surveyReadings.level - baseReadings.level,
    };

    // ✅ FIX: use CSV date if present, else fallback
    const surveyDate =
      (row as any).surveyDate || fallbackSurveyDate || new Date();

    // Check if survey already exists for the same target and surveyDate
    const existingSurvey = await SurveyReading.findOne({
      target: target._id,
      surveyDate: new Date(surveyDate),
      isDeleted: false,
    });

    if (existingSurvey) {
      skipped.push({
        name: targetName,
        reason: "Survey already exists for this target and date",
      });
      continue; // Skip if survey already exists
    }

    // Create the new SurveyReading if no duplicate found
    const survey = await SurveyReading.create({
      project: target.project,
      section: target.section,
      target: target._id,
      company: companyId,
      surveyDate: new Date(surveyDate),
      baseReadings,
      surveyReadings,
      movementFromBase,
      createdBy: new mongoose.Types.ObjectId(userId),
      isDeleted: false,
    });

    created.push(survey);
  }

  return {
    total: rows.length,
    createdCount: created.length,
    skippedCount: skipped.length,
    created,
    skipped,
  };
};
// ── list survery ─────────────────────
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
    .populate("project", "name")
    .populate("section", "name")
    .populate("target", "name")
    .sort({ createdAt: -1 });
};

// ── GET SINGLE survery ─────────────────────
const getSurveyReadingById = async (surveyId: string) => {

  const data = await SurveyReading.findById(surveyId)
    .populate("project")
    .populate("section")
    .populate("target");

  if (!data) throw new AppError(StatusCodes.NOT_FOUND, "Survey not found");

  return data;
};

// ── get survery ReadingsByUser  ─────────────────────
export const getSurveyReadingsByUser = async (userId: string) => {
  const surveyReadings = await SurveyReading.find({
    createdBy: userId, // Fetch only the survey readings created by the logged-in user
    isDeleted: false,
  })
    .populate("project", "name")  // Populating related project data
    .populate("section", "name")  // Populating related section data
    .populate("target", "name")   // Populating related target data
    .sort({ createdAt: -1 }); // Sorting by creation date, most recent first

  if (!surveyReadings || surveyReadings.length === 0) {
    throw new AppError(StatusCodes.NOT_FOUND, "No survey readings found");
  }

  return surveyReadings;
};
// ── update survery ─────────────────────
const updateSurveyReading = async (id: string, payload: IUpdateSurveyReadingPayload) => {
  const survey = await SurveyReading.findById(id);

  if (!survey) throw new AppError(StatusCodes.NOT_FOUND, "Not found");

  const updated = await SurveyReading.findByIdAndUpdate(
    id,
    {
      surveyDate: payload.surveyDate,
      "surveyReadings.easting": payload.easting,
      "surveyReadings.northing": payload.northing,
      "surveyReadings.level": payload.level,
    },
    { new: true, runValidators: true },
  );

  return updated;
};

// ── delete survery ─────────────────────
const deleteSurveyReading = async (id: string) => {
  const survey = await SurveyReading.findById(id);

  if (!survey) throw new AppError(StatusCodes.NOT_FOUND, "Not found");

  return SurveyReading.findByIdAndUpdate(id, {
    isDeleted: true,
  });
};

// ── Get Table survery ─────────────────────
const getSurveyTable = async (projectId: string) => {

  const surveys = await SurveyReading.find({ project: projectId, isDeleted: false })
    .populate('project')
    .populate('section')
    .populate("target", "name")
    .sort({ surveyDate: 1 });


  return surveys;
};
// ── Get Table survery ─────────────────────
const copySurveyReading = async (surveyId: string) => {
  // Fetch the original survey reading by ID
  const originalSurvey = await SurveyReading.findById(surveyId)
    .populate("project")
    .populate("section")
    .populate("target");

  if (!originalSurvey) {
    throw new AppError(StatusCodes.NOT_FOUND, "Survey not found");
  }

  // Create a new survey reading with the same data
  const newSurvey = new SurveyReading({
    project: originalSurvey.project,
    section: originalSurvey.section,
    target: originalSurvey.target,
    company: originalSurvey.company,
    surveyDate: originalSurvey.surveyDate,
    baseReadings: originalSurvey.baseReadings,
    surveyReadings: originalSurvey.surveyReadings,
    movementFromBase: originalSurvey.movementFromBase,
    createdBy: originalSurvey.createdBy,
    isDeleted: originalSurvey.isDeleted,
  });

  // Save the new survey reading
  await newSurvey.save();

  return newSurvey;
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
};
