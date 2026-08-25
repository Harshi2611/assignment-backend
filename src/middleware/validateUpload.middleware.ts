import { NextFunction, Request, Response } from "express";
import multer from "multer";
import { uploadSingleFile } from "./upload.middleware";

// Wraps multer so its errors come back as clean 422s instead of multer's raw error shape
export const validateUpload = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  uploadSingleFile(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      return res.status(422).json({ message: `Upload error: ${err.message}` });
    }
    if (err instanceof Error && err.message === "UNSUPPORTED_FILE_TYPE") {
      return res.status(422).json({
        message: "Only PDF, DOCX, PNG, JPG files are allowed",
      });
    }
    if (err) {
      return res.status(422).json({ message: "File validation failed" });
    }
    if (!req.file) {
      return res.status(422).json({ message: "No file provided" });
    }
    return next();
  });
};
