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

router.post(
  "/",
  checkAuth(userRole.USER),
  zodValidateRequest(createSurveyReadingValidation),
  surveyControllers.createSurveyReading,
);

router.post(
  "/upload-csv",
  checkAuth(userRole.USER),
  surveyControllers.uploadSurveysCSV,
);
router.get(
  "/list",
  checkAuth(userRole.ADMIN),
  surveyControllers.listSurveyReadings,
);

router.get(
  "/my-surveys",
  checkAuth(userRole.USER),
  surveyControllers.getSurveyReadingsByUser
);


router.get(
  "/table/:projectId",
  checkAuth(userRole.USER),
  surveyControllers.getSurveyTable,
);

router.get(
  "/:id",
  checkAuth(userRole.USER),
  surveyControllers.getSurveyReadingById,
);

router.patch(
  "/:id",
  checkAuth(userRole.USER),
  zodValidateRequest(updateSurveyReadingValidation),
  surveyControllers.updateSurveyReading,
);

router.post(
  "/copy/:id",  // Route to copy a survey by ID
  checkAuth(userRole.USER),
  surveyControllers.copySurveyReading,
);

router.delete(
  "/:id",
  checkAuth(userRole.USER),
  surveyControllers.deleteSurveyReading,
);

export const surveyRoutes = router;
