import bcrypt from "bcryptjs";
import { Request, Response } from "express";
import { UniqueConstraintError } from "sequelize";

import * as authRepository from "../repositories/auth.repository";
import { AuthTokenPayload } from "../types/auth.type";
import {
  issueAuthTokens,
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_MAX_AGE_MS,
  verifyRefreshToken,
} from "../utils/auth-token";
import { generalResponse } from "../utils/generalResponse";
import { LoginInput } from "../validators/auth.schema";

const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: REFRESH_TOKEN_MAX_AGE_MS,
  path: "/api/v1/auth",
};

const toTokenPayload = (user: {
  id: string;
  organization_id: string;
  email: string;
  role_id: string;
  role: { name: string };
}): AuthTokenPayload => ({
  user_id: user.id,
  organization_id: user.organization_id,
  email: user.email,
  role_id: user.role_id,
  role_name: user.role.name,
});

const setRefreshCookie = (response: Response, refreshToken: string) => {
  response.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions);
};

export const register = async (request: Request, response: Response) => {
  const { org_name, name, email, password, confirmPassword } = request.body;

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const nameParts = name.trim().split(/\s+/);
    if (password !== confirmPassword) {
      return generalResponse(
        response,
        null,
        "Passwords do not match",
        false,
        "error",
        400,
      );
    }
    const first_name = nameParts[0];
    const last_name = nameParts.slice(1).join(" ");

    const { user, organization, role } =
      await authRepository.createTenantAndOwner({
        organizationName: org_name,
        firstName: first_name,
        lastName: last_name,
        email: email.trim().toLowerCase(),
        password: passwordHash,
      });
    const tokens = issueAuthTokens({
      user_id: user.id,
      organization_id: organization.id,
      email: user.email,
      role_id: role.id,
      role_name: role.name,
    });
    const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 12);
    await authRepository.saveRefreshToken(
      user.id,
      refreshTokenHash,
      tokens.refreshTokenExpiresAt,
    );
    setRefreshCookie(response, tokens.refreshToken);
    return generalResponse(
      response,
      {
        accessToken: tokens.accessToken,
        organization: {
          id: organization.id,
          name: organization.name,
        },
        user: {
          id: user.id,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          role: role.name,
        },
      },
      "Registration successful",
      false,
      "success",
      201,
    );
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      return response
        .status(409)
        .json({ message: "Email or organization slug already exists" });
    }

    throw error;
  }
};

export const login = async (request: Request, response: Response) => {
  const { email, password } = request.body as LoginInput;
  const user = await authRepository.findUserByEmail(email);

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return generalResponse(
      response,
      null,
      "Invalid email or password",
      false,
      "error",
      401,
    );
  }

  if (!user.is_active) {
    return generalResponse(
      response,
      null,
      "User account is inactive",
      false,
      "error",
      403,
    );
  }

  const tokens = issueAuthTokens(toTokenPayload(user));
  const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 12);
  await authRepository.saveRefreshToken(
    user.id,
    refreshTokenHash,
    tokens.refreshTokenExpiresAt,
  );

  setRefreshCookie(response, tokens.refreshToken);
  return generalResponse(
    response,
    {
      accessToken: tokens.accessToken,
      user: {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        role_id: user.role_id,
        organization_id: user.organization_id,
      },
    },
    "Login successful",
    false,
    "success",
    200,
  );
};

export const refresh = async (request: Request, response: Response) => {
  const refreshToken = request.cookies?.[REFRESH_COOKIE_NAME];

  if (!refreshToken) {
    return generalResponse(
      response,
      null,
      "Refresh token is required",
      false,
      "error",
      401,
    );
  }

  let payload: AuthTokenPayload;

  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    response.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions);
    return response
      .status(401)
      .json({ message: "Invalid or expired refresh token" });
  }

  const user = await authRepository.findUserById(payload.user_id);

  if (
    !user ||
    !user.is_active ||
    !user.refresh_token ||
    !user.refresh_token_expires_at ||
    user.refresh_token_expires_at <= new Date() ||
    !(await bcrypt.compare(refreshToken, user.refresh_token))
  ) {
    response.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions);
    return response
      .status(401)
      .json({ message: "Invalid or expired refresh token" });
  }

  const tokens = issueAuthTokens(toTokenPayload(user));
  const nextRefreshTokenHash = await bcrypt.hash(tokens.refreshToken, 12);
  const rotated = await authRepository.rotateRefreshToken(
    user.id,
    user.refresh_token,
    nextRefreshTokenHash,
    tokens.refreshTokenExpiresAt,
  );

  if (!rotated) {
    response.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions);
    return response
      .status(401)
      .json({ message: "Refresh token has already been used" });
  }

  setRefreshCookie(response, tokens.refreshToken);
  return generalResponse(
    response,
    {
      accessToken: tokens.accessToken,
    },
    "Token refreshed successfully",
    false,
    "success",
    200,
  );
};
