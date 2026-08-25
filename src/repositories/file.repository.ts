import { Op, WhereOptions } from "sequelize";
import File, { FileStatus, FileType } from "../models/file.model";
import { Job } from "../models";

interface ListFilesParams {
  organizationId: string;
  status?: FileStatus;
  fileType?: FileType;
  uploadedBy?: string;
  page: number;
  limit: number;
}

export const createFileRepository = async (data: {
  organization_id: string;
  uploaded_by: string;
  original_name: string;
  storage_key: string;
  file_type: FileType;
  mime_type: string;
  size_bytes: number;
}) => {
  return File.create({ ...data, status: FileStatus.PENDING });
};

export const findFileByIdScopedRepository = async (
  id: string,
  organizationId: string,
) => {
  // every lookup goes through organization_id — this is the line that
  // prevents cross-tenant access if a route handler ever forgets to scope
  return File.findOne({ where: { id, organization_id: organizationId } });
};

export const listFilesRepository = async (params: ListFilesParams) => {
  const where: WhereOptions = { organization_id: params.organizationId };

  if (params.status) where.status = params.status;
  if (params.fileType) where.file_type = params.fileType;
  if (params.uploadedBy) where.uploaded_by = params.uploadedBy;

  const offset = (params.page - 1) * params.limit;

  return File.findAndCountAll({
    where,
    // projection discipline — no need to ship storage_key or metadata blobs in a list view
    attributes: [
      "id",
      "original_name",
      "file_type",
      "mime_type",
      "size_bytes",
      "status",
      "thumbnail_key",
      "uploaded_by",
      "created_at",
    ],
    include: [
      {
        model: Job,
        as: "jobs",
        attributes: ["id", "status"],
        separate: true,
        limit: 1,
        order: [["created_at", "DESC"]],
      },
    ],
    order: [["created_at", "DESC"]],
    offset,
    limit: params.limit,
  });
};

export const updateFileStatusRepository = async (
  id: string,
  organizationId: string,
  status: FileStatus,
  extra: Partial<{
    metadata: Record<string, unknown>;
    thumbnail_key: string;
    failure_reason: string;
  }> = {},
) => {
  const [count] = await File.update(
    { status, ...extra },
    { where: { id, organization_id: organizationId } },
  );
  return count > 0;
};

export const softDeleteFileRepository = async (
  id: string,
  organizationId: string,
) => {
  const count = await File.destroy({
    where: { id, organization_id: organizationId },
  });
  return count > 0;
};

export const aggregateFileSummaryRepository = async (
  organizationId: string,
) => {
  const totalFiles = await File.count({
    where: { organization_id: organizationId },
  });

  const totalStorage = await File.sum("size_bytes", {
    where: { organization_id: organizationId },
  });

  const byStatus = await File.findAll({
    where: { organization_id: organizationId },
    attributes: [
      "status",
      [File.sequelize!.fn("COUNT", File.sequelize!.col("id")), "count"],
    ],
    group: ["status"],
    raw: true,
  });

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const uploadedThisWeek = await File.count({
    where: {
      organization_id: organizationId,
      created_at: { [Op.gte]: sevenDaysAgo },
    },
  });

  return {
    totalFiles,
    totalStorageBytes: totalStorage || 0,
    filesPerStatus: byStatus,
    uploadedThisWeek,
  };
};
export const findFileByIdScoped = async (
  id: string,
  organizationId: string,
  options: { paranoid?: boolean } = {},
) => {
  return File.findOne({
    where: { id, organization_id: organizationId },
    paranoid: options.paranoid ?? true,
  });
};
