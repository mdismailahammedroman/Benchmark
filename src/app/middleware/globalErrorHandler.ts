import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { TErrorSources } from "../types/error.types";
import { envVar } from "../config/envVar";
import { AppError } from "../helpers/AppError";
import { castError } from "../helpers/cast.error";
import { duplicateError } from "../helpers/duplicate.error";
import { zodError } from "../helpers/zod.error";
import { validationError } from "../helpers/validation.error";

export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let statusCode = 500;
  let message = `Something went wrong ${err.message}`;
  let errorSources: TErrorSources[] = [];

  // Handling different error cases
  if (err.code === 11000) {
    // Duplicate Error
    const simplifiedError = duplicateError(err);
    statusCode = simplifiedError.statusCode;
    message = simplifiedError.message;
  } else if (err.name === "ZodError") {
    // Zod validation error
    const simplifiedError = zodError(err);
    statusCode = simplifiedError.statusCode;
    message = simplifiedError.message;
    errorSources = simplifiedError.errorSources as TErrorSources[];
  } else if (err.name === "CastError") {
    // Cast Error (e.g. invalid ObjectId)
    const simplifiedError = castError(err);
    statusCode = simplifiedError.statusCode;
    message = simplifiedError.message;
  } else if (err.name === "ValidationError") {
    // Mongoose validation error
    const simplifiedError = validationError(err);
    statusCode = simplifiedError.statusCode;
    errorSources = simplifiedError.errorSources as TErrorSources[];
    message = simplifiedError.message;
  } else if (err instanceof AppError) {
    // Custom AppError
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof Error) {
    statusCode = 500;
    message = err.message;
  }

  // Send error response
  res.status(statusCode).json({
    success: false,
    message,
    errorSources,
    err: envVar.NODE_ENV === "development" ? err : null,
    stack: envVar.NODE_ENV === "development" ? err.stack : null,
  });
};
