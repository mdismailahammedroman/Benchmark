import type { Response } from "express";
import { envVar } from "../config/envVar.ts";


interface AuthTokenInfo {
  accessToken?: string;
  refreshToken?: string;
}

export const SetCookies = (res: Response, tokenInfo: AuthTokenInfo) => {
  if (tokenInfo.accessToken) {
    res.cookie("accessToken", tokenInfo.accessToken, {
      httpOnly: true,
      secure: envVar.NODE_ENV === "production",
      sameSite: envVar.NODE_ENV === "production" ? "none" : "lax",
    });
  }

  if (tokenInfo.refreshToken) {
    res.cookie("refreshToken", tokenInfo.refreshToken, {
      httpOnly: true,
      secure: envVar.NODE_ENV === "production",
      sameSite: envVar.NODE_ENV === "production" ? "none" : "lax",
    });
  }
};
