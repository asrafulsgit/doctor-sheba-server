import { Response } from "express";
import { envVars } from "../config";

export interface AuthTokens {
  accessToken?: string;
  refreshToken?: string;
}

const getCookieOptions = () => ({
  httpOnly: true,
  secure: envVars.NODE_ENV === "production",
  sameSite:
    envVars.NODE_ENV === "production" ? ("none" as const) : ("lax" as const),
  path: "/",

  ...(envVars.NODE_ENV === "production" ? { domain: ".doctorsheba.org" } : {}),
});

export const setCookies = (res: Response, tokens: AuthTokens) => {
  const cookieOptions = getCookieOptions();

  if (tokens.accessToken) {
    res.cookie("accessToken", tokens.accessToken, {
      ...cookieOptions,
      maxAge: 1000 * 60 * 60,
    });
  }

  if (tokens.refreshToken) {
    res.cookie("refreshToken", tokens.refreshToken, {
      ...cookieOptions,
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });
  }
};

export const clearCookies = (res: Response) => {
  const cookieOptions = getCookieOptions();

  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);
};
