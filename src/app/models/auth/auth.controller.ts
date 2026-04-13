import { otpServices } from './../otp/otp.service';
/* eslint-disable @typescript-eslint/no-explicit-any */
// src/app/controllers/auth.controller.ts
import passport from "../../config/passport.config.ts"; // core passport import
import type { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.ts";
import { AppError } from "../../helpers/AppError.ts";
import { StatusCodes } from "http-status-codes";
import { createUserTokens, deleteUserRefreshToken } from "../../utils/authToken.ts";
import { clearAuthCookies, setCookies } from "../../utils/setCookie.ts";
import { sendResponse } from "../../utils/sendResponse.ts";
import { redisClient } from "../../config/redis.config.ts";


// Login handler
const credentialLogin = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate("local", async (err:any, user:any, info:any) => {
      if (err) return next(err);
      if (!user) return next(new AppError(StatusCodes.FORBIDDEN, info?.message || "Login failed"));

    const tokens = await createUserTokens(user);

    setCookies(res, tokens);


      // Track user device (IP or User-Agent)
      const userAgent = req.headers["user-agent"] || "unknown"; // Provide default value if undefined
      const ipAddress = req.ip || "unknown";

      // Get previous device information from Redis
      const previousDeviceInfo = await redisClient.get(`user:${user._id}:deviceInfo`);

      // If new device is detected (based on IP or User-Agent), send email notification
      if (previousDeviceInfo !== `${ipAddress}:${userAgent}`) {
        // Save the new device info in Redis
        await redisClient.set(`user:${user._id}:deviceInfo`, `${ipAddress}:${userAgent}`);

        // Send email notification about the new device login
        await otpServices.newDeviceLogin(user.email, { ipAddress, userAgent });
      }
      return sendResponse(res, {
        statusCode: StatusCodes.OK,
        success: true,
        message: "Login successfully",
        data: {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        },
      });
    })(req, res, next);
  }
);
// forgot password


// 🔹 Logout
const logout = catchAsync(async (req: Request, res: Response) => {

    const user = req.user as any;
  if (user?.userId) {
    // Delete refresh token from Redis
    await deleteUserRefreshToken(user.userId);
  }
  clearAuthCookies(res);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Logged out successfully",
  });
});
export const authController = {
  credentialLogin,
  logout,
};