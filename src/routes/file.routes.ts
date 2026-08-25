import { Router } from "express";
import {
  fileDownloadController,
  fileListController,
  fileRemoveController,
  fileStatusController,
  fileSummaryController,
  fileUploadController,
} from "../controllers/file.controller";
import { retryController } from "../controllers/job.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/authorization.middleware";
import { organizationMiddleware } from "../middleware/organization.middleware";
import { validateUpload } from "../middleware/validateUpload.middleware";

const fileRouter = Router();

// every route here needs: authenticated, tenant-scoped, then role-checked
fileRouter.use(authMiddleware, organizationMiddleware);

fileRouter.post(
  "/upload",
  requireRole("Editor", "Admin", "Owner"), // Editor+ (Owner/Admin also pass via rank check)
  validateUpload,
  fileUploadController,
);

fileRouter.get(
  "/",
  requireRole("Viewer", "Owner", "Admin", "Editor"),
  fileListController,
);

fileRouter.get(
  "/:id/status",
  requireRole("Viewer", "Owner", "Admin", "Editor"),
  fileStatusController,
);

fileRouter.get("/:id/download", requireRole("Viewer"), fileDownloadController);

fileRouter.delete("/:id", requireRole("Admin"), fileRemoveController);

fileRouter.get("/reports/summary", requireRole("Admin"), fileSummaryController);

fileRouter.get("/jobs/:id/retry", requireRole("Admin"), retryController);

export default fileRouter;
