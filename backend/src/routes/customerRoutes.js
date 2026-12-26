import { Router } from 'express';
import { getMyCustomerDashboard, updateMyCustomerProfile } from '../controllers/customerController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/me/dashboard', protect, authorize('customer'), getMyCustomerDashboard);
router.put('/me/profile', protect, authorize('customer'), updateMyCustomerProfile);

export default router;
