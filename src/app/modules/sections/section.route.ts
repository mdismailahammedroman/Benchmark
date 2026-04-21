import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import { sectionController } from "./section.controller";
import express from "express";
export const router = express.Router();

// ── create section

router.post(
  "/create-section/:projectId",
  checkAuth(userRole.USER, userRole.ADMIN),
  sectionController.createSection,
);
// ── list section
router.get(
  "/list/:projectId",
  checkAuth(userRole.ADMIN),
  sectionController.adminListSections,
);
router.get(
  "/my-sefl/:projectId",
  checkAuth(userRole.USER),
  sectionController.myProjectSections,
);
// ── singel section
router.get(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  sectionController.getSection,
);
// ── update section
router.patch(
  "/update/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  sectionController.updateSection,
);
// ── Delete section
router.delete(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  sectionController.deleteSection,
);
// ── REORDER section
router.patch(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  sectionController.reorderSection,
);

export const sectionRoutes = router;
