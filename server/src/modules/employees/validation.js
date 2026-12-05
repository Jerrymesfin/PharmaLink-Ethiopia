import { z } from 'zod';
import { pharmacyParamsSchema } from '../listings/validation.js';

export { pharmacyParamsSchema };
export const employeeParamsSchema = z.object({
  pharmacyId: z.coerce.number().int().positive(),
  employeeId: z.coerce.number().int().positive(),
});

export const createEmployeeSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(10).max(128),
  fullName: z.string().trim().min(1).max(150),
  phone: z.string().trim().regex(/^\+?[0-9\s-]{7,20}$/, 'Enter a valid phone number').nullable().optional(),
  permissions: z.object({
    view_listings: z.boolean().default(false),
    manage_listings: z.boolean().default(false),
  }).strict().default({}),
}).strict();
