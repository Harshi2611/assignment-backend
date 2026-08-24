import { Optional } from "sequelize";

export interface RolePermissionAttributesType {
  id: string;
  role_id: string;
  permission_id: string;
  created_at: Date;
}

export type RequiredRolePermissionAttributesType = Optional<
  RolePermissionAttributesType,
  "id" | "created_at"
>;
