import { Role } from "../middleware/authorization.middleware";

declare global {
  namespace Express {
    interface User {
      user_id: number;
      email: string;
      role_id: number;
      organization_id: number;
      role_name: Role;
    }
    interface Request {
      organization?: {
        id: string;
      };
    }
  }
}

export {};
