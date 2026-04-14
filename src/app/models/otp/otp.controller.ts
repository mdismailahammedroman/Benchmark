import type {  Request, Response } from "express";

import { catchAsync } from "../../utils/catchAsync.ts";
import { otpServices } from "./otp.service.ts";
import { sendResponse } from "../../utils/sendResponse.ts";
import { StatusCodes } from "http-status-codes";

/* =========================
   SEND OTP (NEW USER)
========================= */
const sendOtpForNewUser = catchAsync(async (req: Request, res: Response) => {
  const { email, purpose } = req.body;

  const result = await otpServices.sendOtpForNewUser(email, purpose);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: result.message,
    data: result,
  });
});




/* =========================
   VERIFY OTP
========================= */
const verifyOtp = catchAsync(async (req: Request, res: Response) => {
  const { email, otp, purpose } = req.body;

  const result = await otpServices.verifyOtp(email, otp, purpose);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: result.message,
    data: result,
  });
});

/* =========================
   NEW DEVICE LOGIN EMAIL
========================= */
const newDeviceLogin = catchAsync(async (req: Request, res: Response) => {
  const { email, deviceInfo } = req.body;

  const result = await otpServices.newDeviceLogin(email, deviceInfo);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "Email sent",
    data: result,
  });
});

const verifyForgotPasswordOtp = catchAsync(async (req: Request, res: Response) => {
  const { email, otp } = req.body;

  const result = await otpServices.verifyForgotPasswordOtp(email, otp);

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: result.success ? "OTP verified" : result.message,
    data: result,
  });
});

export const otpController = {
  sendOtpForNewUser,
  verifyOtp,
  newDeviceLogin,
  verifyForgotPasswordOtp,
};
