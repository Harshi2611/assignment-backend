import { Optional } from "sequelize";

export interface PermissionAttributesType {
  id: string;
  name: string;
  created_at: Date;
  updated_at: Date;
}

export type RequiredPermissionAttributesType = Optional<
  PermissionAttributesType,
  "id" | "created_at" | "updated_at"
>;
