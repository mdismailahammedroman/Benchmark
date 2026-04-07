import { rateLimit } from 'express-rate-limit';
export const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 min
  max: 100, // max requests per IP
  message: "Too many requests, please try again later.",
});