// src/server.ts
import http from "http";
import app from "./app";
import { envVar } from "./app/config/envVar";
import { connectDB } from "./app/config/db.config";
import { logger } from "./app/config/logger.config";


const PORT = envVar.PORT || 5002;
const server = http.createServer(app);

const startServer = async () => {
  try {
    await connectDB(); // DB connect
    server.listen(PORT, () => logger.info(`✅ Server running on port ${PORT}`));
  } catch (error) {
    logger.error("Error starting server", { error });
    process.exit(1);
  }
};


// ---------------- Global Error & Shutdown Handlers ----------------

// Unhandled Promise Rejection
process.on("unhandledRejection", (reason, promise) => {
  logger.error("Unhandled Rejection at", { reason, promise });
  server.close(() => {
    logger.info("Server closed due to unhandled rejection");
    process.exit(1);
  });
});

// Uncaught Exception
process.on("uncaughtException", (error) => {
  logger.error("Uncaught Exception", { error });
  server.close(() => {
    logger.info("Server closed due to uncaught exception");
    process.exit(1);
  });
});

// SIGINT / SIGTERM
const gracefulShutdown = (signal: string) => {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    logger.info("Server closed. Exiting process.");
    process.exit(0);
  });
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

// Start the server
startServer();