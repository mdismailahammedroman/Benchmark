// modules/surveyReading/survey.controller.ts
import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { surveyServices } from "./survey.service";
import { extractCSV } from "../target/target.controller";
import { AppError } from "../../helpers/AppError";

// ── createSurveyReading ─────────────────────
const createSurveyReading = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await surveyServices.createSurveyReading(userId, req.body);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "Survey reading created successfully",
    data: result,
  });
});

// ── uploadSurveysCSV ─────────────────────
const uploadSurveysCSV = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;

  const csvContent = await extractCSV(req);

  if (!csvContent) {
    throw new AppError(400, "CSV file is missing or invalid");
  }

  const surveyDate = req.body?.surveyDate;

  const result = await surveyServices.uploadSurveysCSV(
    userId,
    surveyDate,
    csvContent
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "CSV uploaded successfully",
    data: result,
  });
});

// ── listSurveyReadings ─────────────────────
const listSurveyReadings = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await surveyServices.listSurveyReadings(userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Survey readings fetched successfully",
    data: result,
  });
});

// ── getSurveyReadingById ─────────────────────
const getSurveyReadingById = catchAsync(async (req: Request, res: Response) => {
  const surveyId = req.params.id as string;
  const result = await surveyServices.getSurveyReadingById(surveyId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Survey reading fetched successfully",
    data: result,
  });
});

// ── getSurveyReadingsByUser ─────────────────────
const getSurveyReadingsByUser = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;
  const result = await surveyServices.getSurveyReadingsByUser(userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "User survey readings fetched successfully",
    data: result,
  });
});

// ── updateSurveyReading ─────────────────────
const updateSurveyReading = catchAsync(async (req: Request, res: Response) => {
  const surveyId = req.params.id as string;
  const result = await surveyServices.updateSurveyReading(surveyId, req.body);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Survey reading updated successfully",
    data: result,
  });
});

// ── copySurveyReading ─────────────────────
const copySurveyReading = catchAsync(async (req: Request, res: Response) => {
  const surveyId = req.params.id as string;
  const result = await surveyServices.copySurveyReading(surveyId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "Survey reading copied successfully",
    data: result,
  });
});

// ── deleteSurveyReading ─────────────────────
const deleteSurveyReading = catchAsync(async (req: Request, res: Response) => {
  const surveyId = req.params.id as string;
  const result = await surveyServices.deleteSurveyReading(surveyId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Survey reading deleted successfully",
    data: result,
  });
});

// ── getSurveyTable ─────────────────────
const getSurveyTable = catchAsync(async (req: Request, res: Response) => {
  const projectId = req.params.projectId as string;
  const result = await surveyServices.getSurveyTable(projectId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Survey table fetched successfully",
    data: result,
  });
});

// ── getProjectSurveyStats ─────────────────────
const getProjectSurveyStats = catchAsync(async (req: Request, res: Response) => {
  const projectId = req.params.projectId as string;
  const result = await surveyServices.getProjectSurveyStats(projectId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Project survey statistics fetched successfully",
    data: result,
  });
});

export const surveyControllers = {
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