import express from "express";
import { projectControllers } from "./project.controller";
import { zodValidateRequest } from "../../middleware/validateRequest";
import { projectCreateValidation } from "./project.validation";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";

export const router = express.Router();

router.post(
  "/live-project",
  checkAuth(userRole.USER),
  zodValidateRequest(projectCreateValidation),
  projectControllers.liveProject,
);

export const projectRouter=router;
