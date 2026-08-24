import { NextFunction, Request, Response } from "express";
import passport from "passport";
import { generalResponse } from "../utils/generalResponse";

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  passport.authenticate(
    "jwt",
    { session: false },
    (err: Error | null, user: Express.User | false) => {
      if (err || !user) {
        return generalResponse(
          res,
          null,
          "Access denied: Invalid or missing token",
          false,
          "error",
          401,
        );
      }
      req.user = user;
      next();
    },
  )(req, res, next);
};
