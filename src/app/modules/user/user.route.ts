import express from "express";
import { userController } from "./user.controller";
import { checkAuth } from "../../middleware/checkAuth.middleware";
import { userRole } from "./user.interface";
import { zodValidateRequest } from "../../middleware/validateRequest";
import { userCreateValidation } from "./user.validate";

export const router = express.Router();

// ── Public ────────────────────────────────────────────────────────────────
router.post(
  "/register",
  zodValidateRequest(userCreateValidation),
  userController.registerUser,
);

// ── Authenticated user (self) ─────────────────────────────────────────────
router.get(
  "/myself",
  checkAuth(...Object.values(userRole)),
  userController.getMySelf,
);

router.patch(
  "/update-profile",
  checkAuth(...Object.values(userRole)),
  userController.updateUser,
);


// ── Admin only ────────────────────────────────────────────────────────────
router.get(
  "/admin",
  checkAuth(userRole.ADMIN),
  userController.getAllUsersController,
);

router.get(
  "/admin/:id",
  checkAuth(userRole.ADMIN),
  userController.getUserByAdminController,
);

router.patch(
  "/admin/update-profile/:id",
  checkAuth(userRole.ADMIN),
  userController.updateUserByAdminController,
);

// ✅ Was missing before
router.patch(
  "/admin/update-role/:id",
  checkAuth(userRole.ADMIN),
  userController.updateUserRoleController,
);

router.delete(
  "/admin/delete-user/:id",
  checkAuth(userRole.ADMIN),
  userController.deleteUserController,
);

export const userRoutes = router;