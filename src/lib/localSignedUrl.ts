import jwt from "jsonwebtoken";

const LOCAL_TOKEN_SECRET = process.env.LOCAL_FILE_TOKEN_SECRET || "dev-secret";
const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:4000";

// Local-dev stand-in for a presigned S3 URL: a short-lived JWT tied to the storage key,
// verified by a dedicated GET /local-files/:token route that streams the file once.
export const signLocalFileToken = (
  storageKey: string,
  expiresInSeconds: number,
): string => {
  const token = jwt.sign({ storageKey }, LOCAL_TOKEN_SECRET, {
    expiresIn: expiresInSeconds,
  });
  return `${API_BASE_URL}/local-files/${token}`;
};

export const verifyLocalFileToken = (token: string): { storageKey: string } => {
  return jwt.verify(token, LOCAL_TOKEN_SECRET) as { storageKey: string };
};
