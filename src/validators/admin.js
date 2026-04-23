import { z } from 'zod';

export const createRestaurantAdminBody = z
  .object({
    name: z.string().min(1),
    slug: z
      .string()
      .min(2)
      .regex(/^[a-z0-9-]+$/i),
    ownerEmail: z.string().email(),
    ownerPassword: z.string().min(8),
    ownerName: z.string().min(1).optional(),
  })
  .strict();

export const setupSuperAdminBody = z
  .object({
    secret: z.string().min(8),
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().min(1).optional(),
  })
  .strict();
