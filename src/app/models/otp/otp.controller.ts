import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.ts";
import { StatusCodes } from "http-status-codes";
import { sendResponse } from "../../utils/sendResponse.ts";
import { sendEmail } from "../../utils/email.utils.ts";
import { storeOtp, verifyOtp } from "./otp.service.ts";
import { generateOTP } from "../../utils/OtpHelpers.ts";

const sendOtpController = catchAsync(async (req: Request, res: Response) => {
  const { email, purpose } = req.body;

  if (!email || !purpose) {
    return sendResponse(res, {
      success: false,
      statusCode: StatusCodes.BAD_REQUEST,
      message: "Email and purpose are required",
    });
  }

  const otp = generateOTP();

  await storeOtp(email, otp, purpose);

  await sendEmail(email, "Your OTP Code", "otp", { otp });

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "OTP sent successfully",
  });
});

const verifyOtpController = catchAsync(async (req: Request, res: Response) => {
  const { email, otp, purpose } = req.body;

  if (!email || !otp || !purpose) {
    return sendResponse(res, {
      success: false,
      statusCode: StatusCodes.BAD_REQUEST,
      message: "Email, OTP and purpose are required",
    });
  }

  const isValid = await verifyOtp(email, otp, purpose);

  if (!isValid) {
    return sendResponse(res, {
      success: false,
      statusCode: StatusCodes.UNAUTHORIZED,
      message: "Invalid or expired OTP",
    });
  }

  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: "OTP verified successfully",
  });
});

export const otpController = {
  sendOtpController,
  verifyOtpController,
};