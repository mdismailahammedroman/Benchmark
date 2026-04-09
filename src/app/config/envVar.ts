import dotenv from "dotenv";

dotenv.config();

interface EnvVar {
  PORT: string;
  NODE_ENV: string;
  MONGO_URI: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  JWT_REFRESH_SECRET: string;
  JWT_REFRESH_EXPIRES_IN: string;
  Frontend_URL: string;
  BCRYPT_SALT_ROUNDS: string;

  RATE_LIMIT_WINDOW: string;
  RATE_LIMIT_MAX: string;
}

const loadEnvVariables = (): EnvVar => {
  const requiredEnvVars: string[] = [
    "PORT",
    "NODE_ENV",
    "MONGO_URI",
    "JWT_SECRET",
    "JWT_EXPIRES_IN",
    "JWT_REFRESH_SECRET",
    "JWT_REFRESH_EXPIRES_IN",
    "BCRYPT_SALT_ROUNDS",
    "Frontend_URL",

    "RATE_LIMIT_WINDOW",
    "RATE_LIMIT_MAX",
  ];

  requiredEnvVars.forEach((envVar) => {
    if (!process.env[envVar]) {
      throw new Error(
        `Environment variable ${envVar} is required but not defined.`,
      );
    }
  });
  return {
    PORT: process.env.PORT as string,
    NODE_ENV: process.env.NODE_ENV as string,
    MONGO_URI: process.env.MONGO_URI as string,
    JWT_SECRET: process.env.JWT_SECRET as string,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN as string,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET as string,
    JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN as string,
    BCRYPT_SALT_ROUNDS: process.env.BCRYPT_SALT_ROUNDS as string,
    Frontend_URL: process.env.Frontend_URL as string,
    RATE_LIMIT_WINDOW: process.env.RATE_LIMIT_WINDOW as string,
    RATE_LIMIT_MAX: process.env.RATE_LIMIT_MAX as string,
  };
};

export const envVar = loadEnvVariables();
