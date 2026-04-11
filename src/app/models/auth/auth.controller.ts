// src/app/controllers/auth.controller.ts
import passport from "../../config/passport.config.ts"; // core passport import
import type { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.ts";
import { AppError } from "../../helpers/AppError.ts";
import { StatusCodes } from "http-status-codes";
import { createUserTokens } from "../../utils/authToken.ts";
import { clearAuthCookies, setCookies } from "../../utils/setCookie.ts";
import { sendResponse } from "../../utils/sendResponse.ts";


// Login handler
const credentialLogin = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate("local", async (err:any, user:any, info:any) => {
      if (err) return next(err);
      if (!user) return next(new AppError(StatusCodes.FORBIDDEN, info?.message || "Login failed"));

      const userToken = await createUserTokens(user);
      setCookies(res, userToken);

      return sendResponse(res, {
        statusCode: StatusCodes.OK,
        success: true,
        message: "Login successfully",
        data: {
          accessToken: userToken.accessToken,
          refreshToken: userToken.refreshToken,
        },
      });
    })(req, res, next);
  }
);



// 🔹 Logout
const logout = catchAsync(async (req: Request, res: Response) => {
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