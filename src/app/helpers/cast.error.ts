import mongoose from "mongoose";
import { TGenericsErrorResponse } from "../types/error.types";

export const castError = (
  err: mongoose.Error.CastError,
): TGenericsErrorResponse => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return {
    statusCode: 400,
    message,
  };
};
