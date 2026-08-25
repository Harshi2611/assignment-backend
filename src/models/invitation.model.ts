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
  UpdatedAt,
} from "sequelize-typescript";

import Organization from "./organization.model";
import Role from "./role.model";
import User from "./user.model";

@Table({
  timestamps: true,
  paranoid: true,
  tableName: "invitations",
})
export default class Invitation extends Model {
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
  @Column(DataTypes.STRING(255))
  declare email: string;

  @ForeignKey(() => Role)
  @AllowNull(false)
  @Column(DataTypes.UUID)
  declare role_id: string;

  @BelongsTo(() => Role)
  declare role: Role;

  @AllowNull(false)
  @Column(DataTypes.STRING(255))
  declare token: string;

  @AllowNull(false)
  @Column(DataTypes.DATE)
  declare expires_at: Date;

  @AllowNull(false)
  @Default("pending")
  @Column(DataTypes.ENUM("pending", "accepted", "expired", "cancelled"))
  declare status: "pending" | "accepted" | "expired" | "cancelled";

  @ForeignKey(() => User)
  @AllowNull(false)
  @Column(DataTypes.UUID)
  declare invited_by: string;

  @BelongsTo(() => User)
  declare inviter: User;

  @Column(DataTypes.DATE)
  declare accepted_at: Date | null;

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;

  @DeletedAt
  declare deleted_at: Date | null;
}
