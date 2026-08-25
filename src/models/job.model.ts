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
  UpdatedAt,
} from "sequelize-typescript";

import File from "./file.model";
import Organization from "./organization.model";

export enum JobStatus {
  QUEUED = "queued",
  ACTIVE = "active",
  COMPLETED = "completed",
  FAILED = "failed",
  DEAD_LETTER = "dead_letter",
}

@Table({
  timestamps: true,
  tableName: "jobs",
  indexes: [
    { fields: ["organization_id", "status"] },
    { fields: ["file_id"] },
    { unique: true, fields: ["bullmq_job_id"] },
  ],
})
export default class Job extends Model {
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

  @ForeignKey(() => File)
  @AllowNull(false)
  @Column(DataTypes.UUID)
  declare file_id: string;

  @BelongsTo(() => File)
  declare file: File;

  // BullMQ's own job id, so the DB row is our durable mirror of queue state
  @AllowNull(false)
  @Column(DataTypes.STRING(100))
  declare bullmq_job_id: string;

  @AllowNull(false)
  @Default(JobStatus.QUEUED)
  @Column(DataTypes.ENUM(...Object.values(JobStatus)))
  declare status: JobStatus;

  @AllowNull(false)
  @Default(0)
  @Column(DataTypes.INTEGER)
  declare attempts: number;

  @Column(DataTypes.TEXT)
  declare last_error: string | null;

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;
}
