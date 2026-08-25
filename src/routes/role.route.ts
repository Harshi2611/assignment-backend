import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/authorization.middleware";
import { organizationMiddleware } from "../middleware/organization.middleware";
import { listRoles } from "../controllers/role.controller";

const roleRouter = Router();

roleRouter.get(
  "/",
  authMiddleware,
  organizationMiddleware,
  requireRole("Owner", "Admin"),
  listRoles,
);

export default roleRouter;
