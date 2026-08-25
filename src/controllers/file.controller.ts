import { Request, Response } from "express";
import { FileStatus, FileType } from "../models/file.model";
import {
  getFileDownloadUrlService,
  getFileStatusService,
  getFileSummaryService,
  listFilesForTenantService,
  softDeleteFileService,
  uploadAndEnqueueFileService,
} from "../services/file.service";
import { generalResponse } from "../utils/generalResponse";

export const fileUploadController = async (req: Request, res: Response) => {
  try {
    console.log(
      "🚀 ~ :14 ~ fileUploadController ~ req.organization?.id:",
      req.organization?.id,
      req.user?.id,
      req.file,
    );
    const result = await uploadAndEnqueueFileService({
      organizationId: req.organization?.id as string,
      userId: req.user?.id as string,
      file: req.file as Express.Multer.File,
    });

    return res.status(202).json({
      message: "File accepted for processing",
      ...result,
    });
  } catch (err) {
    console.log("🚀 ~ :12 ~ fileUploadController ~ err:", err);

    return generalResponse(
      res,
      null,
      "Failed to process upload",
      false,
      "error",
      500,
    );
  }
};

export const fileListController = async (req: Request, res: Response) => {
  const page = parseInt((req.query.page as string) || "1", 10);
  const limit = parseInt((req.query.limit as string) || "20", 10);

  const result = await listFilesForTenantService({
    organizationId: req.organization?.id as string,
    status: req.query.status as FileStatus | undefined,
    fileType: req.query.type as FileType | undefined,
    uploadedBy: req.query.uploadedBy as string | undefined,
    page,
    limit,
  });

  return res.status(200).json({
    data: result.rows,
    pagination: {
      page,
      limit,
      total: result.count,
      totalPages: Math.ceil(result.count / limit),
    },
  });
};

export const fileStatusController = async (req: Request, res: Response) => {
  const result = await getFileStatusService(
    String(req.params.id),
    req.organization?.id as string,
  );
  if (!result) return res.status(404).json({ message: "File not found" });
  return res.status(200).json(result);
};

export const fileDownloadController = async (req: Request, res: Response) => {
  const result = await getFileDownloadUrlService(
    String(req.params.id),
    req.organization?.id as string,
  );
  if (!result) return res.status(404).json({ message: "File not found" });
  return res.status(200).json(result);
};

export const fileRemoveController = async (req: Request, res: Response) => {
  const deleted = await softDeleteFileService(
    String(req.params.id),
    req.organization?.id as string,
  );
  if (!deleted) return res.status(404).json({ message: "File not found" });
  return res.status(204).send();
};

export const fileSummaryController = async (req: Request, res: Response) => {
  const result = await getFileSummaryService(req.organization?.id as string);
  return res.status(200).json(result);
};
