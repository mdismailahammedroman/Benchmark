import express from "express";
import { zodValidateRequest } from "../../middleware/validateRequest";
import { projectCreateValidation } from "./project.validation";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import { projectControllers } from "./project.controller";

export const router = express.Router();

router.post(
  "/live-project",
  checkAuth(userRole.ADMIN),
  zodValidateRequest(projectCreateValidation),
  projectControllers.createProject,
);

export const projectRouter=router;
