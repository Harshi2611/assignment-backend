import Job, { JobStatus } from "../models/job.model";

export const createJobRepository = async (data: {
  organization_id: string;
  file_id: string;
  bullmq_job_id: string | null;
}) => {
  return Job.create({ ...data, status: JobStatus.QUEUED });
};

export const findJobByIdScopedRepository = async (
  id: string,
  organizationId: string,
) => {
  return Job.findOne({ where: { id, organization_id: organizationId } });
};

export const findJobByBullmqIdRepository = async (bullmqJobId: string) => {
  return Job.findOne({ where: { bullmq_job_id: bullmqJobId } });
};

export const updateJobStatusRepository = async (
  id: string,
  status: JobStatus,
  extra: Partial<{ attempts: number; last_error: string | null }> = {},
) => {
  const [count] = await Job.update({ status, ...extra }, { where: { id } });
  return count > 0;
};

export const markJobDeadLetterRepository = async (
  id: string,
  lastError: string,
) => {
  return updateJobStatusRepository(id, JobStatus.DEAD_LETTER, {
    last_error: lastError,
  });
};

// repositories/job.repository.ts

export const updateJobBullmqIdRepository = async (
  jobId: string,
  bullmqJobId: string,
) => {
  return Job.update(
    {
      bullmq_job_id: bullmqJobId,
    },
    {
      where: {
        id: jobId,
      },
    },
  );
};
