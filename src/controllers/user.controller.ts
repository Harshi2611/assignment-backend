import bcrypt from "bcryptjs";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { Role } from "../models";
import {
  createInvite,
  deleteByIdInOrganization,
  findAndCountByOrganization,
  findByEmailInOrganization,
  findByIdInOrganization,
  findPendingInvite,
  updateRole,
  updateUserRoleRepository,
} from "../repositories/user.repository";
import { mailService } from "../services/mail.service";
import { getRequiredSecret } from "../utils/auth-token";
import { generalResponse } from "../utils/generalResponse";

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

    const role = await Role.findByPk(roleId);

    if (!role) {
      return generalResponse(res, null, "Invalid role", false, "error", 400);
    }

    // Owner cannot be assigned through invitation
    if (role.name === "Owner") {
      return generalResponse(
        res,
        null,
        "Owner role cannot be assigned through invitation",
        false,
        "error",
        403,
      );
    }

    const existingUser = await findByEmailInOrganization(email, organizationId);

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
    const existingInvite = await findPendingInvite(email, organizationId);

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
  try {
    const userId = req.params.id;
    const { roleId } = req.body as {
      roleId: string;
    };

    const organizationId = req.organization?.id;
    const currentUserId = req.user?.id;

    if (!organizationId || !currentUserId) {
      return generalResponse(
        res,
        null,
        "Organization or user context is missing",
        false,
        "error",
        401,
      );
    }

    // Prevent changing your own role
    if (userId === currentUserId) {
      return generalResponse(
        res,
        null,
        "You cannot change your own role",
        false,
        "error",
        400,
      );
    }

    // Check target user exists in same organization
    const user = await findByIdInOrganization(userId as string, organizationId);

    if (!user) {
      return generalResponse(res, null, "User not found", false, "error", 404);
    }

    // Check role exists
    const role = await Role.findByPk(roleId);

    if (!role) {
      return generalResponse(res, null, "Invalid role", false, "error", 400);
    }

    // Don't allow assigning Owner
    if (role.name === "Owner") {
      return generalResponse(
        res,
        null,
        "Owner role cannot be assigned",
        false,
        "error",
        403,
      );
    }

    await updateUserRoleRepository(userId as string, organizationId, roleId);

    return generalResponse(
      res,
      null,
      "User role updated successfully",
      true,
      "success",
      200,
    );
  } catch (error) {
    console.error("Update user role error:", error);

    return generalResponse(
      res,
      null,
      "Failed to update user role",
      false,
      "error",
      500,
    );
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;
    const organizationId = req.organization?.id;
    const currentUserId = req.user?.id;

    if (!organizationId || !currentUserId) {
      return generalResponse(
        res,
        null,
        "Organization or user context is missing",
        false,
        "error",
        401,
      );
    }

    // Prevent deleting yourself
    if (userId === currentUserId) {
      return generalResponse(
        res,
        null,
        "You cannot delete your own account",
        false,
        "error",
        400,
      );
    }

    const deletedCount = await deleteByIdInOrganization(userId as string, organizationId);

    if (!deletedCount) {
      return generalResponse(res, null, "User not found", false, "error", 404);
    }

    return generalResponse(
      res,
      null,
      "User deleted successfully",
      true,
      "success",
      200,
    );
  } catch (error) {
    console.error("Delete user error:", error);

    return generalResponse(
      res,
      null,
      "Failed to delete user",
      false,
      "error",
      500,
    );
  }
};