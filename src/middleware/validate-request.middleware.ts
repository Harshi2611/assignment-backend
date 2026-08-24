import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";
import { generalResponse } from "../utils/generalResponse";

export const validateBody = (schema: ZodType) => {
  return (request: Request, response: Response, next: NextFunction) => {
    const result = schema.safeParse(request.body);

    if (!result.success) {
      return generalResponse(
        response,
        result.error.flatten(),
        "Invalid request body",
        false,
        "error",
        400,
      );
    }

    request.body = result.data;
    next();
  };
};
