import { DataTypes } from "sequelize";
import {
  AllowNull,
  BelongsToMany,
  Column,
  CreatedAt,
  DataType,
  Default,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from "sequelize-typescript";

import Role from "./role.model";
import RolePermission from "./role-permission.model";
import {
  PermissionAttributesType,
  RequiredPermissionAttributesType,
} from "../types/permission.model.type";

@Table({ timestamps: true, tableName: "permissions" })
export default class Permission extends Model<
  PermissionAttributesType,
  RequiredPermissionAttributesType
> {
  @PrimaryKey
  @AllowNull(false)
  @Default(DataType.UUIDV4)
  @Column(DataTypes.UUID)
  declare id: string;

  @AllowNull(false)
  @Unique(true)
  @Column(DataTypes.STRING(100))
  declare name: string;

  @BelongsToMany(() => Role, () => RolePermission)
  declare roles: Role[];

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;
}
