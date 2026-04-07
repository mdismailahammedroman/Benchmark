import mongoose from "mongoose";
import { envVar } from "./envVar";
import { logger } from "./logger.config";


export const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(envVar.MONGO_URI);

    // Winston log object use then mongoDB connection successful
    logger.log({
      level: "info", // log level
      message: "✅ MongoDB connected successfully",
    });
  } catch (error: any) {
    logger.error("❌ MongoDB connection failed:", error?.message || error);
    process.exit(1);
  }
};
