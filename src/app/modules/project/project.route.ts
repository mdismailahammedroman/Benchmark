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
  "/",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.listProjects,
);

// ──Projects with id for admin ─────────────────────
router.get("/:id", checkAuth(userRole.ADMIN), projectControllers.getProject);

// ── Update Project ────────────────────────────

router.patch(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.updateProject,
);

// ── Update Project ────────────────────────────

router.patch(
  "/:id/additional-info",
  checkAuth(userRole.USER, userRole.ADMIN),
  projectControllers.updateAdditionalInfo,
);

// ── Delete Project  ─────────────────────

router.delete(
  "/:id",
  checkAuth(userRole.ADMIN),
  projectControllers.deleteProject,
);



export const projectRouter = router;
