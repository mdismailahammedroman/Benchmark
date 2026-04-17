import { ZodError } from "zod";
import { StatusCodes } from "http-status-codes";
import type { TErrorSources } from "../interface/error.types";

export const zodError = (err: ZodError) => {
  const errorSources: TErrorSources[] = err.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));

  return {
    statusCode: StatusCodes.BAD_REQUEST,
    message: "Validation Error",
    errorSources,
  };
};