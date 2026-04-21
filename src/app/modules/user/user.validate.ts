import { z } from "zod";

// Registration — no company required here
// Company is selected AFTER login as a separate step
export const userCreateValidation = z.object({
  fullName: z
    .string()
    .min(3, "Name must be at least 3 characters long")
    .max(100, "Name can be at most 100 characters long"),
  email: z.email("Invalid email format"),        // ✅ fixed: z.string().email()
  password: z
    .string()
    .min(6, "Password must be at least 6 characters long")
    .regex(/[A-Z]/, "Must contain at least one uppercase letter")
    .regex(/[a-z]/, "Must contain at least one lowercase letter")
    .regex(/\d/, "Must contain at least one number")
    .regex(/[!@#$%^&*(),.?":{}|<>]/, "Must contain at least one special character"),
});