// modules/report/report.routes.ts
import { Router } from 'express';
import { reportController } from './report.controller';
import { checkAuth } from '../../middleware/checkAuth.middleware';
import { userRole } from '../user/user.interface';

const router = Router();

// ✅ Single API for complete report data
router.get(
  '/complete-report-data/:projectId',
  checkAuth(userRole.USER, userRole.ADMIN),
  reportController.requestReport
);

export const reportRoutes = router;