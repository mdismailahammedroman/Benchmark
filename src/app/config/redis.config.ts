import { createClient } from "redis";
import { envVar } from "./envVar";
import { logger } from "./logger.config";


// Create Redis client
export const redisClient = createClient({
  // username: envVar.REDIS.REDIS_USERNAME,
  // password: envVar.REDIS.REDIS_PASSWORD,
  socket: {
    host: envVar.REDIS.REDIS_HOST,
    port: Number(envVar.REDIS.REDIS_PORT),
    // tls: true,
  },
});

// Events
redisClient.on("connect", () => {
  logger.info("✅ Connecting to Redis...");
});

redisClient.on("ready", () => {
  logger.info("🚀 Connected to Redis and ready to use!");
});

redisClient.on("error", (err) => {
  logger.error("❌ Redis Error", { error: err });
});

// Connect function
export const connectRedis = async () => {
  try {
    if (redisClient.isOpen) {
      logger.info("Redis is already connected");
      return redisClient;
    }

    await redisClient.connect();
    logger.info("✅ Redis connection established");

    return redisClient;
  } catch (err) {
    logger.error("❌ Failed to connect to Redis", { error: err });
    throw err;
  }
};
