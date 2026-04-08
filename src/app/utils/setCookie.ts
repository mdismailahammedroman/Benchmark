import { Response } from 'express';
import { envVar } from '../config/envVar';


interface AuthTokenInfo {
  accessToken?: string;
  refreshToken?: string;
}

export const SetCookies = (res: Response, tokenInfo: AuthTokenInfo) => {
  if (tokenInfo.accessToken) {
    res.cookie('accessToken', tokenInfo.accessToken, {
      httpOnly: false,
      secure: envVar.NODE_ENV === "development" ? false : true, 
      sameSite: envVar.NODE_ENV === "development" ? 'lax' : 'none', 
    });
  }

  if (tokenInfo.refreshToken) {
    res.cookie('refreshToken', tokenInfo.refreshToken, {
      httpOnly: true, 
      secure: envVar.NODE_ENV === "development" ? false : true,
      sameSite: envVar.NODE_ENV === "development" ? 'lax' : 'none'
    });
  }
};
