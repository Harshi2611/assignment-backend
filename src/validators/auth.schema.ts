import { z } from "zod";

const passwordSchema = z.string().min(8).max(72);

export const registerSchema = z
  .object({
    org_name: z
      .string()
      .trim()
      .min(1, "Organization name is required")
      .max(255, "Organization name must be less than 255 characters"),

    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(255, "Name must be less than 255 characters"),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address")
      .max(255),

    password: passwordSchema,

    confirmPassword: z.string().min(1, "Confirm password is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
