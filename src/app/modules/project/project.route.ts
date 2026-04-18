import express from "express";
import { zodValidateRequest } from "../../middleware/validateRequest";
import { projectCreateValidation } from "./project.validation";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import { projectControllers } from "./project.controller";

export const router = express.Router();

// ── Project CRUD ─────────────────────
router.post(
  "/live-project",
  checkAuth(userRole.ADMIN),
  zodValidateRequest(projectCreateValidation),
  projectControllers.createProject,
);

// ── Project CRUD ─────────────────────
router.get(
  "/my-project",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.myProject,
);
// ── listProjects ─────────────────────
router.get(
  "/my-project",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.listProjects,
);

export const projectRouter = router;
