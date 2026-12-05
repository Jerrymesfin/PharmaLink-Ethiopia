import { z } from 'zod';

const id = z.coerce.number().int().positive();
const price = z.string().trim().regex(/^\d{1,8}(\.\d{1,2})?$/, 'Enter a valid price with up to two decimal places')
  .refine((value) => Number(value) <= 99999999.99, 'Price is too large');

export const pharmacyParamsSchema = z.object({ pharmacyId: id });
export const listingParamsSchema = z.object({ pharmacyId: id, listingId: id });
export const medicineParamsSchema = z.object({ medicineId: id });

export const createListingSchema = z.object({
  medicineId: id,
  price,
  availabilityStatus: z.enum(['in_stock', 'low_stock', 'out_of_stock']),
  availableQuantity: z.number().int().min(0).max(100000000).default(0),
}).strict();

export const updatePriceSchema = z.object({ price }).strict();
export const updateAvailabilitySchema = z.object({
  availabilityStatus: z.enum(['in_stock', 'low_stock', 'out_of_stock']),
  availableQuantity: z.number().int().min(0).max(100000000),
}).strict();

export const publicListingQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
}).strict();
