import { z } from 'zod';

const userId = z.coerce.number().int().positive();
const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
};

export const adminAccountQuerySchema = z.object({
  ...pagination,
  role: z.enum(['customer', 'pharmacy_owner', 'pharmacy_employee', 'admin']).optional(),
  isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
  q: z.string().trim().max(255).optional(),
}).strict();

export const adminAccountParamsSchema = z.object({ userId });
export const updateAccountSchema = z.object({
  fullName: z.string().trim().min(1).max(150).nullable().optional(),
  phone: z.string().trim().regex(/^\+?[0-9\s-]{7,20}$/, 'Enter a valid phone number').nullable().optional(),
  isActive: z.boolean().optional(),
}).strict().refine((data) => Object.values(data).some((value) => value !== undefined),
  'Provide an account field to update');

export const auditQuerySchema = z.object({
  ...pagination,
  action: z.string().trim().min(1).max(100).optional(),
  entityType: z.string().trim().min(1).max(50).optional(),
  entityId: userId.optional(),
}).strict();
