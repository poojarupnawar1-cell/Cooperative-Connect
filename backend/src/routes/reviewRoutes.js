import { Router } from 'express';
import { body } from 'express-validator';
import { createReview, getWorkerReviews, replyToReview } from '../controllers/reviewController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.get('/worker/:workerId', getWorkerReviews);
router.post(
  '/',
  protect,
  authorize('customer'),
  [
    body('bookingId').notEmpty().withMessage('Booking ID is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment').trim().notEmpty().withMessage('Review comment is required'),
  ],
  validateRequest,
  createReview
);
router.patch('/:id/reply', protect, authorize('worker'), replyToReview);

export default router;
