import { TErrorSources, TGenericsErrorResponse } from "../types/error.types";

export const validationError = (err: any): TGenericsErrorResponse => {
  const errorSources: TErrorSources[] = [];
  const error = Object.values(err.errors);
  error.forEach((err: any) => {
    errorSources.push({
      path: err.path,
      message: err.message,
    });
  });
  return {
    statusCode: 400,
    message: "Validation failed",
    errorSources,
  };
};
