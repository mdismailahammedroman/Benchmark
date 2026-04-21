import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { surveyServices } from "./survey.service";
import { extractCSV } from "../target/target.controller";



// ──  createSurvey ─────────────────────
const createSurveyReading = catchAsync(async (req: Request, res: Response) => {
const userId=(req.user as {userId:string}).userId
  const result = await surveyServices.createSurveyReading(userId, req.body);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "Survey reading created successfully",
    data: result,
  });
});



// ── list survery ─────────────────────
const listSurveyReadings = catchAsync(async (req: Request, res: Response) => {
  const userId=(req.user as {userId:string}).userId
  const result = await surveyServices.listSurveyReadings(userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Survey readings fetched successfully",
    data: result,

  });
});
// ── GET SINGLE survery ─────────────────────
const getSurveyReadingById = catchAsync(
  async (req: Request, res: Response) => {
  const surveyId = req.params.id as string;  // Get projectId from request parameters
    console.log("Fetching Survey ID: ", surveyId);
  const result = await surveyServices.getSurveyReadingById(surveyId);

    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: "Survey reading fetched successfully",
      data: result,
    });
  },
);
// ── update survery ─────────────────────
const updateSurveyReading = catchAsync(async (req: Request, res: Response) => {
  const surveyId = req.params.id as string; 
  const result = await surveyServices.updateSurveyReading(
surveyId, req.body
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Survey reading updated successfully",
    data: result,
  });
});


// ── upload survery ─────────────────────
const uploadSurveysCSV = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId;

  const csvContent = await extractCSV(req);

  // optional fallback if not in CSV
  const surveyDate = req.body?.surveyDate;

  const result = await surveyServices.uploadSurveysCSV(
    userId,
    surveyDate,
    csvContent,
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "CSV uploaded successfully",
    data: result,
  });
});


// ── Get Survey List for Logged-in User ─────────────────────
const getSurveyReadingsByUser = catchAsync(async (req: Request, res: Response) => {
  const userId = (req.user as { userId: string }).userId; // Logged-in user ID
  
  // Fetch survey readings of the logged-in user
  const result = await surveyServices.getSurveyReadingsByUser(userId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Survey readings fetched successfully",
    data: result,
  });
});


// ── Copy Survey Reading ─────────────────────
const copySurveyReading = catchAsync(async (req: Request, res: Response) => {
  const surveyId = req.params.id as string; // Get the surveyId from request params

  const result = await surveyServices.copySurveyReading(surveyId);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.CREATED,
    message: "Survey reading copied successfully",
    data: result,
  });
});


// ── delete survery ─────────────────────
const deleteSurveyReading = catchAsync(async (req: Request, res: Response) => {
  const userId=(req.user as {userId:string}).userId
  const result = await surveyServices.deleteSurveyReading(
userId
  );

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Survey reading deleted successfully",
    data: result,
  });
});
// ── Get Table survery ─────────────────────
const getSurveyTable = catchAsync(async (req: Request, res: Response) => {
  const projectId = req.params.projectId as string;  // Get projectId from request parameters
  const result = await surveyServices.getSurveyTable(projectId);  // Pass projectId instead of userId

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Survey table fetched successfully",
    data: result,
  });
});

export const surveyControllers = {
  createSurveyReading,
  uploadSurveysCSV,
  listSurveyReadings,
  getSurveyReadingById,
  updateSurveyReading,
  getSurveyReadingsByUser,
  copySurveyReading,
  deleteSurveyReading,
  getSurveyTable,
};
