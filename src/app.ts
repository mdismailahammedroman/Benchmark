import swaggerUi  from 'swagger-ui-express';
import  compression  from 'compression';
import cookieParser from "cookie-parser";
import morgan from "morgan";
import cors from "cors";
import helmet from "helmet";
import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { envVar } from "./app/config/envVar";
import passport from './app/config/passport.config';
import { mongoSanitizer } from './app/middleware/mongoSanitizer';
import { apiLimiter } from './app/config/apiRateLimiter';
import { redisClient } from './app/config/redis.config';
import { routers } from './app/routes';
import { notFound } from './app/middleware/notFound';
import { globalErrorHandler } from './app/middleware/globalErrorHandler';
import { swaggerSpec } from './app/config/swagger.config';
import { handleStripeWebhook } from './app/modules/webhooks/stripe.webhook';


const app: Application = express();

// =============================
// ✅ 1. Trust Proxy (IMPORTANT for production)
// =============================
app.set("trust proxy", 1);

// =============================
// ✅ 2. Security Middlewares
// =============================
app.use(helmet());

app.use(
  cors({
    origin: envVar.Frontend_URL,
    credentials: true,
  }),
);

// =============================
// ✅ 3. Utility Middlewares
// =============================
app.use(compression());

app.use(morgan(envVar.NODE_ENV === "production" ? "combined" : "dev"));

// =============================
// ✅ 4. Body Parsers
// =============================
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// =============================
// ✅ 5. Passport Initialization (Important for authentication)
// =============================
app.use(passport.initialize());
// =============================
// ✅ 6. Security & Rate Limit
// =============================
app.use(mongoSanitizer);
app.use("/api", apiLimiter);

// =============================
// ✅ 7. Health Check Routes
// =============================
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Server is running ✅",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.get("/health/live", (_req: Request, res: Response) => {
  res.status(200).json({ success: true, message: "Alive ✅" });
});

app.get("/health/redis", async (_req, res) => {
  try {
    await redisClient.ping();
    res.json({ success: true, message: "Redis alive ✅" });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Redis down ❌", error: err });
  }
});

// =============================
//  swaggerUi Routes
// =============================
app.post("/webhook/stripe", express.raw({ type: "application/json" }), handleStripeWebhook);

app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// =============================
// ✅ 8. API Routes
// =============================
app.use("/api/v1", routers);

// =============================
// ❌ 9. Not Found Handler
// =============================
app.use(notFound);

// =============================
// ❌ 10. Global Error Handler
// =============================
app.use(globalErrorHandler);

export default app;
