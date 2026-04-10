import { AppError } from "../helpers/AppError.ts";
import type { IUser } from "../models/user/user.interface.ts";
import type { AuthJwtPayload } from "../types/auth.types.js";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "./jwt.ts";


export const createUserTokens = async (user: IUser) => {
  const payload: AuthJwtPayload = {
    userId: user._id.toString(),
    role: user.role,
    email: user.email,
  };

  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
};

export const refreshUserToken = async (refreshToken: string) => {
  const payload = verifyRefreshToken(refreshToken);

  if (!payload?.userId) {
    throw new AppError(401, "Invalid refresh token!");
  }

  const newAccessToken = generateAccessToken({
    userId: payload.userId,
    role: payload.role,
    email: payload.email,
  });

  return newAccessToken;
};
