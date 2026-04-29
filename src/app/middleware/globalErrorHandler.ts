/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response, NextFunction } from "express"; // Correct import
import { duplicateError } from "../helpers/duplicate.error";
import { ZodError } from "zod";
import { castError } from "../helpers/cast.error";
import { validationError } from "../helpers/validation.error";
import { AppError } from "../helpers/AppError";
import { envVar } from "../config/envVar";

export const globalErrorHandler = (
  err: any,
  _req: Request,
  res: Response, // Ensure Response type here
  _next: NextFunction,
) => {
  void _next;

  let statusCode = 500;
  let message = "Internal Server Error";
  let errorSources: any[] = [];

  // 🔥 Mongo duplicate
  if (err?.code === 11000) {
    const simplified = duplicateError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
  }

  // 🔥 Zod error (SAFE CHECK)
  else if (err?.name === "ZodError") {
    const zodErr = err as ZodError;
    statusCode = 400;
    message = "Validation Error";
    errorSources = zodErr.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
  }

  // 🔥 Cast error
  else if (err?.name === "CastError") {
    const simplified = castError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
  }

  // 🔥 Mongoose validation
  else if (err?.name === "ValidationError") {
    const simplified = validationError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
    errorSources = simplified.errorSources || [];
  }

  // 🔥 Custom error
  else if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  }

  // 🔥 fallback
  else {
    message =
      envVar.NODE_ENV === "production"
        ? "Something went wrong"
        : err?.message || "Unknown Error";
  }

  // Double-check status method
  return res.status(statusCode).json({
    success: false,
    message,
    errorSources,
    ...(envVar.NODE_ENV === "development" && {
      stack: err?.stack,
    }),
  });
};
