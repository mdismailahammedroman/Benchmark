import { z } from "zod";

// ✅ owner and company removed — they come from the server (JWT + activeCompany)
export const projectCreateValidation = z.object({
  name: z
    .string()
    .min(1, "Project name is required")
    .max(200, "Project name too long"),
  address: z.string().optional(),

  reference: z.string().optional(),
  frequency: z.string().optional(),
  instrumentation: z.string().optional(),
  additionalInfo: z.string().optional(),

  thresholds: z
    .object({
      eastingWarning: z.number(), //if you don't wants to use negative use this nonnegative()
      northingWarning: z.number(),
      levelWarning: z.number(),
      eastingAlert: z.number(),
      northingAlert: z.number(),
      levelAlert: z.number(),
    })
    .optional(),
});
export const updateProjectZodSchema = projectCreateValidation.partial();
