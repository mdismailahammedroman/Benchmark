import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { TErrorSources } from "../interface/error.types";
import { envVar } from "../config/envVar";
import { AppError } from "../helpers/AppError";
import { castError } from "../helpers/cast.error";
import { duplicateError } from "../helpers/duplicate.error";
import { zodError } from "../helpers/zod.error";
import { validationError } from "../helpers/validation.error";


export const globalErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {

  let statusCodes = 500;
  let message = `Something went wrong ${err.message}`;
  let errorSources: TErrorSources[] = [];


  // Duplicate error
  if (err.code === 11000) {
    const simplifiedError = duplicateError(err);
    statusCodes = simplifiedError.statusCode;
    message = simplifiedError.message;
  }
  // Zod Error
  else if (err.name === 'ZodError') {
    const simplifiedError = zodError(err);
    statusCodes = simplifiedError.statusCode;
    message = simplifiedError.message;
    errorSources = simplifiedError.errorSources as TErrorSources[];
  }
  // Cast Error
  else if (err.name === 'CastError') {
    const simplifiedError = castError(err);
    statusCodes = simplifiedError.statusCode;
    message = simplifiedError.message;
  }
  // Validation Error
  else if (err.name === 'ValidationError') {
    const simplifiedError = validationError(err);
    statusCodes = simplifiedError.statusCode;
    errorSources = simplifiedError.errorSources as TErrorSources[];
    message = simplifiedError.message;
  } else if (err instanceof AppError) {
    statusCodes = err.statusCode;
    message = err.message;
  } else if (err instanceof Error) {
    statusCodes = 500;
    message = err.message;
  }

  res.status(statusCodes).json({
    success: false,
    message,
    errorSources,
    err: envVar.NODE_ENV === 'development' ? err : null,
    stack: envVar.NODE_ENV === 'development' ? err.stack : null,
  });

};