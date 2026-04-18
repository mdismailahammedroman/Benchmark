import mongoSanitize from "express-mongo-sanitize";
import type { NextFunction, Request, Response } from "express";

export const mongoSanitizer = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    // Sanitize body and params
    if (req.body) req.body = mongoSanitize.sanitize(req.body);
    if (req.params) req.params = mongoSanitize.sanitize(req.params);

    // Sanitize the query parameters individually
    for (const key in req.query) {
      // Replace dangerous characters in keys
      const safeKey = key.replace(/\$/g, "_").replace(/\./g, "_");
      const value = req.query[key];

      // Ensure that we are not overwriting the query object
      delete req.query[key]; // Remove the original key
      req.query[safeKey] = value; // Add the sanitized key and value
    }

    // Continue to the next middleware or route handler
    next();
  } catch (err) {
    next(err); // Pass the error to the error handler
  }
};
