import { DataTypes } from "sequelize";
import {
  AllowNull,
  BelongsToMany,
  Column,
  CreatedAt,
  DataType,
  Default,
  DeletedAt,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from "sequelize-typescript";

import Permission from "./permission.model";
import RolePermission from "./role-permission.model";
import { RequiredRoleAttributesType, RoleAttributesType } from "../types/role.model.type";

@Table({ timestamps: true, tableName: "roles" })
export default class Role extends Model<RoleAttributesType, RequiredRoleAttributesType> {
  @PrimaryKey
  @AllowNull(false)
  @Default(DataType.UUIDV4)
  @Column(DataTypes.UUID)
  declare id: string;

  @AllowNull(false)
  @Unique(true)
  @Column(DataTypes.STRING(50))
  declare name: string;

  @BelongsToMany(() => Permission, () => RolePermission)
  declare permissions: Permission[];

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;

  @DeletedAt
  declare deleted_at: Date;
}
