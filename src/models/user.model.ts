import { DataTypes } from "sequelize";
import {
  AllowNull,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  DeletedAt,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from "sequelize-typescript";

import {
  RequiredUserAttributesType,
  UserAttributesType,
} from "../types/user.model.type";
import Organization from "./organization.model";
import Role from "./role.model";

@Table({
  timestamps: true,
  tableName: "users",
  paranoid: true,
})
export default class User extends Model<
  UserAttributesType,
  RequiredUserAttributesType
> {
  @PrimaryKey
  @AllowNull(false)
  @Default(DataType.UUIDV4)
  @Column(DataTypes.UUID)
  declare id: string;

  @ForeignKey(() => Organization)
  @AllowNull(false)
  @Column(DataTypes.UUID)
  declare organization_id: string;

  @BelongsTo(() => Organization)
  declare organization: Organization;

  @AllowNull(false)
  @Column(DataTypes.STRING(100))
  declare first_name: string;

  @AllowNull(false)
  @Column(DataTypes.STRING(100))
  declare last_name: string;

  @AllowNull(false)
  @Unique(true)
  @Column(DataTypes.STRING(255))
  declare email: string;

  @AllowNull(false)
  @Column(DataTypes.STRING(255))
  declare password: string;

  @AllowNull(false)
  @ForeignKey(() => Role)
  @Column(DataTypes.UUID)
  declare role_id: string;

  @BelongsTo(() => Role)
  declare role: Role;

  @AllowNull(false)
  @Default(true)
  @Column(DataTypes.BOOLEAN)
  declare is_active: boolean;

  @Column(DataTypes.STRING(255))
  declare refresh_token: string | null;

  @Column(DataTypes.DATE)
  declare refresh_token_expires_at: Date | null;

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;

  @DeletedAt
  declare deleted_at: Date;
}
