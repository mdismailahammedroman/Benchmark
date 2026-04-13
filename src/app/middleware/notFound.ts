import type{ Request, Response } from "express";
import { StatusCodes } from "http-status-codes";

export const notFound = (req: Request, res: Response, ) => {
  const error = new Error(`Can't find ${req.originalUrl} on this server`);
  res.status(StatusCodes.NOT_FOUND).json({
    status: "fail",
    message: error.message,
  });
};
