import express from "express";
import { userController } from "./user.controller";

export const router = express.Router();

router.post("/register", userController.registerUser);
router.get("/myself", userController.getMyProfile);

export const userRoutes = router;
