import express from "express";
import { authController } from "./auth.controller.ts";

export const router = express.Router();

router.post("/login", authController.credentialLogin);

/* =========================
   FORGOT PASSWORD OTP
========================= */
router.post("/forgot-password", authController.forgotPassword);

router.post("/reset-password", authController.resetPassword);

router.post("/logout", authController.logout);

export const authRouter = router;
