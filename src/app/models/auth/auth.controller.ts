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


// Login handler
const credentialLogin = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate("local", async (err:any, user:any, info:any) => {
      if (err) return next(err);
      if (!user) return next(new AppError(StatusCodes.FORBIDDEN, info?.message || "Login failed"));

    const tokens = await createUserTokens(user);

    setCookies(res, tokens);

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