import { z } from 'zod';

export const loginBody = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const refreshBody = z.object({
  refreshToken: z.string().min(10),
});

export const registerBody = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
  restaurantName: z.string().min(1),
  slug: z
    .string()
    .min(2)
    .regex(/^[a-z0-9-]+$/i),
});
