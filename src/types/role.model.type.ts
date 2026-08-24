import { Optional } from "sequelize";

export interface RoleAttributesType {
  id: string;
  name: string;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export type RequiredRoleAttributesType = Optional<
  RoleAttributesType,
  "id" | "created_at" | "updated_at"
>;
