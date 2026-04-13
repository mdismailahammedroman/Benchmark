import { otpServices } from "./otp.service";
import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.ts";
import { StatusCodes } from "http-status-codes";
import { sendResponse } from "../../utils/sendResponse.ts";
import type { OtpPurpose } from "./otp.interface.ts";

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



// General send OTP function
const sendOtp = (purpose: OtpPurpose) => {
  return catchAsync(async (req, res) => {
    const { email } = req.body;

    if (!email) {
      return sendResponse(res, {
        success: false,
        statusCode: StatusCodes.BAD_REQUEST,
        message: "Email is required",
      });
    }

    const result = await otpServices.storeOtp(email, purpose);
    sendResponse(res, {
      success: true,
      statusCode: StatusCodes.OK,
      message: result.message,
    });
  });
};

// General verify OTP function
const verifyOtp = (purpose: OtpPurpose) => {
  return catchAsync(async (req, res) => {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return sendResponse(res, {
        success: false,
        statusCode: StatusCodes.BAD_REQUEST,
        message: "Email and OTP are required",
      });
    }

    const result = await otpServices.verifyOtp(email, otp, purpose);
    sendResponse(res, {
      success: result.success,
      statusCode: result.success ? StatusCodes.OK : StatusCodes.UNAUTHORIZED,
      message: result.message,
    });
  });
};

// Use the generic sendOtp and verifyOtp functions for different purposes
const sendOtpNewUserVerify =sendOtpController;
const sendOtpForgotPassword = sendOtp("FORGOT_PASSWORD");
const sendOtpVerifyEmail = sendOtp("VERIFY_EMAIL");
const sendOtpNewDeviceLogin = sendOtp("NEW_DEVICE_LOGIN");

const verifyOtpNewUserVerify = verifyOtpController;
const verifyOtpForgotPassword = verifyOtp("FORGOT_PASSWORD");
const verifyOtpVerifyEmail = verifyOtp("VERIFY_EMAIL");
const verifyOtpNewDeviceLogin = verifyOtp("NEW_DEVICE_LOGIN");

export const otpController = {
  sendOtpNewUserVerify,
  sendOtpForgotPassword,
  sendOtpVerifyEmail,
  sendOtpNewDeviceLogin,
  verifyOtpNewUserVerify,
  verifyOtpForgotPassword,
  verifyOtpVerifyEmail,
  verifyOtpNewDeviceLogin,
};

