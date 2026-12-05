import { z } from 'zod';
import { pharmacyIdSchema } from '../medicines/validation.js';

export { pharmacyIdSchema };

const pharmacyFields = {
  name: z.string().trim().min(1).max(200),
  address: z.string().trim().min(1).max(500),
  city: z.string().trim().min(1).max(100),
  phone: z.string().trim().regex(/^\+?[0-9\s-]{7,20}$/, 'Enter a valid phone number'),
  operatingHours: z.string().trim().min(1).max(255),
};

export const registerPharmacySchema = z.object(pharmacyFields).strict();

export const updatePharmacySchema = z.object(pharmacyFields).partial().strict()
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field is required' });

export const verificationSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  rejectionReason: z.string().trim().min(1).max(1000).optional(),
}).strict().refine((data) => data.decision !== 'reject' || Boolean(data.rejectionReason), {
  message: 'A rejection reason is required',
  path: ['rejectionReason'],
});

export const adminPharmacyQuerySchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();
