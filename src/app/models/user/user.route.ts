import express from "express";
import { userController } from "./user.controller.ts";
import { checkAuth } from "../../middleware/checkAuth.middleware.ts";
import { userRole } from "./user.interface.ts";

export const router = express.Router();

router.post("/register", userController.registerUser);
router.get(
  "/myself",
  checkAuth(...Object.values(userRole)),
  userController.getMySelf,
);

export const userRoutes = router;
