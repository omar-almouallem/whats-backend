import mongoose from 'mongoose';
import { productService } from '../services/product.service.js';
import { listProductsQuery } from '../validators/product.js';
import { AppError } from '../utils/errors.js';

export const productController = {
  async create(req, res, next) {
    try {
      const data = {
        ...req.validated.body,
        categoryId: new mongoose.Types.ObjectId(req.validated.body.categoryId),
      };
      const doc = await productService.create(req.params.restaurantId, data);
      res.status(201).json(doc);
    } catch (e) {
      next(e);
    }
  },

  async list(req, res, next) {
    try {
      const parsed = listProductsQuery.safeParse(req.query);
      if (!parsed.success) {
        return next(
          new AppError('VALIDATION_ERROR', 'Invalid query', 422, parsed.error.flatten()),
        );
      }
      const docs = await productService.list(req.params.restaurantId, parsed.data);
      res.json(docs);
    } catch (e) {
      next(e);
    }
  },

  async getOne(req, res, next) {
    try {
      const doc = await productService.getById(
        req.params.restaurantId,
        req.params.productId,
      );
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },

  async update(req, res, next) {
    try {
      const patch = { ...req.validated.body };
      if (patch.categoryId) {
        patch.categoryId = new mongoose.Types.ObjectId(patch.categoryId);
      }
      const doc = await productService.update(
        req.params.restaurantId,
        req.params.productId,
        patch,
      );
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },

  async remove(req, res, next) {
    try {
      const doc = await productService.remove(
        req.params.restaurantId,
        req.params.productId,
      );
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },
};
