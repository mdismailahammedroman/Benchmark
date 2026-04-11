import express from "express";
import { userController } from "./user.controller.ts";
import { checkAuth } from "../../middleware/checkAuth.middleware.ts";
import { userRole } from "./user.interface.ts";

export const router = express.Router();

// 🔹 Public routes
router.post("/register", userController.registerUser);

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


export const userRoutes = router;