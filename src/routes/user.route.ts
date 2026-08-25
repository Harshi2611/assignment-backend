import { Router } from "express";
import {
  deleteUser,
  inviteUser,
  listUsers,
  updateUserRole,
} from "../controllers/user.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { requireRole } from "../middleware/authorization.middleware";
import { organizationMiddleware } from "../middleware/organization.middleware";

const userRouter = Router();
userRouter.use(authMiddleware, organizationMiddleware);

userRouter.get("/", requireRole("Owner", "Admin"), listUsers);

userRouter.post("/invite", requireRole("Owner", "Admin"), inviteUser);

userRouter.patch("/:id/role", requireRole("Owner",'Admin'), updateUserRole);

userRouter.delete("/:id", requireRole("Owner"), deleteUser);

export default userRouter;
