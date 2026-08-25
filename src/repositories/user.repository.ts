import { Organization, Role, User } from "../models";
import Invitation from "../models/invitation.model";

export const findAndCountByOrganization = async (
  organizationId: string,
  limit: number,
  offset: number,
) => {
  return User.findAndCountAll({
    where: { organization_id: organizationId },
    attributes: [
      "id",
      "first_name",
      "last_name",
      "email",
      "role_id",
      "is_active",
      "created_at",
    ],
    include: [{ model: Role, as: "role", attributes: ["id", "name"] }],
    limit,
    offset,
    order: [["created_at", "DESC"]],
  });
};

export const findByEmailInOrganization = async (
  email: string,
  organizationId: string,
) => {
  return User.findOne({
    where: { email, organization_id: organizationId },
  });
};

export const findUserById = async (id: number, organizationId: number) => {
  return User.findOne({ where: { id, organization_id: organizationId } });
};

export const updateRole = async (
  id: number,
  organizationId: number,
  roleId: number,
) => {
  const [affectedCount] = await User.update(
    { role_id: roleId },
    { where: { id, organization_id: organizationId } },
  );
  return affectedCount;
};
export const findRoleById = async (roleId: string) => {
  return Role.findByPk(roleId);
};

export const findPendingInvite = async (
  email: string,
  organizationId: string,
) => {
  return Invitation.findOne({
    where: {
      email: email.toLowerCase(),
      organization_id: organizationId,
      status: "pending",
    },
  });
};

export const createInvite = async (data: {
  email: string;
  role_id: string;
  organization_id: string;
  invited_by: string;
  token_hash: string;
  expires_at: Date;
  status: "pending" | "accepted" | "revoked" | "expired";
}) => {
  return Invitation.create({
    email: data.email,
    role_id: data.role_id,
    organization_id: data.organization_id,
    invited_by: data.invited_by,
    token: data.token_hash,
    expires_at: data.expires_at,
    status: data.status,
  });
};

export const findPendingInviteByEmailAndOrganization = async (
  email: string,
  organizationId: string,
) => {
  return Invitation.findOne({
    where: {
      email: email.toLowerCase(),
      organization_id: organizationId,
      status: "pending",
    },
    include: [
      {
        model: Role,
        as: "role",
        attributes: ["id", "name"],
      },
      {
        model: Organization,
        as: "organization",
        attributes: ["id", "name"],
      },
    ],
  });
};
export const markInviteExpired = async (invitationId: string) => {
  return Invitation.update(
    {
      status: "expired",
    },
    {
      where: {
        id: invitationId,
        status: "pending",
      },
    },
  );
};

export const createUser = async (data: {
  organization_id: string;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  role_id: string;
  is_active: boolean;
}) => {
  return User.create(data);
};
export const markInviteAccepted = async (invitationId: string) => {
  return Invitation.update(
    {
      status: "accepted",
      accepted_at: new Date(),
    },
    {
      where: {
        id: invitationId,
        status: "pending",
      },
    },
  );
};

export const deleteByIdInOrganization = async (
  userId: string,
  organizationId: string,
) => {
  return User.destroy({
    where: {
      id: userId,
      organization_id: organizationId,
    },
  });
};

export const updateUserRoleRepository = async (
  userId: string,
  organizationId: string,
  roleId: string,
) => {
  return User.update(
    {
      role_id: roleId,
    },
    {
      where: {
        id: userId,
        organization_id: organizationId,
      },
    },
  );
};

export const findByIdInOrganization = async (
  userId: string,
  organizationId: string,
) => {
  return User.findOne({
    where: { id: userId, organization_id: organizationId },
  });
};
