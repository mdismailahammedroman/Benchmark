// src/app/routes/otp.route.ts
import { Router } from "express";
import { otpController } from "./otp.controller.ts";


const router = Router();

router.post("/send", otpController.sendOtpController);
router.post("/verify", otpController.verifyOtpController);

export const otpRoutes = router;