import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/authorization.middleware";
import { organizationMiddleware } from "../middleware/organization.middleware";
import { inviteUser, listUsers, updateUserRole } from "../controllers/user.controller";

const userRouter = Router();

userRouter.get(
  "/users",
  authMiddleware,
  organizationMiddleware,
  requireRole("Owner", "Admin"),
  listUsers,
);

userRouter.post(
  "/users/invite",
  authMiddleware,
  organizationMiddleware,
  requireRole("Owner", "Admin"),
  inviteUser,
);

userRouter.patch(
  "/users/:id/role",
  authMiddleware,
  organizationMiddleware,
  requireRole("Owner"),
  updateUserRole,
);

export default userRouter;
