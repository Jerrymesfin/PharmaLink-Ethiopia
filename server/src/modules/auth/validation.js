import { z } from 'zod';

const email = z.string().trim().toLowerCase().email().max(255);
const password = z.string().min(10, 'Password must be at least 10 characters').max(128);
const fullName = z.string().trim().min(1).max(150).nullable().optional();
const phone = z.string().trim().regex(/^\+?[0-9\s-]{7,20}$/, 'Enter a valid phone number').nullable().optional();

export const registerSchema = z.object({
  email,
  password,
  fullName,
  phone,
}).strict();

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(128),
}).strict();

export const updateProfileSchema = z.object({
  fullName,
  phone,
}).strict().refine((data) => Object.keys(data).length > 0, {
  message: 'At least one profile field is required',
});

export const updateCredentialsSchema = z.object({
  email: email.optional(),
  currentPassword: z.string().min(1).max(128),
  newPassword: password,
}).strict();
