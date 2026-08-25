import { Transaction } from "sequelize";

import sequelize from "../config/database";
import { Organization, Role, User } from "../models";

export interface CreateTenantOwnerInput {
  organizationName: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export const findUserByEmail = (email: string) => {
  return User.findOne({
    where: {
      email: email.trim().toLowerCase(),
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

export const findUserById = async (id: string) => {
  return User.findOne({
    where: {
      id: id,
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

export const ROLE_NAMES = {
  Owner: "Owner",
  Admin: "Admin",
  Editor: "Editor",
  Viewer: "Viewer",
};

export const createTenantAndOwner = async (input: CreateTenantOwnerInput) => {
  return sequelize.transaction(async (transaction) => {
    const organization = await Organization.create(
      {
        name: input.organizationName,
      },
      {
        transaction,
      },
    );

    const role = await Role.findOne({
      where: {
        name: ROLE_NAMES.Owner,
      },
      transaction,
    });

    if (!role) {
      throw new Error("OWNER role not found");
    }

    const user = await User.create(
      {
        first_name: input.firstName,
        last_name: input.lastName,
        email: input.email,
        password: input.password,
        organization_id: organization.id,
        role_id: role.id,
        is_active: true,
      },
      {
        transaction,
      },
    );

    return {
      organization,
      user,
      role,
    };
  });
};

export const saveRefreshToken = async (
  userId: string,
  refreshTokenHash: string,
  refreshTokenExpiresAt: Date,
  transaction?: Transaction,
) => {
  await User.update(
    {
      refresh_token: refreshTokenHash,
      refresh_token_expires_at: refreshTokenExpiresAt,
    },
    { where: { id: userId }, transaction },
  );
};

export const rotateRefreshToken = async (
  userId: string,
  currentRefreshTokenHash: string,
  nextRefreshTokenHash: string,
  nextRefreshTokenExpiresAt: Date,
) => {
  const [updatedRows] = await User.update(
    {
      refresh_token: nextRefreshTokenHash,
      refresh_token_expires_at: nextRefreshTokenExpiresAt,
    },
    {
      where: {
        id: userId,
        refresh_token: currentRefreshTokenHash,
      },
    },
  );

  return updatedRows === 1;
};
