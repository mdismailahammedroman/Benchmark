import { Router } from "express";
import { otpController } from "./otp.controller.ts";  // Assuming the controller is properly structured

const router = Router();

// Send OTP routes for different purposes
router.post("/send/new-user-verify", otpController.sendOtpNewUserVerify); // New user verification OTP
router.post("/send/forgot-password", otpController.sendOtpForgotPassword); // Forgot password OTP
router.post("/send/verify-email", otpController.sendOtpVerifyEmail); // Verify email OTP
router.post("/send/new-device-login", otpController.sendOtpNewDeviceLogin); // New device login OTP

// Verify OTP routes for different purposes
router.post("/verify/new-user-verify", otpController.verifyOtpNewUserVerify); // Verify new user OTP
router.post("/verify/forgot-password", otpController.verifyOtpForgotPassword); // Verify forgot password OTP
router.post("/verify/verify-email", otpController.verifyOtpVerifyEmail); // Verify email OTP
router.post("/verify/new-device-login", otpController.verifyOtpNewDeviceLogin); // Verify new device login OTP

export const otpRoutes = router;