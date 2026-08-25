import bcrypt from "bcryptjs";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { UniqueConstraintError } from "sequelize";

import { AuthTokenPayload } from "../types/auth.type";
import {
  getRequiredSecret,
  issueAuthTokens,
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_MAX_AGE_MS,
  verifyRefreshToken,
} from "../utils/auth-token";
import { generalResponse } from "../utils/generalResponse";
import { LoginInput } from "../validators/auth.schema";
import { createTenantAndOwner, findUserByEmail, findUserById, rotateRefreshToken, saveRefreshToken } from "../repositories/auth.repository";
import { createUser, findByEmailInOrganization, findPendingInviteByEmailAndOrganization, markInviteAccepted, markInviteExpired } from "../repositories/user.repository";

const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: REFRESH_TOKEN_MAX_AGE_MS,
  path: "/api/v1/auth",
};
interface InviteTokenPayload {
  email: string;
  role_id: string;
  organization_id: string;
  type: "invite";
  iat: number;
  exp: number;
}

const toTokenPayload = (user: {
  id: string;
  organization_id: string;
  email: string;
  role_id: string;
  role: { name: string };
  organization: { name: string };
  first_name: string;
  last_name: string;
}): AuthTokenPayload => ({
  user_id: user.id,
  organization_id: user.organization_id,
  name: `${user.first_name} ${user.last_name}`,
  email: user.email,
  organization_name: user.organization.name,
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
      await createTenantAndOwner({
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
      name: `${user.first_name} ${user.last_name}`,
      organization_name: organization.name,
    });
    const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 12);
    await saveRefreshToken(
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
          role_name: role.name,
          role_id: role.id,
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
  const user = await findUserByEmail(email);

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
  await saveRefreshToken(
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
        user_id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        role_id: user.role_id,
        role_name: user.role.name,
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
    return generalResponse(
      response,
      null,
      "Invalid or expired refresh token",
      false,
      "error",
      401,
    );
  }

  const user = await findUserById(payload.user_id);

  if (
    !user ||
    !user.is_active ||
    !user.refresh_token ||
    !user.refresh_token_expires_at ||
    user.refresh_token_expires_at <= new Date()
  ) {
    response.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions);
    return generalResponse(
      response,
      null,
      "Refresh token invalid or expired",
      false,
      "error",
      401,
    );
  }

  const isTokenValid = await bcrypt.compare(refreshToken, user.refresh_token);
  if (!isTokenValid) {
    response.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions);
    return generalResponse(
      response,
      null,
      "Refresh token does not match",
      false,
      "error",
      401,
    );
  }

  const tokens = issueAuthTokens(toTokenPayload(user));
  const nextRefreshTokenHash = await bcrypt.hash(tokens.refreshToken, 12);

  const rotated = await rotateRefreshToken(
    user.id,
    user.refresh_token,
    nextRefreshTokenHash,
    tokens.refreshTokenExpiresAt,
  );

  if (!rotated) {
    response.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions);
    return generalResponse(
      response,
      null,
      "Refresh token has already been used",
      false,
      "error",
      401,
    );
  }

  setRefreshCookie(response, tokens.refreshToken);

  return generalResponse(
    response,
    { accessToken: tokens.accessToken },
    "Token refreshed successfully",
    false,
    "success",
    200,
  );
};

export const acceptInvite = async (req: Request, res: Response) => {
  try {
    const { token, firstName, lastName, password } = req.body as {
      token: string;
      firstName: string;
      lastName: string;
      password: string;
    };

    // 2. Verify invitation JWT
    let payload: InviteTokenPayload;

    try {
      payload = jwt.verify(
        token,
        getRequiredSecret("JWT_INVITE_SECRET"),
      ) as InviteTokenPayload;
    } catch (error) {
      return generalResponse(
        res,
        null,
        "Invalid or expired invitation",
        false,
        "error",
        400,
      );
    }

    // 3. Verify token type
    if (payload.type !== "invite") {
      return generalResponse(
        res,
        null,
        "Invalid invitation token",
        false,
        "error",
        400,
      );
    }

    // 4. Find invitation
    const invitation =
      await findPendingInviteByEmailAndOrganization(
        payload.email,
        payload.organization_id,
      );

    if (!invitation) {
      return generalResponse(
        res,
        null,
        "Invitation not found or already used",
        false,
        "error",
        404,
      );
    }

    // 5. Check expiration from DB
    if (invitation.expires_at.getTime() < Date.now()) {
      await markInviteExpired(invitation.id);

      return generalResponse(
        res,
        null,
        "Invitation has expired",
        false,
        "error",
        400,
      );
    }

    // 6. Compare raw token with stored bcrypt hash
    const isValidToken = await bcrypt.compare(token, invitation.token);

    if (!isValidToken) {
      return generalResponse(
        res,
        null,
        "Invalid invitation token",
        false,
        "error",
        400,
      );
    }

    // 7. Make sure user doesn't already exist
    const existingUser = await findByEmailInOrganization(
      invitation.email,
      invitation.organization_id,
    );

    if (existingUser) {
      return generalResponse(
        res,
        null,
        "User already exists in this organization",
        false,
        "error",
        409,
      );
    }

    // 8. Hash user's password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 9. Create user
    const user = await createUser({
      organization_id: invitation.organization_id,
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      email: invitation.email,
      password: hashedPassword,
      role_id: invitation.role_id,
      is_active: true,
    });

    // 10. Mark invitation as accepted
    await markInviteAccepted(invitation.id);

    // 11. Issue authentication tokens
    const tokens = issueAuthTokens({
      user_id: user.id,
      organization_id: user.organization_id,
      role_id: user.role_id,
      role_name: invitation.role.name,
      name: `${user.first_name} ${user.last_name}`,
      organization_name: invitation.organization.name,
      email: user.email,
    });

    return generalResponse(
      res,
      {
        accessToken: tokens.accessToken,
      },
      "Invitation accepted successfully",
      true,
      "success",
      201,
    );
  } catch (error) {
    console.error("Accept invite error:", error);

    return generalResponse(
      res,
      null,
      "Failed to accept invitation",
      false,
      "error",
      500,
    );
  }
};
