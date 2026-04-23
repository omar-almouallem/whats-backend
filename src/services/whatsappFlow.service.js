import { Restaurant } from '../models/Restaurant.js';
import { CustomerUser } from '../models/CustomerUser.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { AppError } from '../utils/errors.js';
import { assertRestaurantOperational } from './restaurantEntitlement.service.js';
import { stateService, SESSION_STATES } from './state.service.js';
import { orderService } from './order.service.js';

function textOf(ingest) {
  if (ingest.type === 'text' && ingest.text) return String(ingest.text).trim();
  if (ingest.type === 'button' && ingest.text) return String(ingest.text).trim();
  if (ingest.type === 'interactive' && ingest.interactive?.button_reply?.title) {
    return String(ingest.interactive.button_reply.title).trim();
  }
  if (ingest.type === 'interactive' && ingest.interactive?.list_reply?.title) {
    return String(ingest.interactive.list_reply.title).trim();
  }
  return '';
}

function replyText(body) {
  return { kind: 'text', text: body };
}

async function upsertCustomer(restaurantId, waId, profileName) {
  const now = new Date();
  const doc = await CustomerUser.findOneAndUpdate(
    { restaurantId, 'whatsapp.waId': waId },
    {
      $set: {
        'whatsapp.profileName': profileName || '',
        'whatsapp.lastSeenAt': now,
      },
      $setOnInsert: {
        restaurantId,
        whatsapp: { waId, profileName: profileName || '', lastSeenAt: now },
      },
    },
    { upsert: true, new: true },
  ).lean();
  return doc;
}

async function resolveRestaurant(ingest) {
  if (ingest.restaurantId) {
    const r = await Restaurant.findOne({
      _id: ingest.restaurantId,
      deletedAt: null,
    }).lean();
    if (!r) throw new AppError('NOT_FOUND', 'Restaurant not found', 404);
    return r;
  }
  if (ingest.phoneNumberId) {
    const r = await Restaurant.findOne({
      'whatsapp.phoneNumberId': ingest.phoneNumberId,
      deletedAt: null,
    }).lean();
    if (!r) throw new AppError('NOT_FOUND', 'Restaurant not found for phoneNumberId', 404);
    return r;
  }
  throw new AppError('VALIDATION_ERROR', 'restaurantId or phoneNumberId required', 422);
}

function emptyDraft() {
  return { lineItems: [] };
}

function draftTotals(draft) {
  const lineItems = draft?.lineItems || [];
  return lineItems.reduce((s, l) => s + (l.subtotalMinor || 0), 0);
}

function formatCart(draft, currency) {
  const lines = draft?.lineItems || [];
  if (!lines.length) return 'Your cart is empty.';
  const body = lines
    .map(
      (l, i) =>
        `${i + 1}. ${l.name} x${l.quantity} — ${(l.subtotalMinor / 100).toFixed(2)} ${currency}`,
    )
    .join('\n');
  const total = (draftTotals(draft) / 100).toFixed(2);
  return `${body}\n\nTotal: ${total} ${currency}`;
}

async function buildCategoryMenu(restaurantId, currency) {
  const categories = await Category.find({
    restaurantId,
    status: 'active',
  })
    .sort({ sortOrder: 1, name: 1 })
    .limit(20)
    .lean();
  if (!categories.length) {
    return {
      replies: [replyText('Menu is being set up. Please try again later.')],
      context: { pickMap: {} },
    };
  }
  const pickMap = {};
  const lines = categories.map((c, idx) => {
    const n = idx + 1;
    pickMap[String(n)] = String(c._id);
    return `${n}. ${c.name}`;
  });
  const header = `Welcome! Pick a category (number):\n\n${lines.join('\n')}\n\nCommands: cart, checkout, reset`;
  return {
    replies: [replyText(header)],
    context: { pickMap, listType: 'categories' },
  };
}

async function buildProductList(restaurantId, categoryId, currency) {
  const products = await Product.find({
    restaurantId,
    categoryId,
    status: { $in: ['active', 'soldout'] },
  })
    .sort({ sortOrder: 1, name: 1 })
    .limit(30)
    .lean();
  if (!products.length) {
    return {
      replies: [replyText('No items in this category. Type MENU to go back.')],
      context: { pickMap: {}, listType: 'products', categoryId },
    };
  }
  const pickMap = {};
  const lines = products.map((p, idx) => {
    const n = idx + 1;
    pickMap[String(n)] = String(p._id);
    const price = (p.priceMinor / 100).toFixed(2);
    const flag = p.status === 'soldout' ? ' (sold out)' : '';
    return `${n}. ${p.name} — ${price} ${currency}${flag}`;
  });
  return {
    replies: [
      replyText(`Pick an item (number):\n\n${lines.join('\n')}\n\nOr type BACK.`),
    ],
    context: { pickMap, listType: 'products', categoryId },
  };
}

async function loadProduct(restaurantId, productId) {
  return Product.findOne({
    _id: productId,
    restaurantId,
  }).lean();
}

export const whatsappFlowService = {
  async processIngest(ingest) {
    const restaurant = await resolveRestaurant(ingest);
    assertRestaurantOperational(restaurant);
    const restaurantId = String(restaurant._id);
    const currency = restaurant.currency || 'USD';

    const customer = await upsertCustomer(
      restaurantId,
      ingest.waId,
      ingest.profileName || '',
    );
    const userId = String(customer._id);

    const sessionDoc = await stateService.ensureSessionDoc(
      restaurantId,
      ingest.waId,
      customer._id,
    );
    let session = sessionDoc.toObject();

    const msgId = ingest.messageId;
    if (
      session.correlation?.lastProcessedInboundMessageId === msgId &&
      session.context?.lastReplies
    ) {
      return {
        duplicate: true,
        replies: session.context.lastReplies,
        session,
        order: null,
      };
    }

    const existingOrder = await Order.findOne({
      restaurantId,
      idempotencyKey: msgId,
    }).lean();

    if (existingOrder && session.state === SESSION_STATES.CONFIRM) {
      return {
        duplicate: true,
        replies: [
          replyText(
            `Order ${existingOrder.orderNumber} already recorded. Thank you!`,
          ),
        ],
        session: { ...session, state: SESSION_STATES.CLOSED },
        order: existingOrder,
      };
    }

    const raw = textOf(ingest);
    const norm = raw.toLowerCase();

    let replies = [];
    let nextState = session.state;
    let nextContext = { ...(session.context || {}) };
    let draft = session.draftOrder || emptyDraft();
    draft.lineItems = draft.lineItems || [];

    const reset = async () => {
      const m = await buildCategoryMenu(restaurantId, currency);
      replies = m.replies;
      nextContext = { ...nextContext, ...m.context };
      nextState = SESSION_STATES.MENU_ROOT;
      draft = emptyDraft();
    };

    if (['menu', 'hi', 'hello', 'hey', 'start', '0'].includes(norm)) {
      await reset();
    } else if (norm === 'reset' || norm === 'clear') {
      await reset();
      replies.unshift(replyText('Cart cleared.'));
    } else if (norm === 'back') {
      if (session.state === SESSION_STATES.CATEGORY_BROWSE) {
        const m = await buildCategoryMenu(restaurantId, currency);
        replies = m.replies;
        nextContext = { ...nextContext, ...m.context };
        nextState = SESSION_STATES.MENU_ROOT;
      } else if (session.state === SESSION_STATES.PRODUCT_DETAIL) {
        const cid = session.context?.categoryId;
        if (cid) {
          const pl = await buildProductList(restaurantId, cid, currency);
          replies = pl.replies;
          nextContext = { ...nextContext, ...pl.context };
          nextState = SESSION_STATES.CATEGORY_BROWSE;
        } else {
          await reset();
        }
      } else {
        await reset();
      }
    } else if (norm === 'cart') {
      replies = [replyText(formatCart(draft, currency))];
      nextState = SESSION_STATES.CART_REVIEW;
    } else if (norm === 'checkout') {
      if (!draft.lineItems.length) {
        replies = [replyText('Your cart is empty. Type MENU to browse.')];
        nextState = SESSION_STATES.MENU_ROOT;
      } else {
        replies = [
          replyText(
            `${formatCart(draft, currency)}\n\nReply 1 for pickup, 2 for delivery.`,
          ),
        ];
        nextState = SESSION_STATES.FULFILLMENT_PICK;
      }
    } else if (session.state === SESSION_STATES.FULFILLMENT_PICK) {
      if (norm === '1' || norm.includes('pickup')) {
        nextContext.fulfillment = { type: 'pickup', address: null, scheduledFor: null };
        replies = [
          replyText(
            `${formatCart(draft, currency)}\n\nType CONFIRM to place your order.`,
          ),
        ];
        nextState = SESSION_STATES.CONFIRM;
      } else if (norm === '2' || norm.includes('delivery')) {
        nextContext.fulfillment = { type: 'delivery', address: null, scheduledFor: null };
        replies = [replyText('Please send your delivery address as a single message.')];
        nextState = SESSION_STATES.ADDRESS_CAPTURE;
      } else {
        replies = [replyText('Reply 1 for pickup or 2 for delivery.')];
      }
    } else if (session.state === SESSION_STATES.ADDRESS_CAPTURE) {
      if (!raw) {
        replies = [replyText('Address required. Type BACK to cancel delivery setup.')];
      } else {
        nextContext.fulfillment = {
          type: 'delivery',
          address: raw,
          scheduledFor: null,
        };
        replies = [
          replyText(
            `${formatCart(draft, currency)}\n\nAddress: ${raw}\n\nType CONFIRM to place your order.`,
          ),
        ];
        nextState = SESSION_STATES.CONFIRM;
      }
    } else if (session.state === SESSION_STATES.CONFIRM) {
      if (norm === 'confirm' || norm === 'yes') {
        const fulfillment = nextContext.fulfillment || {
          type: 'pickup',
          address: null,
          scheduledFor: null,
        };
        const lineItems = draft.lineItems.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
          options: l.options || [],
        }));
        const order = await orderService.create(restaurantId, {
          customerUserId: userId,
          channel: 'whatsapp',
          fulfillment,
          lineItems,
          notes: '',
          idempotencyKey: msgId,
          status: 'confirmed',
        });
        replies = [
          replyText(
            `Thanks! Your order ${order.orderNumber} is confirmed. Total ${(order.totals.totalMinor / 100).toFixed(2)} ${order.totals.currency}.`,
          ),
        ];
        nextState = SESSION_STATES.CLOSED;
        draft = emptyDraft();
        await stateService.upsertSession(restaurantId, ingest.waId, {
          state: nextState,
          context: {
            ...nextContext,
            lastReplies: replies,
          },
          draftOrder: draft,
          correlation: {
            lastProcessedInboundMessageId: msgId,
            lastN8nExecutionId: ingest.n8nExecutionId,
          },
          version: session.version,
        });
        const updated = await stateService.getSession(restaurantId, ingest.waId);
        return { duplicate: false, replies, session: updated, order };
      }
      replies = [replyText('Type CONFIRM when you are ready, or MENU to start over.')];
    } else if (session.state === SESSION_STATES.PRODUCT_DETAIL) {
      const productId = session.context?.productId;
      const p = productId ? await loadProduct(restaurantId, productId) : null;
      if (!p) {
        await reset();
      } else if (norm === 'add') {
        if (p.status === 'soldout') {
          replies = [replyText('That item is sold out.')];
        } else {
          const unit = p.priceMinor;
          const line = {
            lineId: `${String(p._id)}-${Date.now()}`,
            productId: String(p._id),
            name: p.name,
            quantity: 1,
            priceMinor: unit,
            options: [],
            subtotalMinor: unit,
          };
          draft.lineItems.push(line);
          replies = [
            replyText(`Added ${p.name} to cart.\n\n${formatCart(draft, currency)}`),
          ];
          nextState = SESSION_STATES.CART_REVIEW;
        }
      } else {
        replies = [
          replyText(
            `${p.name} — ${(p.priceMinor / 100).toFixed(2)} ${currency}\n\nReply ADD to add to cart or BACK.`,
          ),
        ];
      }
    } else if (
      session.state === SESSION_STATES.MENU_ROOT ||
      session.state === SESSION_STATES.GREETING
    ) {
      const pickMap = session.context?.pickMap || {};
      if (/^\d+$/.test(norm) && pickMap[norm]) {
        const categoryId = pickMap[norm];
        const pl = await buildProductList(restaurantId, categoryId, currency);
        replies = pl.replies;
        nextContext = { ...nextContext, ...pl.context };
        nextState = SESSION_STATES.CATEGORY_BROWSE;
      } else {
        const m = await buildCategoryMenu(restaurantId, currency);
        replies = m.replies;
        nextContext = { ...nextContext, ...m.context };
        nextState = SESSION_STATES.MENU_ROOT;
      }
    } else if (session.state === SESSION_STATES.CATEGORY_BROWSE) {
      const pickMap = session.context?.pickMap || {};
      if (/^\d+$/.test(norm) && pickMap[norm]) {
        const productId = pickMap[norm];
        const p = await loadProduct(restaurantId, productId);
        if (!p || p.status === 'archived' || p.status === 'hidden') {
          replies = [replyText('Item unavailable. Pick another number.')];
        } else {
          nextContext = {
            ...nextContext,
            productId: String(p._id),
            categoryId: String(p.categoryId),
          };
          replies = [
            replyText(
              `${p.name} — ${(p.priceMinor / 100).toFixed(2)} ${currency}\n\nReply ADD to add to cart or BACK.`,
            ),
          ];
          nextState = SESSION_STATES.PRODUCT_DETAIL;
        }
      } else {
        replies = [replyText('Pick a number from the list, MENU, or BACK.')];
      }
    } else if (session.state === SESSION_STATES.CART_REVIEW) {
      if (/^\d+$/.test(norm)) {
        replies = [replyText('Type CHECKOUT to continue or MENU to add more items.')];
      } else {
        replies = [
          replyText(`${formatCart(draft, currency)}\n\nCHECKOUT or MENU?`),
        ];
      }
    } else if (session.state === SESSION_STATES.CLOSED) {
      await reset();
    } else {
      await reset();
    }

    nextContext.lastReplies = replies;
    const saved = await stateService.upsertSession(restaurantId, ingest.waId, {
      state: nextState,
      context: nextContext,
      draftOrder: draft,
      correlation: {
        lastProcessedInboundMessageId: msgId,
        lastN8nExecutionId: ingest.n8nExecutionId,
      },
      version: session.version,
    });

    return { duplicate: false, replies, session: saved, order: null };
  },
};
