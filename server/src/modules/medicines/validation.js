import { z } from 'zod';

const medicineFields = {
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).nullable().optional(),
  strength: z.string().trim().max(100).optional(),
  dosageForm: z.string().trim().max(100).optional(),
};

export const createMedicineSchema = z.object(medicineFields).strict();

export const updateMedicineSchema = z.object(medicineFields).partial().strict()
  .refine((data) => Object.keys(data).length > 0, { message: 'At least one field is required' });

export const searchQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
}).strict();

export const adminSearchQuerySchema = searchQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const medicineIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const pharmacyIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});
