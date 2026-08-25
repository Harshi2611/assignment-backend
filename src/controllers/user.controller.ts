import bcrypt from "bcryptjs";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { Role } from "../middleware/authorization.middleware";
import { mailService } from "../services/mail.service";
import { getRequiredSecret } from "../utils/auth-token";
import { generalResponse } from "../utils/generalResponse";
import { createInvite, findAndCountByOrganization, findByEmailInOrganization, findPendingInvite, updateRole } from "../repositories/user.repository";

export const listUsers = async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const offset = (page - 1) * limit;

  const { rows, count } = await findAndCountByOrganization(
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
  try {
    const { email, roleId } = req.body as {
      email: string;
      roleId: string;
    };

    const organizationId = req.organization?.id;
    const invitedBy = req.user?.id;

    if (!organizationId || !invitedBy) {
      return generalResponse(
        res,
        null,
        "Organization or user context is missing",
        false,
        "error",
        401,
      );
    }

    const existingUser = await findByEmailInOrganization(
      email,
      organizationId,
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

    // 3. Check existing pending invitation
    const existingInvite = await findPendingInvite(
      email,
      organizationId,
    );

    if (existingInvite) {
      return generalResponse(
        res,
        null,
        "A pending invitation already exists for this email",
        false,
        "error",
        409,
      );
    }

    // 4. Generate invitation JWT
    const inviteToken = jwt.sign(
      {
        email: email,
        role_id: roleId,
        organization_id: organizationId,
        type: "invite",
      },
      getRequiredSecret("JWT_INVITE_SECRET"),
      {
        expiresIn: "24h",
      },
    );

    // 5. Hash token before storing
    const tokenHash = await bcrypt.hash(inviteToken, 12);

    // 6. Expiration
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // 7. Create invitation
    const invite = await createInvite({
      email: email,
      role_id: roleId,
      organization_id: organizationId,
      invited_by: invitedBy,
      token_hash: tokenHash,
      expires_at: expiresAt,
      status: "pending",
    });

    // 8. Create invitation link
    const inviteLink = `${process.env.APP_URL}/invite/accept?token=${encodeURIComponent(
      inviteToken,
    )}`;

    // 9. Send email
    mailService.sendInviteEmail({
      to: email,
      inviteLink,
      organizationName: req.user?.organization_name as string,
      invitedByName: req.user!.name,
      expiresAt,
    });

    // 10. Response
    return generalResponse(
      res,
      {
        id: invite.id,
        email: invite.email,
        expiresAt: invite.expires_at,
      },
      "Invitation sent successfully",
      true,
      "success",
      201,
    );
  } catch (error) {
    console.error("Invite user error:", error);

    return generalResponse(
      res,
      null,
      "Failed to send invitation",
      false,
      "error",
      500,
    );
  }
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

  const targetUser = await findUserById(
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

  await updateRole(targetUserId, req.organization!.id, roleId);

  return generalResponse(
    res,
    { id: targetUserId, role },
    "Role updated",
    true,
    "success",
    200,
  );
};
