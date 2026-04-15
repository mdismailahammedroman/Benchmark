import express from "express";
import { userController } from "./user.controller.ts";
import { checkAuth } from "../../middleware/checkAuth.middleware.ts";
import { userRole } from "./user.interface.ts";
import { zodValidateRequest } from "../../middleware/validateRequest.ts";
import { userCreateValidation } from "./user.validate.ts";

export const router = express.Router();

// 🔹 Public routes
router.post("/register",  zodValidateRequest(userCreateValidation),
 userController.registerUser);

// 🔹 User self routes (any authenticated user)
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

// 🔹 Admin routes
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

// 🔹 Admin can delete any user
router.delete(
  "/admin/delete-user/:id",
  checkAuth(userRole.ADMIN),
  userController.deleteUserController,
);

export const userRoutes = router;