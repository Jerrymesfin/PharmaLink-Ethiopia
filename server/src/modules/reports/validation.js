import { z } from 'zod';

export const reportIdSchema = z.object({ id: z.coerce.number().int().positive() });
const targetId = z.coerce.number().int().positive();

export const createReportSchema = z.object({
  description: z.string().trim().min(10).max(5000),
  targetType: z.enum(['medicine', 'pharmacy', 'listing', 'other']),
  targetId: targetId.nullable().optional(),
}).strict().superRefine((data, context) => {
  if (data.targetType === 'other' && data.targetId != null) {
    context.addIssue({ code: 'custom', path: ['targetId'], message: 'General reports must not have a targetId' });
  }
  if (data.targetType !== 'other' && data.targetId == null) {
    context.addIssue({ code: 'custom', path: ['targetId'], message: 'A targetId is required for this report type' });
  }
});

export const updateReportSchema = z.object({
  status: z.enum(['under_review', 'resolved', 'dismissed']).optional(),
  actionTaken: z.string().trim().min(1).max(5000).nullable().optional(),
}).strict().refine((data) => data.status !== undefined || data.actionTaken !== undefined,
  'Provide a status or action to update');

export const adminReportQuerySchema = z.object({
  status: z.enum(['open', 'under_review', 'resolved', 'dismissed']).optional(),
  targetType: z.enum(['medicine', 'pharmacy', 'listing', 'other']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
}).strict();
