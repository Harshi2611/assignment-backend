import { Optional } from "sequelize";

export interface UserAttributesType {
  id: string;
  organization_id: string;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  role_id: string;
  is_active: boolean;
  refresh_token: string | null;
  refresh_token_expires_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export type RequiredUserAttributesType = Optional<
  UserAttributesType,
  | "id"
  | "role_id"
  | "is_active"
  | "refresh_token"
  | "refresh_token_expires_at"
  | "created_at"
  | "updated_at"
>;
