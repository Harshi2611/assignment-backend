import multer from "multer";
import { Request } from "express";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
  "image/png": "png",
  "image/jpeg": "jpg",
};

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

const storage = multer.memoryStorage(); // buffer goes straight to S3 / disk in the service layer

const fileFilter = (
  req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  if (!ALLOWED_MIME_TYPES[file.mimetype]) {
    return cb(new Error("UNSUPPORTED_FILE_TYPE"));
  }
  cb(null, true);
};

export const uploadSingleFile = multer({
  storage,
  limits: { fileSize: MAX_SIZE_BYTES },
  fileFilter,
}).single("file");

export { ALLOWED_MIME_TYPES, MAX_SIZE_BYTES };
