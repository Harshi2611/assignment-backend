import { Router } from "express";

import { acceptInvite, login, refresh, register } from "../controllers/auth.controller";
import { validateBody } from "../middleware/validate-request.middleware";
import { loginSchema, registerSchema } from "../validators/auth.schema";

const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), register);
authRouter.post("/login", validateBody(loginSchema), login);
authRouter.post("/refresh", refresh);
authRouter.post("/accept-invite", acceptInvite);


export default authRouter;
