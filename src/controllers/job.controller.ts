import { Request, Response } from "express";
import { retryJobService } from "../services/job.service";

export const retryController = async (req: Request, res: Response) => {
  try {
    const result = await retryJobService(
      req.params.id as string,
      req.organization?.id as string,
    );
    if (!result) return res.status(404).json({ message: "Job not found" });
    return res.status(200).json({ message: "Job re-queued", ...result });
  } catch (err) {
    if (err instanceof Error && err.message === "INVALID_JOB_STATE") {
      return res.status(400).json({
        message: "Only failed or dead-letter jobs can be retried",
      });
    }
    return res.status(500).json({ message: "Failed to retry job" });
  }
};
