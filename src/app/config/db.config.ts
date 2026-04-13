
/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose from "mongoose";
import { envVar } from "./envVar.ts";
import { logger } from "./logger.config.ts";



export const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(envVar.MONGO_URI, {
      maxPoolSize: 20,
      minPoolSize: 5,
    });

    // Winston log object use then mongoDB connection successful
    logger.info("✅ MongoDB connected successfully");
  } catch (error: any) {
    logger.error("❌ MongoDB connection failed:", error?.message || error);
    process.exit(1);
  }
};
