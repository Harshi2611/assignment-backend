import { Job, Worker } from "bullmq";
import { redisConnection } from "../lib/redis";
import { getObjectBuffer } from "../lib/s3";
import { FileStatus } from "../models/file.model";
import { JobStatus } from "../models/job.model";

import { io } from "../lib/socket";
import { updateFileStatusRepository } from "../repositories/file.repository";
import {
  findJobByBullmqIdRepository,
  markJobDeadLetterRepository,
  updateJobStatusRepository,
} from "../repositories/job.repository";
import { deadLetterQueue } from "./file.queue";

interface FileJobData {
  fileId: string;
  organizationId: string;
}

const MAX_ATTEMPTS = 3;

const processFileJob = async (job: Job<FileJobData>) => {
  const { fileId, organizationId } = job.data;

  const jobRecord = await findJobByBullmqIdRepository(job.id as string);
  if (jobRecord)
    await updateJobStatusRepository(jobRecord.id, JobStatus.ACTIVE);

  await updateFileStatusRepository(
    fileId,
    organizationId,
    FileStatus.PROCESSING,
  );
  io.to(`org:${organizationId}`).emit("file:status", {
    fileId,
    status: "processing",
  });

  // Stage 4 — extract metadata + generate thumbnail
  const buffer = await getObjectBuffer(`${organizationId}/${fileId}`); // adjust key lookup as needed
  const metadata: Record<string, unknown> = {};

  // TODO: real extraction — pdf-lib for page count, sharp for image dimensions/thumbnail
  // kept minimal here so the pipeline runs end-to-end; swap in real logic per file_type
  metadata.processedAt = new Date().toISOString();
  metadata.sizeBytes = buffer.length;

  await updateFileStatusRepository(
    fileId,
    organizationId,
    FileStatus.PROCESSED,
    {
      metadata,
    },
  );

  if (jobRecord)
    await updateJobStatusRepository(jobRecord.id, JobStatus.COMPLETED);

  io.to(`org:${organizationId}`).emit("file:status", {
    fileId,
    status: "processed",
  });

  return { fileId, status: "processed" };
};

export const fileWorker = new Worker<FileJobData>(
  "file-processing",
  processFileJob,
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
    // final failure — move to dead-letter queue
    await updateFileStatusRepository(
      fileId,
      organizationId,
      FileStatus.FAILED,
      {
        failure_reason: err.message,
      },
    );
    if (jobRecord) await markJobDeadLetterRepository(jobRecord.id, err.message);
    await deadLetterQueue.add("dead-letter-file", job.data, { jobId: job.id });
    io.to(`org:${organizationId}`).emit("file:status", {
      fileId,
      status: "failed",
    });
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
