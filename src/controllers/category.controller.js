import mongoose from 'mongoose';
import { categoryService } from '../services/category.service.js';

export const categoryController = {
  async create(req, res, next) {
    try {
      const data = { ...req.validated.body };
      if (data.parentCategoryId) {
        data.parentCategoryId = new mongoose.Types.ObjectId(data.parentCategoryId);
      }
      const doc = await categoryService.create(req.params.restaurantId, data);
      res.status(201).json(doc);
    } catch (e) {
      next(e);
    }
  },

  async list(req, res, next) {
    try {
      const all = req.query.all === 'true';
      const status = all ? undefined : req.query.status || 'active';
      const docs = await categoryService.list(req.params.restaurantId, { status });
      res.json(docs);
    } catch (e) {
      next(e);
    }
  },

  async getOne(req, res, next) {
    try {
      const doc = await categoryService.getById(
        req.params.restaurantId,
        req.params.categoryId,
      );
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },

  async update(req, res, next) {
    try {
      const patch = { ...req.validated.body };
      if (patch.parentCategoryId) {
        patch.parentCategoryId = new mongoose.Types.ObjectId(patch.parentCategoryId);
      }
      const doc = await categoryService.update(
        req.params.restaurantId,
        req.params.categoryId,
        patch,
      );
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },

  async remove(req, res, next) {
    try {
      const doc = await categoryService.remove(
        req.params.restaurantId,
        req.params.categoryId,
      );
      res.json(doc);
    } catch (e) {
      next(e);
    }
  },
};
