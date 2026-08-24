import { Optional } from "sequelize";

export interface OrganizationAttributesType {
  id: string;
  name: string;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date;
}

export type RequiredOrganizationAttributesType = Optional<
  OrganizationAttributesType,
  "id" | "created_at" | "updated_at" | "deleted_at"
>;
