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
  HasMany,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from "sequelize-typescript";

import Organization from "./organization.model";
import User from "./user.model";
import Job from "./job.model";

export enum FileType {
  PDF = "pdf",
  DOCX = "docx",
  PNG = "png",
  JPG = "jpg",
}

export enum FileStatus {
  PENDING = "pending",
  PROCESSING = "processing",
  PROCESSED = "processed",
  FAILED = "failed",
}

@Table({
  timestamps: true,
  paranoid: true,
  tableName: "files",
  indexes: [
    // serves GET /files?status= and dashboard aggregation
    { fields: ["organization_id", "status"] },
    // serves GET /files?uploadedBy=
    { fields: ["organization_id", "uploaded_by"] },
    // serves GET /files?type=
    { fields: ["organization_id", "file_type"] },
  ],
})
export default class File extends Model {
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

  @ForeignKey(() => User)
  @AllowNull(false)
  @Column(DataTypes.UUID)
  declare uploaded_by: string;

  @BelongsTo(() => User)
  declare uploader: User;

  @AllowNull(false)
  @Column(DataTypes.STRING(255))
  declare original_name: string;

  // S3 object key, or relative path on local disk
  @AllowNull(false)
  @Column(DataTypes.STRING(500))
  declare storage_key: string;

  @AllowNull(false)
  @Column(DataTypes.ENUM(...Object.values(FileType)))
  declare file_type: FileType;

  @AllowNull(false)
  @Column(DataTypes.STRING(150))
  declare mime_type: string;

  @AllowNull(false)
  @Column(DataTypes.BIGINT)
  declare size_bytes: number;

  @AllowNull(false)
  @Default(FileStatus.PENDING)
  @Column(DataTypes.ENUM(...Object.values(FileStatus)))
  declare status: FileStatus;

  // page count for PDFs, width/height for images, etc.
  @Column(DataTypes.JSONB)
  declare metadata: Record<string, unknown> | null;

  @Column(DataTypes.STRING(500))
  declare thumbnail_key: string | null;

  @Column(DataTypes.TEXT)
  declare failure_reason: string | null;

 @HasMany(() => Job, "file_id")
  declare jobs: Job[];

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;

  @DeletedAt
  declare deleted_at: Date | null;
}
