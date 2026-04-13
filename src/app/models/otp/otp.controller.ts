import { otpServices } from "./otp.service";
import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.ts";
import { StatusCodes } from "http-status-codes";
import { sendResponse } from "../../utils/sendResponse.ts";

// Controller to send OTP
const sendOtpController = catchAsync(async (req: Request, res: Response) => {
  const { email, purpose } = req.body;

  if (!email || !purpose) {
    return sendResponse(res, {
      success: false,
      statusCode: StatusCodes.BAD_REQUEST,
      message: "Email and purpose are required",
    });
  }

  // Store OTP and send email
  const result = await otpServices.storeOtp(email, purpose);

  // Send success response
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: result.message,
  });
});

// Controller to verify OTP
const verifyOtpController = catchAsync(async (req: Request, res: Response) => {
  const { email, otp, purpose } = req.body;

  if (!email || !otp || !purpose) {
    return sendResponse(res, {
      success: false,
      statusCode: StatusCodes.BAD_REQUEST,
      message: "Email, OTP, and purpose are required",
    });
  }

  // Call verifyOtp service method
  const result = await otpServices.verifyOtp(email, otp, purpose);

  if (!result.success) {
    return sendResponse(res, {
      success: false,
      statusCode: StatusCodes.UNAUTHORIZED,
      message: "Sent Otp Successfully",
    });
  }

  // Send success response
  sendResponse(res, {
    success: true,
    statusCode: StatusCodes.OK,
    message: result.message, // Send success message from service
  });
});

export const otpController = {
  sendOtpController,
  verifyOtpController,
};
