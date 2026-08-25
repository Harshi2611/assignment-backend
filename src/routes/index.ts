import { Router } from "express";

import authRouter from "./auth.route";
import fileRouter from "./file.routes";
import userRouter from "./user.route";
import roleRouter from "./role.route";

const router = Router();

router.use("/auth", authRouter);

router.use("/users", userRouter);

router.use("/files", fileRouter);

router.use("/roles", roleRouter);

export default router;
