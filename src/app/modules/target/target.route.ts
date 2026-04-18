import { checkAuth } from '../../middleware/checkAuth.middleware';
import { userRole } from '../user/user.interface';

import  express  from 'express';
import { targetController } from './target.controller';
export const router=express.Router()

// ── create section 

router.post("/create-target",checkAuth(userRole.USER, userRole.ADMIN), targetController.createTarget)
// ── list section 
// router.get("/list/:projectId",checkAuth(userRole.USER, userRole.ADMIN),targetController.targetList)
// // ── singel section 
// router.get(
//   "/:id",
//   checkAuth(userRole.USER, userRole.ADMIN),
//   targetController.getSection
// );
// // ── update section 
// router.patch("/update/:id",checkAuth(userRole.USER, userRole.ADMIN),targetController.updateTarget)
// // ── Delete Target 
// router.delete("/:id",checkAuth(userRole.USER, userRole.ADMIN),targetController.deleteTarget)
// // ── REORDER Target 
// router.patch("/:id",checkAuth(userRole.USER, userRole.ADMIN),targetController.reorderTarget)

export const targetRoutes = router;