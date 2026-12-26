import { Router } from 'express';
import { body } from 'express-validator';
import { createComplaint, getComplaints, updateComplaintStatus } from '../controllers/complaintController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.get('/', protect, getComplaints);
router.post(
  '/',
  protect,
  [
    body('subject').trim().notEmpty().withMessage('Complaint subject is required'),
    body('description').trim().notEmpty().withMessage('Complaint description is required'),
  ],
  validateRequest,
  createComplaint
);
router.patch(
  '/:id/status',
  protect,
  authorize('admin'),
  [
    body('status')
      .isIn(['open', 'in_review', 'resolved', 'dismissed'])
      .withMessage('Invalid complaint status'),
  ],
  validateRequest,
  updateComplaintStatus
);

export default router;
