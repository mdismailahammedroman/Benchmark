// modules/surveyReading/survey.routes.ts
import express from "express";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { zodValidateRequest } from "../../middleware/validateRequest";
import { userRole } from "../user/user.interface";
import { surveyControllers } from "./survey.controller";
import {
  createSurveyReadingValidation,
  updateSurveyReadingValidation,
} from "./survey.validation";

export const router = express.Router();

// ── Create Survey ─────────────────────
router.post(
  "/",
  checkAuth(userRole.USER, userRole.ADMIN),
  zodValidateRequest(createSurveyReadingValidation),
  surveyControllers.createSurveyReading,
);

// ── Upload CSV ─────────────────────
router.post(
  "/upload-csv",
  checkAuth(userRole.USER, userRole.ADMIN),
  surveyControllers.uploadSurveysCSV,
);

// ── Copy Survey ─────────────────────
router.post(
  "/copy/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  surveyControllers.copySurveyReading,
);

// ── List Surveys (Admin) ─────────────────────
router.get(
  "/list",
  checkAuth(userRole.ADMIN),
  surveyControllers.listSurveyReadings,
);

// ── My Surveys ─────────────────────
router.get(
  "/my-surveys",
  checkAuth(userRole.USER),
  surveyControllers.getSurveyReadingsByUser,
);

// ── Survey Table by Project ─────────────────────
router.get(
  "/table/:projectId",
  checkAuth(userRole.USER, userRole.ADMIN),
  surveyControllers.getSurveyTable,
);

// ── Project Survey Stats ─────────────────────
router.get(
  "/stats/:projectId",
  checkAuth(userRole.USER, userRole.ADMIN),
  surveyControllers.getProjectSurveyStats,
);

// ── Get Single Survey ─────────────────────
// ✅ dynamic route always last among GET
router.get(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  surveyControllers.getSurveyReadingById,
);

// ── Update Survey ─────────────────────
router.patch(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  zodValidateRequest(updateSurveyReadingValidation),
  surveyControllers.updateSurveyReading,
);

// ── Delete Survey ─────────────────────
router.delete(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  surveyControllers.deleteSurveyReading,
);

export const surveyRoutes = router;