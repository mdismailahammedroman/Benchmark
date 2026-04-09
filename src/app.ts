// src/app.ts
import express, { Application, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { envVar } from "./app/config/envVar";
import { apiLimiter } from "./app/config/apiRateLimiter";
import { notFound } from "./app/middleware/notFound";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler";
import { mongoSanitizer } from "./app/middleware/mongoSanitizer";
import { routers } from "./app/routes";

// import router from "./app/routes";


const app: Application = express();

// ---------------- Middlewares - --------------------
app.use(helmet());
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("combined")); // prod logging
app.use(cors({ origin: envVar.Frontend_URL, credentials: true }));


app.use(mongoSanitizer);
// ---------------- Rate Limiter  --------------------
app.use("/api", apiLimiter);

// ---------------- Routes  --------------------------
app.use("/api/v1", routers);

// ---------------- Health Check  --------------------
app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({ status: "success", message: "Server is healthy" });
});


// ---------------- Error Handler --------------------
app.use(globalErrorHandler);

// ---------------- Not Found Handler ----------------    
app.use(notFound);

export default app;