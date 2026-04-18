import { z } from "zod";

// ✅ owner and company removed — they come from the server (JWT + activeCompany)
export const projectCreateValidation = z.object({
  name: z
    .string()
    .min(1, "Project name is required")
    .max(200, "Project name too long"),

  reference: z.string().optional(),
  frequency: z.string().optional(),
  instrumentation: z.string().optional(),
  additionalInfo: z.string().optional(),

  thresholds: z
    .object({
      eastingWarning: z.number().default(0), //if you don't wants to use nagative use this nonnegative()
      northingWarning: z.number().default(0),
      levelWarning: z.number().default(0),
      eastingAlert: z.number().default(0),
      northingAlert: z.number().default(0),
      levelAlert: z.number().default(0),
    })
    .optional(),
});
export const updateProjectZodSchema = projectCreateValidation.partial();
