import mongoose from 'mongoose';
import { randomBytes } from 'crypto';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Restaurant } from '../models/Restaurant.js';
import { CustomerUser } from '../models/CustomerUser.js';
import { AppError } from '../utils/errors.js';

function notFound() {
  return new AppError('NOT_FOUND', 'Order not found', 404);
}

const TRANSITIONS = {
  draft: ['pending_confirmation', 'cancelled'],
  pending_confirmation: ['pending_payment', 'confirmed', 'cancelled', 'rejected'],
  pending_payment: ['confirmed', 'cancelled', 'rejected'],
  confirmed: ['preparing', 'cancelled', 'rejected'],
  preparing: ['ready', 'cancelled'],
  ready: ['out_for_delivery', 'completed', 'cancelled'],
  out_for_delivery: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
  rejected: [],
};

function canTransition(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}

function genOrderNumber() {
  const t = Date.now().toString(36).toUpperCase();
  const r = randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${t}-${r}`;
}

async function buildLineItems(restaurantId, lineInputs) {
  const productIds = lineInputs.map((l) => l.productId);
  const products = await Product.find({
    _id: { $in: productIds },
    restaurantId,
    status: { $in: ['active', 'soldout'] },
  }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lines = [];
  for (const input of lineInputs) {
    const p = byId.get(input.productId);
    if (!p) {
      throw new AppError('VALIDATION_ERROR', `Unknown product ${input.productId}`, 422);
    }
    let optionsExtra = 0;
    const resolvedOptions = [];
    for (const sel of input.options || []) {
      let matched = false;
      for (const g of p.options || []) {
        const c = (g.choices || []).find(
          (ch) =>
            (sel.choiceId && ch.choiceId === sel.choiceId) || ch.name === sel.name,
        );
        if (c) {
          optionsExtra += c.priceDeltaMinor || 0;
          resolvedOptions.push({
            choiceId: c.choiceId,
            name: c.name,
            groupName: g.name,
            priceDeltaMinor: c.priceDeltaMinor || 0,
          });
          matched = true;
          break;
        }
      }
      if (!matched && (sel.name || sel.choiceId)) {
        resolvedOptions.push({
          choiceId: sel.choiceId,
          name: sel.name || sel.choiceId,
          groupName: sel.groupName,
          priceDeltaMinor: sel.priceDeltaMinor || 0,
        });
        optionsExtra += sel.priceDeltaMinor || 0;
      }
    }
    const unit = p.priceMinor + optionsExtra;
    const subtotal = unit * input.quantity;
    lines.push({
      lineId: randomBytes(8).toString('hex'),
      productId: p._id,
      name: p.name,
      priceMinor: unit,
      quantity: input.quantity,
      options: resolvedOptions,
      subtotalMinor: subtotal,
    });
  }
  return lines;
}

export const orderService = {
  async create(restaurantId, body) {
    const restaurant = await Restaurant.findById(restaurantId).lean();
    if (!restaurant || restaurant.deletedAt) {
      throw new AppError('NOT_FOUND', 'Restaurant not found', 404);
    }
    if (body.customerUserId) {
      const cu = await CustomerUser.findOne({
        _id: body.customerUserId,
        restaurantId,
      }).lean();
      if (!cu) {
        throw new AppError('VALIDATION_ERROR', 'Invalid customer', 422);
      }
    }
    if (body.idempotencyKey) {
      const existing = await Order.findOne({
        restaurantId,
        idempotencyKey: body.idempotencyKey,
      }).lean();
      if (existing) return existing;
    }

    const lineItems = await buildLineItems(restaurantId, body.lineItems);
    const subtotalMinor = lineItems.reduce((s, l) => s + l.subtotalMinor, 0);
    const currency = restaurant.currency || 'USD';
    const totals = {
      subtotalMinor,
      taxMinor: 0,
      feeMinor: 0,
      discountMinor: 0,
      totalMinor: subtotalMinor,
      currency,
    };

    const initialStatus = body.status || 'confirmed';
    const actorLabel = body.channel === 'whatsapp' ? 'whatsapp' : 'staff';

    let orderNumber = genOrderNumber();
    for (let i = 0; i < 5; i += 1) {
      try {
        const doc = await Order.create({
          restaurantId,
          branchId: body.branchId ?? null,
          orderNumber,
          customerUserId: body.customerUserId ?? null,
          channel: body.channel || 'web',
          status: initialStatus,
          fulfillment: body.fulfillment,
          totals,
          lineItems,
          notes: body.notes || '',
          idempotencyKey: body.idempotencyKey ?? null,
          statusHistory: [{ status: initialStatus, actor: actorLabel }],
          placedAt: ['confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed'].includes(
            initialStatus,
          )
            ? new Date()
            : null,
        });
        if (body.customerUserId) {
          await CustomerUser.updateOne(
            { _id: body.customerUserId },
            {
              $inc: { 'stats.orderCount': 1, 'stats.lifetimeSpendMinor': totals.totalMinor },
              $set: { 'stats.lastOrderAt': new Date() },
            },
          );
        }
        return doc.toObject();
      } catch (e) {
        if (e?.code === 11000) {
          orderNumber = genOrderNumber();
        } else {
          throw e;
        }
      }
    }
    throw new AppError('INTERNAL_ERROR', 'Could not allocate order number', 500);
  },

  async list(restaurantId, { status, limit = 20 } = {}) {
    const q = { restaurantId };
    if (status) q.status = status;
    return Order.find(q).sort({ createdAt: -1 }).limit(limit).lean();
  },

  async getById(restaurantId, orderId) {
    if (!mongoose.isValidObjectId(orderId)) throw notFound();
    const doc = await Order.findOne({ _id: orderId, restaurantId }).lean();
    if (!doc) throw notFound();
    return doc;
  },

  async update(restaurantId, orderId, patch) {
    if (!mongoose.isValidObjectId(orderId)) throw notFound();
    const doc = await Order.findOneAndUpdate(
      { _id: orderId, restaurantId },
      { $set: patch },
      { new: true, runValidators: true },
    ).lean();
    if (!doc) throw notFound();
    return doc;
  },

  async updateStatus(restaurantId, orderId, { status, reason, actor }) {
    if (!mongoose.isValidObjectId(orderId)) throw notFound();
    const order = await Order.findOne({ _id: orderId, restaurantId });
    if (!order) throw notFound();
    if (!canTransition(order.status, status)) {
      throw new AppError(
        'INVALID_TRANSITION',
        `Cannot move from ${order.status} to ${status}`,
        409,
      );
    }
    order.status = status;
    order.statusHistory.push({
      status,
      actor: actor || 'staff',
      reason: reason ?? null,
    });
    if (status === 'completed') order.completedAt = new Date();
    if (status === 'cancelled' || status === 'rejected') {
      order.cancelledAt = new Date();
    }
    await order.save();
    return order.toObject();
  },

  async cancel(restaurantId, orderId, actor = 'staff', reason = null) {
    return this.updateStatus(restaurantId, orderId, {
      status: 'cancelled',
      reason,
      actor,
    });
  },

  async remove(restaurantId, orderId) {
    if (!mongoose.isValidObjectId(orderId)) throw notFound();
    const existing = await Order.findOne({ _id: orderId, restaurantId }).lean();
    if (!existing) throw notFound();
    const deletable = ['draft', 'cancelled', 'rejected'].includes(existing.status);
    if (!deletable) {
      throw new AppError(
        'CONFLICT',
        'Only draft, cancelled, or rejected orders can be deleted',
        409,
      );
    }
    await Order.deleteOne({ _id: orderId, restaurantId });
    return existing;
  },
};
