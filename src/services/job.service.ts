import { JobStatus } from "../models/job.model";
import { fileQueue } from "../queues/file.queue";
import {
  findJobByIdScopedRepository,
  updateJobStatusRepository,
} from "../repositories/job.repository";

export const retryJobService = async (
  jobId: string,
  organizationId: string,
) => {
  const job = await findJobByIdScopedRepository(jobId, organizationId);
  if (!job) return null;

  if (job.status !== JobStatus.FAILED && job.status !== JobStatus.DEAD_LETTER) {
    throw new Error("INVALID_JOB_STATE");
  }

  const bullJob = await fileQueue.add(
    "process-file",
    { fileId: job.file_id, organizationId },
    { attempts: 3, backoff: { type: "exponential", delay: 5000 } },
  );

  await updateJobStatusRepository(job.id, JobStatus.QUEUED, {
    last_error: null,
  });

  return { jobId: job.id, bullmqJobId: bullJob.id };
};
