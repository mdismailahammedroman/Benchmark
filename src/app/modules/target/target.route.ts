import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import express from "express";
import { targetController } from "./target.controller";

export const router = express.Router();

router.post(
  "/create-target",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.createTarget,
);

router.get(
  "/list",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.targetList,
);

// must be before /:id to avoid being captured as a param
router.get(
  "/base-readings-template",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.getBaseReadingsTemplate,
);

router.post(
  "/upload-base-readings/:projectId",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.uploadBaseReadingsCSV,
);

router.get(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.getTargetById,
);

router.patch(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.updateTarget,
);

router.patch(
  "/:id/base-reading",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.setBaseReading,
);

router.delete(
  "/:id",
  checkAuth(userRole.USER, userRole.ADMIN),
  targetController.deleteTarget,
);

export const targetRoutes = router;
