// modules/target/target.routes.ts
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import express from "express";
import { targetController } from "./target.controller";

export const router = express.Router();

// ── Create target ─────────────────────
router.post(
  "/create-target",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.createTarget,
);

// ── Bulk create targets ─────────────────────
router.post(
  "/bulk-create",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.bulkCreateTargets,
);

// ── List targets ─────────────────────
router.get(
  "/list",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.targetList,
);

// ── Get targets by section ─────────────────────
router.get(
  "/by-section/:sectionId",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.getTargetsBySection,
);

// ── Base readings template (must be before /:id) ─────────────────────
router.get(
  "/base-readings-template",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.getBaseReadingsTemplate,
);

// ── Upload base readings CSV ─────────────────────
router.post(
  "/upload-base-readings/:projectId",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.uploadBaseReadingsCSV,
);

// ── Get target by ID ─────────────────────
router.get(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.getTargetById,
);

// ── Update target ─────────────────────
router.patch(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.updateTarget,
);

// ── Set base reading ─────────────────────
router.patch(
  "/:id/base-reading",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.setBaseReading,
);

// ── Delete target ─────────────────────
router.delete(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.deleteTarget,
);

export const targetRoutes = router;
