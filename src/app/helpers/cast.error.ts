import mongoose from "mongoose";
import type { TGenericsErrorResponse } from "../interface/error.types.js";

export const castError = (
  err: mongoose.Error.CastError,
): TGenericsErrorResponse => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return {
    statusCode: 400,
    message,
  };
};
