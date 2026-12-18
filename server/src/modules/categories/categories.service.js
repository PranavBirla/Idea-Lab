import { Category } from '../../models/Category.js';
import { notFoundError } from '../../utils/AppError.js';

export async function listCategories({ includeInactive = false } = {}) {
  const filter = includeInactive ? {} : { active: true };
  return Category.find(filter).sort({ sortOrder: 1, name: 1 });
}

export async function getCategoryByIdOrSlug(idOrSlug) {
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrSlug);
  const category = isObjectId
    ? await Category.findById(idOrSlug)
    : await Category.findOne({ slug: idOrSlug.toLowerCase() });

  if (!category) {
    throw notFoundError('Category not found');
  }
  return category;
}

