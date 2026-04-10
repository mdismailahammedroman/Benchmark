import { connectDB } from "./app/config/db.config.ts";
import http from "http";
import mongoose from "mongoose";
import { logger } from "./app/config/logger.config.ts";
import { envVar } from "./app/config/envVar.ts";
import app from "./app.ts";

const PORT = envVar.PORT || 5002;
const server = http.createServer(app);

// =============================
// ❗ Catch uncaughtException FIRST
// =============================
process.on("uncaughtException", (error) => {
  logger.error("Uncaught Exception", { error });
  process.exit(1);
});

// =============================
// 🚀 Start Server
// =============================
const startServer = async () => {
  try {
    await connectDB();

    server.listen(PORT, () => {
      logger.info(
        `🚀 Server running on port ${PORT} in ${envVar.NODE_ENV} mode`,
      );
    });
  } catch (error) {
    logger.error("Error starting server", { error });
    process.exit(1);
  }
};

// =============================
// ⚠️ Unhandled Rejection
// =============================
process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection", { reason, promise });

  if (server.listening) {
    server.close(() => {
      process.exit(1);
    });
  } else {
    process.exit(1);
  }
});

// =============================
// 🔻 Graceful Shutdown
// =============================
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Shutting down gracefully...`);

  await mongoose.connection.close();

  server.close(() => {
    logger.info("Server closed. Exiting process.");
    process.exit(0);
  });
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

// =============================
// ❗ Server Error Handler
// =============================
server.on("error", (error) => {
  logger.error("Server error", { error });
  process.exit(1);
});

// =============================
startServer();
