import { Response } from "express";

export const generalResponse = async (
  response: Response,
  data: any = null,
  message: string,
  toast = false,
  responseType: "success" | "error" = "success",
  statusCode = 200,
) => {
  response.status(statusCode).send({
    data,
    message,
    toast,
    responseType,
  });
};
