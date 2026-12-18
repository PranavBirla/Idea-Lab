import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as categoriesService from './categories.service.js';

export const list = asyncHandler(async (req, res) => {
  const categories = await categoriesService.listCategories();
  return sendSuccess(res, { data: { categories } });
});

export const getOne = asyncHandler(async (req, res) => {
  const category = await categoriesService.getCategoryByIdOrSlug(req.params.id);
  return sendSuccess(res, { data: { category } });
});

