import { AppError } from "../helpers/AppError.ts";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "./jwt.ts";
import { redisClient } from "../config/redis.config.ts";
import type { IUser } from "../modules/user/user.interface.ts";

export const createUserTokens = async (user: IUser) => {
  const payload = {
    userId: user._id.toString(),
    role: user.role,
    email: user.email,
  };

  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  // 🔹 Save refresh token in Redis for 7 days
  await redisClient.set(`refresh:${user._id}`, refreshToken, { EX: 7 * 24 * 60 * 60 });

  return { accessToken, refreshToken };
};

export const refreshUserToken = async (userId: string, refreshToken: string) => {
  const storedToken = await redisClient.get(`refresh:${userId}`);
  if (!storedToken || storedToken !== refreshToken) {
    throw new AppError(401, "Invalid or expired refresh token");
  }

  const payload = verifyRefreshToken(refreshToken);
  if (!payload?.userId) throw new AppError(401, "Invalid refresh token");

  const newAccessToken = generateAccessToken({
    userId: payload.userId,
    role: payload.role,
    email: payload.email,
  });

  return newAccessToken;
};

export const deleteUserRefreshToken = async (userId: string) => {
  await redisClient.del(`refresh:${userId}`);
};