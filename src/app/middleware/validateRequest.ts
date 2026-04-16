import type { NextFunction, Request, Response } from "express";
import { ZodObject } from "zod";

export const zodValidateRequest =
  (schema: ZodObject) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      let data = req.body;

      // form-data / string support
      if (typeof data === "string") {
        data = JSON.parse(data);
      }

      // support nested { body: {...} }
      if (data?.body) {
        data = data.body;
      }

      const parsed = await schema.parseAsync(data);

      req.body = parsed;

      next();
    } catch (err) {
      next(err);
    }
  };