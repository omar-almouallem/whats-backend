import { z } from 'zod';

export const patchRestaurantBody = z
  .object({
    name: z.string().min(1).optional(),
    timezone: z.string().optional(),
    currency: z.string().length(3).optional(),
    locale: z.string().optional(),
    contact: z
      .object({
        email: z.string().email().optional(),
        phoneE164: z.string().optional(),
        address: z.string().optional(),
      })
      .optional(),
    whatsapp: z
      .object({
        phoneNumberId: z.string().optional(),
        displayPhoneE164: z.string().optional(),
        businessAccountId: z.string().optional(),
      })
      .optional(),
    settings: z
      .object({
        taxInclusive: z.boolean().optional(),
        serviceFeeBps: z.number().int().min(0).max(10000).optional(),
        minOrderAmountMinor: z.number().int().min(0).optional(),
        orderModes: z
          .array(z.enum(['delivery', 'pickup', 'dinein']))
          .optional(),
      })
      .optional(),
    status: z.enum(['active', 'suspended', 'trial', 'churned']).optional(),
  })
  .strict();
