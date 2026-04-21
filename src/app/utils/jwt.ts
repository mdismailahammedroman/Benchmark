import { envVar } from "../config/envVar.js";
import type { AuthJwtPayload } from "../types/auth.types.js";
import jwt, { type SignOptions } from 'jsonwebtoken'; 


export const generateAccessToken = (payload: AuthJwtPayload) => {
  return jwt.sign(
    payload,
    process.env.JWT_SECRET as string,
    {
      expiresIn:envVar.JWT_EXPIRES_IN,
    } as SignOptions,
  );
};

export const generateRefreshToken = (payload: AuthJwtPayload) => {
  return jwt.sign(
    payload,
    process.env.JWT_REFRESH_SECRET as string,
    {
      expiresIn: envVar.JWT_REFRESH_EXPIRES_IN,
    } as SignOptions,
  );
};

export const verifyAccessToken = (token: string) => {
  try {
    return jwt.verify(
      token,
      process.env.JWT_SECRET as string,
    ) as AuthJwtPayload;
  } catch {
    return null;
  }
};

export const verifyRefreshToken = (token: string) => {
  try {
    return jwt.verify(
      token,
      process.env.JWT_REFRESH_SECRET as string,
    ) as AuthJwtPayload;
  } catch {
    return null;
  }
};
