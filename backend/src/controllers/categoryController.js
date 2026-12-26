import { getStore, saveStore, generateId } from '../data/store.js';

export const getCategories = async (req, res, next) => {
  try {
    const store = getStore();
    const categories = store.categories
      .filter((c) => req.query.includeInactive === 'true' || c.isActive !== false)
      .sort((a, b) => a.name.localeCompare(b.name));
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const store = getStore();
    const { name, description = '', icon = 'Wrench', basePrice = 30, estimatedDurationHours = 2 } = req.body;
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    if (store.categories.some((c) => c.slug === slug || c.name.toLowerCase() === name.trim().toLowerCase())) {
      return res.status(409).json({ success: false, message: 'A category with this name already exists.' });
    }

    const category = {
      _id: generateId('cat'),
      name: name.trim(),
      slug,
      description,
      icon,
      basePrice: Number(basePrice),
      estimatedDurationHours: Number(estimatedDurationHours),
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    store.categories.push(category);
    saveStore(store);

    res.status(201).json({ success: true, message: 'Category created.', category });
  } catch (err) {
    next(err);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const store = getStore();
    const category = store.categories.find((c) => c._id === req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    Object.assign(category, req.body);
    saveStore(store);
    res.json({ success: true, message: 'Category updated.', category });
  } catch (err) {
    next(err);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const store = getStore();
    const idx = store.categories.findIndex((c) => c._id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    store.categories.splice(idx, 1);
    saveStore(store);
    res.json({ success: true, message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
};
