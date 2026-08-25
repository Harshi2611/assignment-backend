import { Role } from "../middleware/authorization.middleware";

declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      role_id: string;
      organization_id: string;
      role_name: Role;
      organization_name: string;
      name: string;
    }
    interface Request {
      organization?: {
        id: string;
      };
    }
  }
}

export {};
