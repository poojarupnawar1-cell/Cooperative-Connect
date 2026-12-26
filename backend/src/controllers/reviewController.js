import { getStore, saveStore, generateId, populateReview } from '../data/store.js';

export const createReview = async (req, res, next) => {
  try {
    const store = getStore();
    const { bookingId, rating, comment } = req.body;

    const booking = store.bookings.find((b) => b._id === bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    if (booking.customer !== req.user._id) {
      return res.status(403).json({
        success: false,
        message: 'Only the customer who placed this booking can submit a review.',
      });
    }

    if (booking.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Reviews can only be submitted for completed bookings.',
      });
    }

    if (store.reviews.some((r) => r.booking === booking._id)) {
      return res.status(409).json({
        success: false,
        message: 'A review has already been submitted for this booking.',
      });
    }

    const review = {
      _id: generateId('rev'),
      booking: booking._id,
      customer: req.user._id,
      worker: booking.worker,
      rating: Number(rating),
      comment,
      workerResponse: '',
      createdAt: new Date().toISOString(),
    };

    store.reviews.unshift(review);
    booking.isReviewed = true;

    const workerReviews = store.reviews.filter((r) => r.worker === booking.worker);
    const worker = store.workerProfiles.find((w) => w._id === booking.worker);
    if (worker && workerReviews.length > 0) {
      const avg = workerReviews.reduce((sum, r) => sum + r.rating, 0) / workerReviews.length;
      worker.ratingAverage = Number(avg.toFixed(2));
      worker.totalReviews = workerReviews.length;
    }

    saveStore(store);

    res.status(201).json({
      success: true,
      message: 'Thank you for your review!',
      review: populateReview(review, store),
    });
  } catch (err) {
    next(err);
  }
};

export const getWorkerReviews = async (req, res, next) => {
  try {
    const store = getStore();
    const reviews = store.reviews
      .filter((r) => r.worker === req.params.workerId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => populateReview(r, store));
    res.json({ success: true, reviews });
  } catch (err) {
    next(err);
  }
};

export const replyToReview = async (req, res, next) => {
  try {
    const store = getStore();
    const { workerResponse } = req.body;
    const worker = store.workerProfiles.find((w) => w.user === req.user._id);
    const review = store.reviews.find((r) => r._id === req.params.id);

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }
    if (!worker || review.worker !== worker._id) {
      return res.status(403).json({ success: false, message: 'Not authorized to reply to this review.' });
    }

    review.workerResponse = workerResponse;
    saveStore(store);
    res.json({ success: true, message: 'Response posted.', review: populateReview(review, store) });
  } catch (err) {
    next(err);
  }
};
