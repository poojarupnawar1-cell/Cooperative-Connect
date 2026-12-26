import { Router } from 'express';
import {
  getAdminOverview,
  getPublicLandingStats,
  adminUpdateWorkerVerification,
  adminToggleUserStatus,
  getDemandForecastReport,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/public-stats', getPublicLandingStats);
router.get('/overview', protect, authorize('admin'), getAdminOverview);
router.get('/forecast', protect, authorize('admin', 'society'), getDemandForecastReport);
router.patch('/workers/:workerId/verify', protect, authorize('admin'), adminUpdateWorkerVerification);
router.patch('/users/:userId/toggle-status', protect, authorize('admin'), adminToggleUserStatus);

export default router;
