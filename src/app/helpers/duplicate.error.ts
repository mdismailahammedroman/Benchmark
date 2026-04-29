/* eslint-disable @typescript-eslint/no-explicit-any */

import { TGenericsErrorResponse } from "../interface/error.types";



export const duplicateError = (err: any): TGenericsErrorResponse => {
  const message = `Duplicate field value: ${JSON.stringify(err.keyValue)}. Please use another value!`;
  return {
    statusCode: 400,
    message,
  };
};
