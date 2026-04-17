import type { NextFunction, Request, Response } from "express";
import { AppError } from "../helpers/AppError.js";
import { StatusCodes } from "http-status-codes";
import type { AuthJwtPayload } from "../types/auth.types.js";
import { verifyAccessToken } from "../utils/jwt.ts";
import { User } from "../modules/user/user.model.ts";
import { UserStatus } from "../modules/user/user.interface.ts";

export const checkAuth =
  (...allowedRoles: string[]) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
            const cookieToken = req.cookies?.accessToken;

      const headerToken = req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.split(" ")[1]
        : null;

      const token = cookieToken || headerToken;

      if (!token) {
        throw new AppError(
          StatusCodes.UNAUTHORIZED,
          "Access token not provided",
        );
      }

      // ✅ Verify token
      const decoded = verifyAccessToken(token) as AuthJwtPayload;

      if (!decoded?.userId) {
        throw new AppError(
          StatusCodes.UNAUTHORIZED,
          "Invalid or expired token",
        );
      }

      // ✅ Check user exists
      const user = await User.findById(decoded.userId);

      if (!user) {
        throw new AppError(StatusCodes.UNAUTHORIZED, "User not found");
      }

      // ✅ Status check
      if (
        user.status === UserStatus.BLOCKED ||
        user.status === UserStatus.PENDING
      ) {
        throw new AppError(StatusCodes.FORBIDDEN, `User is ${user.status}`);
      }

      // ✅ Deleted check
      if (user.isDeleted) {
        throw new AppError(
          StatusCodes.FORBIDDEN,
          "User account has been deleted",
        );
      }

      // ✅ Role-based authorization
      if (allowedRoles.length && !allowedRoles.includes(user.role)) {
        throw new AppError(
          StatusCodes.FORBIDDEN,
          "You are not authorized to access this route",
        );
      }

      // ✅ Attach user to request
      req.user = decoded;

      next();
    } catch (error) {
      next(error);
    }
  };
