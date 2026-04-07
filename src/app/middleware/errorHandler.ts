import { StatusCodes } from "http-status-codes";
import { NextFunction } from "./../../../node_modules/@types/express-serve-static-core/index.d";
import { Request, Response } from "express";

export const errorHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const error = new Error(`can't find ${req.originalUrl} on this server`);
  res.status(StatusCodes.NOT_FOUND).json({
    status: "fail",
    message: error.message,
  });
};
