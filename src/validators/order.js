import { z } from 'zod';

const lineChoice = z.object({
  choiceId: z.string().optional(),
  name: z.string(),
  groupName: z.string().optional(),
  priceDeltaMinor: z.number().int().optional().default(0),
});

const lineItem = z.object({
  productId: z.string().regex(/^[a-f0-9]{24}$/i),
  quantity: z.number().int().min(1),
  options: z.array(lineChoice).optional().default([]),
});

export const createOrderBody = z.object({
  customerUserId: z.string().regex(/^[a-f0-9]{24}$/i).nullable().optional(),
  channel: z.enum(['whatsapp', 'web', 'pos']).optional(),
  branchId: z.string().optional().nullable(),
  status: z
    .enum([
      'draft',
      'pending_confirmation',
      'pending_payment',
      'confirmed',
      'preparing',
      'ready',
      'out_for_delivery',
      'completed',
      'cancelled',
      'rejected',
    ])
    .optional(),
  fulfillment: z.object({
    type: z.enum(['delivery', 'pickup', 'dinein']),
    address: z.string().optional().nullable(),
    scheduledFor: z.coerce.date().optional().nullable(),
  }),
  lineItems: z.array(lineItem).min(1),
  notes: z.string().optional(),
  idempotencyKey: z.string().optional().nullable(),
});

export const patchOrderBody = z
  .object({
    notes: z.string().optional(),
    internalNotes: z.string().optional(),
    fulfillment: z
      .object({
        type: z.enum(['delivery', 'pickup', 'dinein']).optional(),
        address: z.string().optional().nullable(),
        scheduledFor: z.coerce.date().optional().nullable(),
      })
      .optional(),
  })
  .strict();

export const patchOrderStatusBody = z.object({
  status: z.enum([
    'draft',
    'pending_confirmation',
    'pending_payment',
    'confirmed',
    'preparing',
    'ready',
    'out_for_delivery',
    'completed',
    'cancelled',
    'rejected',
  ]),
  reason: z.string().optional().nullable(),
  actor: z.string().optional().default('staff'),
});

export const listOrdersQuery = z.object({
  status: z
    .enum([
      'draft',
      'pending_confirmation',
      'pending_payment',
      'confirmed',
      'preparing',
      'ready',
      'out_for_delivery',
      'completed',
      'cancelled',
      'rejected',
    ])
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
