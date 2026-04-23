import { z } from 'zod';

export const putStateBody = z.object({
  state: z.string().min(1),
  context: z.record(z.unknown()).optional(),
  draftOrder: z.record(z.unknown()).nullable().optional(),
  version: z.number().int().optional(),
});
