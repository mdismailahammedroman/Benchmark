import { Router } from "express";
import { otpController } from "./otp.controller.ts";

const router = Router();

/* =========================
   NEW USER OTP
========================= */
router.post("/send/new-user-otp", otpController.sendOtpForNewUser);



/* =========================
   VERIFY OTP
========================= */
router.post("/send/verify-otp", otpController.verifyNewUserOtp);

/* =========================
   NEW DEVICE LOGIN EMAIL
========================= */
router.post("/send/new-device-login", otpController.newDeviceLogin);


router.post(
  "/verify-forgot-password",
  otpController.verifyForgotPasswordOtp
);

export const otpRoutes = router;