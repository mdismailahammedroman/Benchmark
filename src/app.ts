import cookieParser from "cookie-parser";
import morgan from "morgan";
import compression from "compression";
import cors from "cors";
import helmet from "helmet";
import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { envVar } from "./app/config/envVar.ts";
import { mongoSanitizer } from "./app/middleware/mongoSanitizer.ts";
import { apiLimiter } from "./app/config/apiRateLimiter.ts";
import { notFound } from "./app/middleware/notFound.ts";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler.ts";
import { routers } from "./app/routes/index.ts";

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
    origin: envVar.Frontend_URL?.split(",") || [],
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
// ✅ 5. Security & Rate Limit
// =============================
app.use(mongoSanitizer);
app.use("/api", apiLimiter);

// =============================
// ✅ 6. Health Check Routes
// =============================
app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Server is running ✅",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.get("/health/live", (req: Request, res: Response) => {
  res.status(200).json({ success: true, message: "Alive ✅" });
});

app.get("/health/ready", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Ready ✅",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// =============================
// ✅ 7. API Routes
// =============================
app.use("/api/v1", routers);

// =============================
// ❌ 8. Not Found Handler
// =============================
app.use(notFound);

// =============================
// ❌ 9. Global Error Handler
// =============================
app.use(globalErrorHandler);

export default app;
