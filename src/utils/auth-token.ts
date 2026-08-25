import jwt from "jsonwebtoken";

import { AuthTokenPayload, AuthTokens } from "../types/auth.type";

const ACCESS_TOKEN_TTL = "17m";
const REFRESH_TOKEN_TTL = "7d";
export const REFRESH_COOKIE_NAME = "refresh_token";
export const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export const getRequiredSecret = (
  name: "JWT_ACCESS_SECRET" | "JWT_REFRESH_SECRET" | "JWT_INVITE_SECRET",
) => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is not defined`);
  }

  return value;
};

export const issueAuthTokens = (payload: AuthTokenPayload): AuthTokens => {
  const accessToken = jwt.sign(
    payload,
    getRequiredSecret("JWT_ACCESS_SECRET"),
    {
      expiresIn: ACCESS_TOKEN_TTL,
      subject: payload.user_id,
    },
  );
  const refreshToken = jwt.sign(
    payload,
    getRequiredSecret("JWT_REFRESH_SECRET"),
    {
      expiresIn: REFRESH_TOKEN_TTL,
      subject: payload.user_id,
    },
  );

  return {
    accessToken,
    refreshToken,
    refreshTokenExpiresAt: new Date(Date.now() + REFRESH_TOKEN_MAX_AGE_MS),
  };
};

export const verifyRefreshToken = (token: string): AuthTokenPayload => {
  const decoded = jwt.verify(token, getRequiredSecret("JWT_REFRESH_SECRET"));

  console.log("🚀 ~ verifyRefreshToken ~ decoded:", decoded);

  if (
    typeof decoded === "string" ||
    typeof decoded.user_id !== "string" ||
    typeof decoded.organization_id !== "string" ||
    typeof decoded.email !== "string" ||
    typeof decoded.role_id !== "string" ||
    typeof decoded.role_name !== "string"
  ) {
    throw new Error("Invalid refresh token payload");
  }

  return {
    user_id: decoded.user_id,
    organization_id: decoded.organization_id,
    email: decoded.email,
    role_id: decoded.role_id,
    role_name: decoded.role_name,
  };
};
