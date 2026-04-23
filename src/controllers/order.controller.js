import mongoose from 'mongoose';
import { orderService } from '../services/order.service.js';
import { listOrdersQuery } from '../validators/order.js';
import { AppError } from '../utils/errors.js';

export const orderController = {
  async create(req, res, next) {
    try {
      const body = { ...req.validated.body };
      if (body.customerUserId) {
        body.customerUserId = new mongoose.Types.ObjectId(body.customerUserId);
      }
      body.lineItems = body.lineItems.map((l) => ({
        ...l,
        productId: l.productId,
      }));
      const doc = await orderService.create(req.params.restaurantId, body);
      res.status(201).json(doc);
    } catch (e) {
      next(e);
    }
  },

  async list(req, res, next) {
    try {
      const parsed = listOrdersQuery.safeParse(req.query);
      if (!parsed.success) {
        return next(
          new AppError('VALIDATION_ERROR', 'Invalid query', 422, parsed.error.flatten()),
        );
      }
      const docs = await orderService.list(req.params.restaurantId, parsed.data);
      res.json(docs);
    } catch (e) {
      next(e);
    }
  },

  async getOne(req, res, next) {
    try {
      const doc = await orderService.getById(
        req.params.restaurantId,
        req.params.orderId,
      );
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },

  async update(req, res, next) {
    try {
      const doc = await orderService.update(
        req.params.restaurantId,
        req.params.orderId,
        req.validated.body,
      );
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },

  async updateStatus(req, res, next) {
    try {
      const doc = await orderService.updateStatus(
        req.params.restaurantId,
        req.params.orderId,
        req.validated.body,
      );
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },

  async remove(req, res, next) {
    try {
      const doc = await orderService.remove(
        req.params.restaurantId,
        req.params.orderId,
      );
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },
};
