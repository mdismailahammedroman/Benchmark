import { z } from "zod";

export const createCompanyValidation = z.object({
  name: z.string().min(1, "Company name is required").max(100),
  email: z.email("Invalid email format"),
  phone: z.string().max(20).regex(/^[+]?[0-9\s-]+$/, "Invalid phone number").optional(),
  website: z.url("Invalid URL").optional(),
  address: z.string().max(300).optional(),
  logo: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
  reportBranding: z.object({
    companyNameOnReport: z.string().max(100).optional(),
    tagline: z.string().max(200).optional(),
  }).optional(),
});


export const updateCompanySchema = z.object({
  name: z.string().min(1).max(100).optional(),

  email: z.email().optional(),

  phone: z.string().max(20).optional(),

  website: z.url().optional(),

  address: z.string().max(300).optional(),

  logo: z.string().nullable().optional(),

  isActive: z.boolean().optional(),

  reportBranding: z
    .object({
      companyNameOnReport: z.string().optional(),
      tagline: z.string().optional(),
    })
    .optional(),
});