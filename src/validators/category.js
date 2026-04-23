import { z } from 'zod';

export const createCategoryBody = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  parentCategoryId: z.string().regex(/^[a-f0-9]{24}$/i).nullable().optional(),
  sortOrder: z.number().int().optional(),
  status: z.enum(['active', 'hidden', 'archived']).optional(),
  imageAssetId: z.string().optional().nullable(),
});

export const patchCategoryBody = createCategoryBody.partial();
