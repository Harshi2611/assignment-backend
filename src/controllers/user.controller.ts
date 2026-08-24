import bcrypt from "bcryptjs";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { Role } from "../middleware/authorization.middleware";
import { userRepository } from "../repositories/user.repository";
import { getRequiredSecret } from "../utils/auth-token";
import { generalResponse } from "../utils/generalResponse";

export const listUsers = async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const offset = (page - 1) * limit;

  const { rows, count } = await userRepository.findAndCountByOrganization(
    req.organization?.id!,
    limit,
    offset,
  );

  return generalResponse(
    res,
    {
      users: rows,
      pagination: {
        page,
        limit,
        total: count,
        totalPages: Math.ceil(count / limit),
      },
    },
    "Users fetched",
    false,
    "success",
    200,
  );
};

export const inviteUser = async (req: Request, res: Response) => {
  const { email, roleId } = req.body as { email: string; roleId: string };
  if (!roleId) {
    return generalResponse(res, null, "Invalid role", false, "error", 400);
  }

  const existing = await userRepository.findByEmailInOrganization(
    email,
    req.organization?.id!,
  );
  if (existing) {
    return generalResponse(
      res,
      null,
      "User already exists in this organization",
      false,
      "error",
      409,
    );
  }

  const inviteToken = jwt.sign(
    {
      email: email,
      role_id: roleId,
      organization_id: req.organization!.id,
    },
    getRequiredSecret("JWT_INVITE_SECRET"),
    { expiresIn: "24h" },
  );

  const tokenHash = await bcrypt.hash(inviteToken, 12);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const invite = await userRepository.createInvite({
    email: email,
    role_id: roleId,
    organization_id: req.organization!.id,
    invited_by: req.user!.user_id,
    token_hash: tokenHash,
    expires_at: expiresAt,
    status: "pending", // pending | accepted | revoked | expired
  });

  const inviteLink = `${process.env.APP_URL}/invite/accept?token=${inviteToken}`;

    await mailService.sendInviteEmail({
      to: email,
      inviteLink,
      organizationName: req.organization!.name,
      invitedByName: req.user!.name,
      expiresAt,
    });

  // TODO: send via SES/nodemailer instead of returning directly in the response
  return generalResponse(
    res,
    { inviteLink, expiresAt },
    "Invitation created",
    true,
    "success",
    201,
  );
};

export const updateUserRole = async (req: Request, res: Response) => {
  const targetUserId = Number(req.params.id);
  const { role } = req.body as { role: Role };

  if (!role) {
    return generalResponse(res, null, "Role is required", false, "error", 400);
  }

  const roleId = roleIdFromName(role);
  if (!roleId) {
    return generalResponse(res, null, "Invalid role", false, "error", 400);
  }

  const targetUser = await userRepository.findUserById(
    targetUserId,
    req.organization!.id,
  );
  if (!targetUser) {
    return generalResponse(
      res,
      null,
      "User not found in this organization",
      false,
      "error",
      404,
    );
  }

  if (targetUser.id === req.user!.user_id) {
    return generalResponse(
      res,
      null,
      "You cannot change your own role",
      false,
      "error",
      400,
    );
  }

  await userRepository.updateRole(targetUserId, req.organization!.id, roleId);

  return generalResponse(
    res,
    { id: targetUserId, role },
    "Role updated",
    true,
    "success",
    200,
  );
};
