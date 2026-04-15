/* eslint-disable @typescript-eslint/no-explicit-any */
import type { TErrorSources } from "../interface/error.types.js";


export const zodError = (err: any) => {
  const errorSources: TErrorSources[] = [];
  err.issues.forEach((issue: any) => {
    errorSources.push({
      path: issue.path,
      message: issue.message,
    });
  });
  return {
    statusCode: 400,
    message: "Zod Validation Error",
    errorSources,
  };
};
