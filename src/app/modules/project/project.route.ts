import express from "express";
import { zodValidateRequest } from "../../middleware/validateRequest";
import {
  projectCreateValidation,
  updateProjectZodSchema,
} from "./project.validation";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import { projectControllers } from "./project.controller";

export const router = express.Router();

// ── Create Live Project ───────────────────────────────────────
router.post(
  "/live-project",
  checkAuth(userRole.USER),
  zodValidateRequest(projectCreateValidation),
  projectControllers.createProject,
);

// ── Get My Projects ───────────────────────────────────────────
router.get(
  "/my-project",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.myProject,
);

// ── Get All Projects Admin ────────────────────────────────────
router.get(
  "/",
  checkAuth(userRole.ADMIN),
  projectControllers.listProjects,
);

// ── Project Overview ──────────────────────────────────────────
router.get(
  "/:id/overview",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.getProjectOverview,
);

// ── Project Summary ───────────────────────────────────────────
router.get(
  "/:id/summary",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.getProjectSummary,
);

// ── Archive Project ───────────────────────────────────────────
router.patch(
  "/:id/archive",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.archiveProject,
);

// ── Reinstate Project ─────────────────────────────────────────
router.patch(
  "/:id/reinstate",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.reinstateProject,
);

// ── Update Additional Info ────────────────────────────────────
router.get(
  "/:id/additional-info",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.getAdditionalInfo,
);
// ── Update Additional Info ────────────────────────────────────

router.patch(
  "/:id/additional-info",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.updateAdditionalInfo,
);

// ── Update Project ────────────────────────────────────────────
router.patch(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  zodValidateRequest(updateProjectZodSchema),
  projectControllers.updateProject,
);

// ── Delete Project ────────────────────────────────────────────
router.delete(
  "/:id",
  checkAuth(userRole.ADMIN),
  projectControllers.deleteProject,
);

// ── Get Project by ID ─────────────────────────────────────────
// ✅ dynamic single id route always last
router.get(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.getProject,
);

export const projectRouter = router;