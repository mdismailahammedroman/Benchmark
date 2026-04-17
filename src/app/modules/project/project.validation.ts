import { z } from "zod";

// ✅ owner and company removed — they come from the server (JWT + activeCompany)
export const projectCreateValidation = z.object({
  name: z
    .string()
    .min(1, "Project name is required")
    .max(200, "Project name too long"),

  reference:       z.string().optional(),
  frequency:       z.string().optional(),
  instrumentation: z.string().optional(),
  additionalInfo:  z.string().optional(),

  thresholds: z
    .object({
      eastingWarning:  z.number().positive().default(0.005),
      northingWarning: z.number().positive().default(0.005),
      levelWarning:    z.number().positive().default(0.005),
      eastingAlert:    z.number().positive().default(0.01),
      northingAlert:   z.number().positive().default(0.01),
      levelAlert:      z.number().positive().default(0.01),
    })
    .optional(),
});
export const updateProjectZodSchema = projectCreateValidation.partial();