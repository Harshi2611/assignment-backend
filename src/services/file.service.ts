import { randomUUID } from "crypto";
import { getPresignedGetUrl, putObjectDirect } from "../lib/s3";
import { FileStatus, FileType } from "../models/file.model";
import { fileQueue } from "../queues/file.queue";
import {
  aggregateFileSummaryRepository,
  createFileRepository,
  findFileByIdScopedRepository,
  listFilesRepository,
  softDeleteFileRepository,
} from "../repositories/file.repository";
import {
  createJobRepository,
  updateJobBullmqIdRepository,
} from "../repositories/job.repository";

const MIME_TO_TYPE: Record<string, FileType> = {
  "application/pdf": FileType.PDF,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    FileType.DOCX,
  "image/png": FileType.PNG,
  "image/jpeg": FileType.JPG,
};

export const uploadAndEnqueueFileService = async (params: {
  organizationId: string;
  userId: string;
  file: Express.Multer.File;
}) => {
  const { organizationId, userId, file } = params;
  const fileType = MIME_TO_TYPE[file.mimetype];
  const storageKey = `${organizationId}/${randomUUID()}-${file.originalname}`;

  // Stage 2 — store file (S3 or local fallback handled inside s3 lib)
  await putObjectDirect(storageKey, file.buffer, file.mimetype);

  // in a real impl, PUT the buffer to that URL here, or write to local disk fallback

  const fileRecord = await createFileRepository({
    organization_id: organizationId,
    uploaded_by: userId,
    original_name: file.originalname,
    storage_key: storageKey,
    file_type: fileType,
    mime_type: file.mimetype,
    size_bytes: file.size,
  });

  const jobRecord = await createJobRepository({
    organization_id: organizationId,
    file_id: fileRecord.id,
    bullmq_job_id: null,
  });
  // Stage 3 — enqueue job, return 202 immediately, never block on processing
  const bullJob = await fileQueue.add(
    "process-file",
    { fileId: fileRecord.id, organizationId, jobId: jobRecord.id },
    { attempts: 3, backoff: { type: "exponential", delay: 5000 } },
  );
  await updateJobBullmqIdRepository(jobRecord.id, bullJob.id as string);

  return { fileId: fileRecord.id, jobId: jobRecord.id };
};

export const listFilesForTenantService = async (params: {
  organizationId: string;
  status?: FileStatus;
  fileType?: FileType;
  uploadedBy?: string;
  page?: number;
  limit?: number;
}) => {
  return listFilesRepository({
    organizationId: params.organizationId,
    status: params.status,
    fileType: params.fileType,
    uploadedBy: params.uploadedBy,
    page: params.page ?? 1,
    limit: params.limit ?? 20,
  });
};

export const getFileStatusService = async (
  fileId: string,
  organizationId: string,
) => {
  const file = await findFileByIdScopedRepository(fileId, organizationId);
  if (!file) return null;
  return { id: file.id, status: file.status };
};

export const getFileDownloadUrlService = async (
  fileId: string,
  organizationId: string,
) => {
  const file = await findFileByIdScopedRepository(fileId, organizationId);
  if (!file) return null;
  // never stream raw bytes — always hand back a time-limited signed URL
  const url = await getPresignedGetUrl(file.storage_key, 60 * 5); // 5 min expiry
  return { url, expiresInSeconds: 300 };
};

export const softDeleteFileService = async (
  fileId: string,
  organizationId: string,
) => {
  const deleted = await softDeleteFileRepository(fileId, organizationId);
  if (deleted) {
    // schedule async S3 cleanup, don't block the request
    await fileQueue.add(
      "delete-s3-object",
      { fileId, organizationId },
      { delay: 0 },
    );
  }
  return deleted;
};

export const getFileSummaryService = async (organizationId: string) => {
  return aggregateFileSummaryRepository(organizationId);
};
