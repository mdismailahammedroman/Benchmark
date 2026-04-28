import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "../user/user.interface";
import { reportController } from "./report.controller";

const router = Router();

router.get(
  "/",
  checkAuth(userRole.USER, userRole.ADMIN),
  reportController.listReport,
);

router.get("/shared/:token", reportController.accessSharedReport);

router.get(
  "/complete-report-data/:projectId",
  checkAuth(userRole.USER, userRole.ADMIN),
  reportController.requestReport,
);

router.get(
  "/generate-pdf/:projectId",
  checkAuth(userRole.USER, userRole.ADMIN),
  reportController.generatePDF,
);

router.get(
  "/download-pdf/:projectId",
  checkAuth(userRole.USER, userRole.ADMIN),
  reportController.downloadPDF,
);

router.get(
  "/:reportId/status",
  checkAuth(userRole.USER, userRole.ADMIN),
  reportController.getReportStatus,
);

router.post(
  "/:reportId/share-link",
  checkAuth(userRole.USER, userRole.ADMIN),
  reportController.generateShareLink,
);

router.get(
  "/:reportId/download",
  checkAuth(userRole.USER, userRole.ADMIN),
  reportController.downloadReport,
);

router.get(
  "/:reportId",
  checkAuth(userRole.USER, userRole.ADMIN),
  reportController.getReport,
);

router.delete(
  "/:reportId",
  checkAuth(userRole.USER, userRole.ADMIN),
  reportController.deleteReport,
);

export const reportRoutes = router;
