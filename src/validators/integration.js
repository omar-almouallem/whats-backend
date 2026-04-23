import { z } from 'zod';

export const whatsappIngestBody = z
  .object({
    restaurantId: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
    phoneNumberId: z.string().optional(),
    waId: z.string().min(3),
    profileName: z.string().optional(),
    messageId: z.string().min(1),
    type: z.enum(['text', 'interactive', 'button', 'unknown']),
    text: z.string().optional(),
    interactive: z.record(z.unknown()).optional(),
    n8nExecutionId: z.string().optional(),
  })
  .refine((d) => Boolean(d.restaurantId || d.phoneNumberId), {
    message: 'restaurantId or phoneNumberId is required',
    path: ['restaurantId'],
  });

export const whatsappOutgoingBody = z.object({
  restaurantId: z.string().regex(/^[a-f0-9]{24}$/i),
  waId: z.string().min(3),
  messages: z
    .array(
      z.object({
        kind: z.enum(['text', 'interactive']),
        text: z.string().optional(),
        payload: z.record(z.unknown()).optional(),
      }),
    )
    .min(1),
  correlationId: z.string().optional(),
});
