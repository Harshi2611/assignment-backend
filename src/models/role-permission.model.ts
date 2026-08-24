import { DataTypes } from "sequelize";
import {
  AllowNull,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
} from "sequelize-typescript";

import Permission from "./permission.model";
import Role from "./role.model";
import {
  RequiredRolePermissionAttributesType,
  RolePermissionAttributesType,
} from "../types/role-permission.model.type";

@Table({
  timestamps: true,
  tableName: "role_permissions",
  updatedAt: false,
})
export default class RolePermission extends Model<
  RolePermissionAttributesType,
  RequiredRolePermissionAttributesType
> {
  @PrimaryKey
  @AllowNull(false)
  @Default(DataType.UUIDV4)
  @Column(DataTypes.UUID)
  declare id: string;

  @ForeignKey(() => Role)
  @AllowNull(false)
  @Column(DataTypes.UUID)
  declare role_id: string;

  @BelongsTo(() => Role)
  declare role: Role;

  @ForeignKey(() => Permission)
  @AllowNull(false)
  @Column(DataTypes.UUID)
  declare permission_id: string;

  @BelongsTo(() => Permission)
  declare permission: Permission;

  @CreatedAt
  declare created_at: Date;
}
