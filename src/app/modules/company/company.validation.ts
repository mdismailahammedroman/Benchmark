import { z } from "zod";

export const createCompanyValidation = z.object({
  body: z.object({
    companyName: z.string().min(2),
    companyEmail: z.email(),
    companyPhone: z.string().min(6),
    companyWebsite: z.string().optional(),
    companyAddress: z.string().optional(),
    logo: z.string().optional(),
  }),
});

export const updateCompanyValidation = z.object({
  body: z.object({
    companyName: z.string().optional(),
    companyEmail: z.email().optional(),
    companyPhone: z.string().optional(),
    companyWebsite: z.string().optional(),
    companyAddress: z.string().optional(),
    logo: z.string().optional(),
  }),
});
