import { z } from 'zod';

const choice = z.object({
  choiceId: z.string().min(1),
  name: z.string().min(1),
  priceDeltaMinor: z.number().int().default(0),
});

const optionGroup = z.object({
  optionGroupId: z.string().min(1),
  name: z.string().min(1),
  minSelect: z.number().int().min(0).default(0),
  maxSelect: z.number().int().min(0).default(1),
  choices: z.array(choice).default([]),
});

const media = z.object({
  url: z.string().url(),
  sortOrder: z.number().int().optional(),
});

export const createProductBody = z.object({
  categoryId: z.string().regex(/^[a-f0-9]{24}$/i),
  sku: z.string().optional().nullable(),
  name: z.string().min(1),
  description: z.string().optional(),
  priceMinor: z.number().int().min(0),
  sortOrder: z.number().int().optional(),
  currency: z.string().length(3).optional().nullable(),
  status: z.enum(['active', 'hidden', 'soldout', 'archived']).optional(),
  tags: z.array(z.string()).optional(),
  media: z.array(media).optional(),
  options: z.array(optionGroup).optional(),
  availability: z.record(z.unknown()).optional().nullable(),
});

export const patchProductBody = createProductBody.partial();

export const listProductsQuery = z.object({
  categoryId: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
  status: z.enum(['active', 'hidden', 'soldout', 'archived']).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});
