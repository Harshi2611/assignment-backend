import { Job, Worker } from "bullmq";
import { redisConnection } from "../lib/redis";
import { deleteObject, getObjectBuffer } from "../lib/s3";
import { FileStatus } from "../models/file.model";
import { JobStatus } from "../models/job.model";

import { io } from "../lib/socket";
import {
  findFileByIdScoped,
  updateFileStatusRepository,
} from "../repositories/file.repository";
import {
  findJobByBullmqIdRepository,
  markJobDeadLetterRepository,
  updateJobStatusRepository,
} from "../repositories/job.repository";
import { deadLetterQueue } from "./file.queue";

interface FileJobData {
  fileId: string;
  jobId: string;
  organizationId: string;
}

const MAX_ATTEMPTS = 3;

const handleProcessFile = async (job: Job<FileJobData>) => {
  const { fileId, organizationId, jobId } = job.data;
  // throw new Error("Forced processing failure");

  await updateJobStatusRepository(jobId, JobStatus.ACTIVE);

  await updateFileStatusRepository(
    fileId,
    organizationId,
    FileStatus.PROCESSING,
  );

  io.to(`org:${organizationId}`).emit("file:status", {
    fileId,
    status: FileStatus.PROCESSING,
  });

  // Get file record to get the actual S3 storage key
  const file = await findFileByIdScoped(fileId, organizationId);

  if (!file) {
    throw new Error("FILE_NOT_FOUND");
  }

  // Use the actual storage key
  const buffer = await getObjectBuffer(file.storage_key);

  const metadata: Record<string, unknown> = {
    processedAt: new Date().toISOString(),
    sizeBytes: buffer.length,
  };

  await updateFileStatusRepository(
    fileId,
    organizationId,
    FileStatus.PROCESSED,
    {
      metadata,
    },
  );

  await updateJobStatusRepository(jobId, JobStatus.COMPLETED);

  io.to(`org:${organizationId}`).emit("file:status", {
    fileId,
    status: FileStatus.PROCESSED,
  });

  return {
    fileId,
    status: FileStatus.PROCESSED,
  };
};

const handleDeleteS3Object = async (job: Job<FileJobData>) => {
  const { fileId, organizationId } = job.data;

  // paranoid: false — the file row is soft-deleted, so we must bypass
  // the default paranoid filter to still find its storage_key
  const file = await findFileByIdScoped(fileId, organizationId, {
    paranoid: false,
  });

  if (!file) {
    // nothing to clean up — file record doesn't exist at all
    return { fileId, status: "skipped" };
  }

  await deleteObject(file.storage_key);

  return { fileId, status: "deleted" };
};

// Dispatcher — routes each job to its handler based on job.name
const processJob = async (job: Job<FileJobData>) => {
  switch (job.name) {
    case "process-file":
      return handleProcessFile(job);
    case "delete-s3-object":
      return handleDeleteS3Object(job);
    default:
      throw new Error(`Unknown job type: ${job.name}`);
  }
};

export const fileWorker = new Worker<FileJobData>(
  "file-processing",
  processJob,
  {
    connection: redisConnection,
    concurrency: 5,
  },
);

fileWorker.on("failed", async (job, err) => {
  if (!job) return;
  const { fileId, organizationId } = job.data;

  const jobRecord = await findJobByBullmqIdRepository(job.id as string);

  if (job.attemptsMade >= MAX_ATTEMPTS) {
    if (job.name === "process-file") {
      await updateFileStatusRepository(
        fileId,
        organizationId,
        FileStatus.FAILED,
        {
          failure_reason: err.message,
        },
      );
      io.to(`org:${organizationId}`).emit("file:status", {
        fileId,
        status: "failed",
      });
    }

    if (jobRecord) await markJobDeadLetterRepository(jobRecord.id, err.message);
    await deadLetterQueue.add(job.name, job.data);
  } else {
    if (jobRecord) {
      await updateJobStatusRepository(jobRecord.id, JobStatus.FAILED, {
        attempts: job.attemptsMade,
        last_error: err.message,
      });
    }
  }
});

fileWorker.on("error", (err) => {
  console.error("Worker error:", err);
});
