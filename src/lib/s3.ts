import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import fs from "fs";
import path from "path";
import { signLocalFileToken } from "./localSignedUrl";

const USE_LOCAL_STORAGE = process.env.STORAGE_DRIVER === "local";
const LOCAL_STORAGE_DIR = process.env.LOCAL_STORAGE_DIR || "./storage";
const BUCKET_NAME = process.env.S3_BUCKET_NAME as string;

const s3Client = new S3Client({
  region: process.env.AWS_REGION || "ap-south-1",
  endpoint: process.env.S3_ENDPOINT, // set this to LocalStack's endpoint for local dev, e.g. http://localhost:4566
  forcePathStyle: !!process.env.S3_ENDPOINT, // required for LocalStack path-style URLs
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "test",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "test",
  },
});

const ensureLocalDir = (key: string) => {
  const fullDir = path.dirname(path.join(LOCAL_STORAGE_DIR, key));
  fs.mkdirSync(fullDir, { recursive: true });
};

// Stage 2 — pre-signed PUT URL for the client (or caller) to upload directly to S3
export const getPresignedPutUrl = async (
  storageKey: string,
  mimeType: string,
): Promise<string> => {
  if (USE_LOCAL_STORAGE) {
    ensureLocalDir(storageKey);
    // local fallback has no real "presigned URL" — return a local pseudo-path
    return `local://${storageKey}`;
  }

  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: storageKey,
    ContentType: mimeType,
  });

  return getSignedUrl(s3Client, command, { expiresIn: 300 }); // 5 min to complete upload
};

export const putObjectDirect = async (
  storageKey: string,
  buffer: Buffer,
  mimeType: string,
): Promise<void> => {
  if (USE_LOCAL_STORAGE) {
    ensureLocalDir(storageKey);
    fs.writeFileSync(path.join(LOCAL_STORAGE_DIR, storageKey), buffer);
    return;
  }

  await s3Client.send(
    new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: storageKey,
      Body: buffer,
      ContentType: mimeType,
    }),
  );
};

// Used by the download endpoint — never stream raw bytes from the API server
export const getPresignedGetUrl = async (
  storageKey: string,
  expiresInSeconds = 300,
): Promise<string> => {
  if (USE_LOCAL_STORAGE) {
    // for local dev, issue a short-lived signed token instead — see lib/localSignedUrl.ts
    return signLocalFileToken(storageKey, expiresInSeconds);
  }

  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: storageKey,
  });

  return getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });
};

// Used by the async delete job after DELETE /files/:id soft-deletes the DB row
export const deleteObject = async (storageKey: string): Promise<void> => {
  if (USE_LOCAL_STORAGE) {
    const fullPath = path.join(LOCAL_STORAGE_DIR, storageKey);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    return;
  }

  await s3Client.send(
    new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: storageKey }),
  );
};

// Used by the worker to actually read file bytes for metadata extraction / thumbnailing
export const getObjectBuffer = async (storageKey: string): Promise<Buffer> => {
  if (USE_LOCAL_STORAGE) {
    return fs.readFileSync(path.join(LOCAL_STORAGE_DIR, storageKey));
  }

  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: storageKey,
  });
  const response = await s3Client.send(command);
  const stream = response.Body as NodeJS.ReadableStream;

  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
};
