import { Router } from 'express';
import { body } from 'express-validator';
import { createBooking, getBookings, updateBookingStatus } from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.get('/', protect, getBookings);
router.post(
  '/',
  protect,
  authorize('customer'),
  [
    body('workerId').notEmpty().withMessage('Worker selection is required'),
    body('title').trim().notEmpty().withMessage('Booking title is required'),
    body('scheduledDate').notEmpty().withMessage('Scheduled date is required'),
    body('scheduledTimeSlot').trim().notEmpty().withMessage('Scheduled time slot is required'),
    body('location.city').trim().notEmpty().withMessage('City is required'),
    body('location.address').trim().notEmpty().withMessage('Service address is required'),
  ],
  validateRequest,
  createBooking
);
router.patch(
  '/:id/status',
  protect,
  [
    body('status')
      .isIn(['pending', 'accepted', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected'])
      .withMessage('Invalid booking status'),
  ],
  validateRequest,
  updateBookingStatus
);

export default router;
