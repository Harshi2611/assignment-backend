import { NextFunction, Request, Response } from "express";
import { Organization } from "../models";
import { generalResponse } from "../utils/generalResponse";

export const organizationMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.user) {
    return generalResponse(res, null, "Unauthorized", false, "error", 401);
  }

  const organization = await Organization.findOne({
    where: { id: req.user.organization_id },
  });

  if (!organization) {
    return generalResponse(
      res,
      null,
      "Invalid organization",
      false,
      "error",
      400,
    );
  }

  req.organization = { id: organization.id };
  next();
};
