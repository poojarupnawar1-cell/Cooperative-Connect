import { getStore, saveStore, generateId, populateWorker } from '../data/store.js';
import { findBestWorkersForRequest } from '../services/aiMatchingService.js';

export const createServiceRequestAndMatch = async (req, res, next) => {
  try {
    const store = getStore();
    const {
      categoryId,
      categoryName,
      title,
      description,
      requiredSkills = [],
      location,
      preferredDate,
      preferredTimeSlot,
      budget,
      urgency = 'normal',
    } = req.body;

    let category = null;
    if (categoryId) {
      category = store.categories.find((c) => c._id === categoryId);
    } else if (categoryName) {
      category = store.categories.find((c) => c.name.toLowerCase() === categoryName.trim().toLowerCase());
    }

    if (!category) {
      return res.status(400).json({ success: false, message: 'Valid service category is required.' });
    }

    const request = {
      _id: generateId('req'),
      customer: req.user._id,
      category: category._id,
      categoryName: category.name,
      title,
      description,
      requiredSkills: requiredSkills.length > 0 ? requiredSkills : [category.name],
      location,
      preferredDate,
      preferredTimeSlot,
      budget: budget || category.basePrice,
      urgency,
      status: 'open',
      matchedWorkers: [],
      createdAt: new Date().toISOString(),
    };

    const matches = await findBestWorkersForRequest(request, { limit: 6, onlyVerified: true });

    if (matches.length > 0) {
      request.matchedWorkers = matches.map((m) => ({
        worker: m.worker._id,
        score: m.score,
        breakdown: m.breakdown,
        explanation: m.explanation,
      }));
      request.status = 'matched';
    }

    store.serviceRequests.unshift(request);
    saveStore(store);

    res.status(201).json({
      success: true,
      message:
        matches.length > 0
          ? `Found ${matches.length} compatible verified workers using AI matching.`
          : 'Service request saved. No verified workers matched right now; cooperative societies can review your request.',
      serviceRequest: request,
      matches,
    });
  } catch (err) {
    next(err);
  }
};

export const getMatchesForServiceRequest = async (req, res, next) => {
  try {
    const store = getStore();
    const request = store.serviceRequests.find((r) => r._id === req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Service request not found.' });
    }

    if (request.customer !== req.user._id && !['admin', 'society'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this request.' });
    }

    const matches = await findBestWorkersForRequest(request, { limit: 8, onlyVerified: true });

    request.matchedWorkers = matches.map((m) => ({
      worker: m.worker._id,
      score: m.score,
      breakdown: m.breakdown,
      explanation: m.explanation,
    }));
    if (matches.length > 0 && request.status === 'open') {
      request.status = 'matched';
    }
    saveStore(store);

    res.json({ success: true, serviceRequest: request, matches });
  } catch (err) {
    next(err);
  }
};

export const getMyServiceRequests = async (req, res, next) => {
  try {
    const store = getStore();
    const requests = store.serviceRequests
      .filter((r) => r.customer === req.user._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => ({
        ...r,
        category: store.categories.find((c) => c._id === r.category) || r.category,
        matchedWorkers: (r.matchedWorkers || []).map((m) => ({
          ...m,
          worker: populateWorker(store.workerProfiles.find((w) => w._id === m.worker), store),
        })),
      }));

    res.json({ success: true, serviceRequests: requests });
  } catch (err) {
    next(err);
  }
};
