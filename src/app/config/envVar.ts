import dotenv from "dotenv";

dotenv.config();

interface REDIS_TYPE {
  REDIS_HOST: string;
  REDIS_PORT: string;
  // REDIS_USERNAME: string;
  // REDIS_PASSWORD: string;
}

interface SENDGRID_TYPE {
  SENDGRID_API_KEY: string;
  SENDGRID_FROM_EMAIL: string;
  SENDGRID_FROM_NAME: string;
}

interface ISTRIPE {
  STRIPE_SECRET_KEY: string;
  STRIPE_PUBLISHABLE_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  REPORT_PRICE_GBP: string;
}
interface EnvVar {
  APP_NAME: string;
  APP_LOGO: string;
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

  REDIS: REDIS_TYPE;

  SENDGRID: SENDGRID_TYPE;

  STRIPE: ISTRIPE;
}

const loadEnvVariables = (): EnvVar => {
  const requiredEnvVars: string[] = [
    "APP_NAME",
    "APP_LOGO",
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

    "REDIS_HOST",
    "REDIS_PORT",
    // "REDIS_USERNAME",
    // "REDIS_PASSWORD",

    "SENDGRID_API_KEY",
    "SENDGRID_FROM_EMAIL",
    "SENDGRID_FROM_NAME",

    "STRIPE_SECRET_KEY",
    "STRIPE_PUBLISHABLE_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "REPORT_PRICE_GBP",
  ];

  requiredEnvVars.forEach((envVar) => {
    if (!process.env[envVar]) {
      throw new Error(
        `Environment variable ${envVar} is required but not defined.`,
      );
    }
  });
  return {
    APP_NAME: process.env.APP_NAME as string,
    APP_LOGO: process.env.APP_LOGO as string,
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
    REDIS: {
      REDIS_HOST: process.env.REDIS_HOST as string,
      REDIS_PORT: process.env.REDIS_PORT as string,
      // REDIS_USERNAME: process.env.REDIS_USERNAME as string,
      // REDIS_PASSWORD: process.env.REDIS_PASSWORD as string,
    },
    SENDGRID: {
      SENDGRID_API_KEY: process.env.SENDGRID_API_KEY as string,
      SENDGRID_FROM_EMAIL: process.env.SENDGRID_FROM_EMAIL as string,
      SENDGRID_FROM_NAME: process.env.SENDGRID_FROM_NAME as string,
    },
    STRIPE: {
      STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY as string,
      STRIPE_PUBLISHABLE_KEY: process.env.STRIPE_PUBLISHABLE_KEY as string,
      STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET as string,
      REPORT_PRICE_GBP: process.env.REPORT_PRICE_GBP as string,
    },
  };
};

export const envVar = loadEnvVariables();
