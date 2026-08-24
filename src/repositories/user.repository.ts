import { Role, User } from "../models";

export const userRepository = {
  async findAndCountByOrganization(
    organizationId: string,
    limit: number,
    offset: number,
  ) {
    return User.findAndCountAll({
      where: { organization_id: organizationId },
      attributes: [
        "id",
        "first_name",
        "last_name",
        "email",
        "role_id",
        "is_active",
        "createdAt",
      ],
      include: [{ model: Role, as: "role", attributes: ["id", "name"] }],
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });
  },

  async findByEmailInOrganization(email: string, organizationId: string) {
    return User.findOne({
      where: { email, organization_id: organizationId },
    });
  },

  async findUserById(id: number, organizationId: number) {
    return User.findOne({ where: { id, organization_id: organizationId } });
  },

  async updateRole(id: number, organizationId: number, roleId: number) {
    const [affectedCount] = await User.update(
      { role_id: roleId },
      { where: { id, organization_id: organizationId } },
    );
    return affectedCount;
  },

  async createInvite(data: {
    email: string;
    role_id: number;
    organization_id: number;
    invited_by: number;
    token_hash: string;
    expires_at: Date;
  }) {
    return Invitations.create(data);
  },
};
