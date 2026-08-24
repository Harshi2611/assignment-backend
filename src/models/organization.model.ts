import { DataTypes } from "sequelize";

import {
  AllowNull,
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
import {
  OrganizationAttributesType,
  RequiredOrganizationAttributesType,
} from "../types/organization.model.type";

@Table({
  timestamps: true,
  tableName: "organizations",
})
export default class Organization extends Model<
  OrganizationAttributesType,
  RequiredOrganizationAttributesType
> {
  @PrimaryKey
  @AllowNull(false)
  @Unique(true)
  @Default(DataType.UUIDV4)
  @Column(DataTypes.UUID)
  declare id: string;

  @AllowNull(false)
  @Column(DataTypes.STRING(255))
  declare name: string;

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;

  @DeletedAt
  declare deleted_at: Date;
}
