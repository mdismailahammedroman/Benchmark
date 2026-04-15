import { z } from "zod";

export const createCompanyValidation = z.object({
  body: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().min(6),
    address: z.string().optional(),
    logo: z.string().optional(),
  }),
});

export const updateCompanyValidation = z.object({
  body: z.object({
    name: z.string().optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    logo: z.string().optional(),
  }),
});