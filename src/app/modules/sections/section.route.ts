// modules/sections/section.routes.ts
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import { sectionController } from "./section.controller";
import express from "express";

export const router = express.Router();

// ── Create section ─────────────────────
router.post(
  "/create-section/:projectId",
  checkAuth(userRole.USER, userRole.ADMIN),
  sectionController.createSection,
);

// ── List sections (Admin) ─────────────────────
router.get(
  "/list/:projectId",
  checkAuth(userRole.ADMIN),
  sectionController.adminListSections,
);

// ✅ Fixed: typo - changed from "/my-sefl/" to "/my-sections/"
router.get(
  "/my-sections/:projectId",
  checkAuth(userRole.USER),
  sectionController.myProjectSections,
);

// ── Single section ─────────────────────
router.get(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  sectionController.getSection,
);

// ── Update section ─────────────────────
router.patch(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  sectionController.updateSection,
);

// ── Delete section ─────────────────────
router.delete(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  sectionController.deleteSection,
);

// ✅ Fixed: reorder sections (separate endpoint, no conflict)
router.post(
  "/reorder",
  checkAuth(userRole.USER, userRole.ADMIN),
  sectionController.reorderSections,
);

// ── Get sections with targets (for report) ─────────────────────
router.get(
  "/with-targets/:projectId",
  checkAuth(userRole.USER, userRole.ADMIN),
  sectionController.getSectionsWithTargets,
);

export const sectionRoutes = router;