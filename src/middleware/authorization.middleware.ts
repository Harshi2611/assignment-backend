import { NextFunction, Request, Response } from "express";
import { generalResponse } from "../utils/generalResponse";

export type Role = "Owner" | "Admin" | "Editor" | "Viewer";

export const requireRole = (...allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role_name)) {
      return generalResponse(
        res,
        null,
        "Insufficient permissions",
        false,
        "error",
        403,
      );
    }
    next();
  };
};
