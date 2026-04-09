import { verifyJWT } from "./../utils/jwt";
import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { envVar } from "../config/envVar";
import { AppError } from "../helpers/AppError";

interface authAllowedRoles extends JwtPayload {
  userId: string;
  role: string;
}

export const checkAuth =
  (...allowedRoles: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const token =
        req.cookies?.token || req.headers?.authorization?.split(" ")[1];
      const verifyToken = verifyJWT(
        token as string,
        envVar.JWT_SECRET,
      ) as authAllowedRoles;
      if (!verifyToken) {
        throw new AppError(
          StatusCodes.UNAUTHORIZED,
          "Unauthorized: Invalid token",
        );
      }
      if (!allowedRoles.includes(verifyToken.role)) {
        throw new AppError(
          StatusCodes.FORBIDDEN,
          "Forbidden: You don't have permission to access this resource",
        );
      }
      req.user = verifyToken;
      next();
    } catch (err) {
      next(err);
    }
  };
