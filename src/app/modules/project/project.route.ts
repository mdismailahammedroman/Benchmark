// modules/project/project.routes.ts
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
  checkAuth(userRole.USER),
  zodValidateRequest(projectCreateValidation),
  projectControllers.createProject,
);

router.get(
  "/my-project",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.myProject,
);

router.get("/", checkAuth(userRole.ADMIN), projectControllers.listProjects);

// ✅ Fixed: User and Admin both can view project
router.get("/:id", checkAuth(userRole.USER, userRole.ADMIN), projectControllers.getProject);

router.patch(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.updateProject,
);

router.patch(
  "/:id/additional-info",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.updateAdditionalInfo,
);

router.delete("/:id", checkAuth(userRole.ADMIN), projectControllers.deleteProject);

// ── Project Overview & Summary ─────────────────────
router.get(
  "/:id/overview",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.getProjectOverview,
);

router.get(
  "/:id/summary",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.getProjectSummary,
);

// ── Archive / Reinstate ─────────────────────
router.patch(
  "/:id/archive",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.archiveProject,
);

router.patch(
  "/:id/reinstate",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.reinstateProject,
);

export const projectRouter = router;