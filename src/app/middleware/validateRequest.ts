import { z } from "zod";
import type { NextFunction, Request, Response } from "express";
export const zodValidateRequest =
  (schema: z.ZodTypeAny) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const data =
        typeof req.body === "string"
          ? JSON.parse(req.body)
          : req.body?.body || req.body;

      const parsed = await schema.parseAsync(data);

      req.body = parsed;

      next();
    } catch (err) {
      next(err);
    }
  };
