import { Request, Response } from "express";
import { findAllRoles } from "../repositories/role.repository";
import { generalResponse } from "../utils/generalResponse";

export const listRoles = async (req: Request, res: Response) => {
  try {
    const roles = await findAllRoles();

    return generalResponse(res, roles, "Roles fetched", false, "success", 200);
  } catch (error) {
    return generalResponse(
      res,
      null,
      "Failed to fetch roles",
      false,
      "error",
      500,
    );
  }
};
