/* eslint-disable @typescript-eslint/no-explicit-any */
import { envVar } from "../config/envVar.ts";
import { AppError } from "../helpers/AppError.ts";
import { validationError } from "../helpers/validation.error.ts";
import { castError } from "../helpers/cast.error.ts";
import { zodError } from "../helpers/zod.error.ts";
import { duplicateError } from "../helpers/duplicate.error.ts";
import type { TErrorSources } from "../interface/error.types.js";
import type {  Request, Response } from "express";


export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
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
  } 
  else if (err.name === "CastError") {
    // Cast Error (e.g. invalid ObjectId)
    const simplifiedError = castError(err);
    statusCode = simplifiedError.statusCode;
    message = simplifiedError.message;
  } 
  else if (err.name === "ValidationError") {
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
