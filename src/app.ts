import {
  Request,
  Response,
} from "./../node_modules/@types/express-serve-static-core/index.d";
import cors from "cors";
import express, { type Application } from "express";
import compression from "compression";
import helmet from "helmet";
import morgan from "morgan";
import { envVar } from "./app/config/envVar";
import cookieParser from "cookie-parser";
import { StatusCodes } from "http-status-codes";

const app: Application = express();

app.use(helmet());

app.use(compression());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Use morgan for file logging (production)

app.use(morgan("combined"));
//  Trust Proxy

app.set("trust proxy", true);
app.use(cors({ origin: envVar.Frontend_URL, credentials: true }));

app.use(cookieParser());
// reatelimiter
app.use("/health", (req: Request, res: Response) => {
  res.status(StatusCodes.OK).json({
    message: "server is healthy",
    status: "success",
  });
});

export default app;
