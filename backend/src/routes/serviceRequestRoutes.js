import { Router } from 'express';
import { body } from 'express-validator';
import {
  createServiceRequestAndMatch,
  getMatchesForServiceRequest,
  getMyServiceRequests,
} from '../controllers/serviceRequestController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.get('/me', protect, authorize('customer'), getMyServiceRequests);
router.post(
  '/',
  protect,
  authorize('customer'),
  [
    body('title').trim().notEmpty().withMessage('Service title is required'),
    body('description').trim().notEmpty().withMessage('Service description is required'),
    body('location.city').trim().notEmpty().withMessage('City is required'),
    body('preferredDate').notEmpty().withMessage('Preferred date is required'),
    body('preferredTimeSlot').trim().notEmpty().withMessage('Preferred time slot is required'),
  ],
  validateRequest,
  createServiceRequestAndMatch
);
router.get('/:id/matches', protect, getMatchesForServiceRequest);

export default router;
