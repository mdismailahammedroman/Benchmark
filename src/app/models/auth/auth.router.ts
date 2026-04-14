import { checkAuth } from './../../middleware/checkAuth.middleware';
import express from "express";
import { authController } from "./auth.controller.ts";
import { userRole } from '../user/user.interface.ts';

export const router = express.Router();

router.post("/login", authController.credentialLogin);

/* =========================
   FORGOT PASSWORD OTP
========================= */
router.post("/forgot-password", checkAuth(...Object.values(userRole)),authController.forgotPassword);

router.post("/reset-password", checkAuth(...Object.values(userRole)), authController.resetPassword);
router.post("/change-password", checkAuth(...Object.values(userRole)),authController.changePassword);

router.post("/logout", authController.logout);

export const authRouter = router;
