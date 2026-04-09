import { JwtPayload } from "jsonwebtoken";
import { envVar } from "../config/envVar";
import { generateToken } from "./jwt";



export const createUserTokens = async (user: JwtPayload) => {
  const jwtPayload  = {
    userId: user?._id,
    email: user?.email,
    role: user?.role,
  };

  // Jsonwebtoken
  const accessToken = generateToken(
    jwtPayload,
    envVar?.JWT_SECRET,
    envVar?.JWT_EXPIRES_IN
  );
  const refreshToken = generateToken(
    jwtPayload,
    envVar?.JWT_REFRESH_SECRET,
    envVar?.JWT_REFRESH_EXPIRES_IN
  );

  return {
    accessToken,
    refreshToken,
  };
};