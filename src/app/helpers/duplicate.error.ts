/* eslint-disable @typescript-eslint/no-explicit-any */
import type { TGenericsErrorResponse } from "../interface/error.types.js";


export const duplicateError = (err: any): TGenericsErrorResponse => {
  const message = `Duplicate field value: ${JSON.stringify(err.keyValue)}. Please use another value!`;
  return {
    statusCode: 400,
    message,
  };
};
