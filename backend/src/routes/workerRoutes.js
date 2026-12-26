import { Router } from 'express';
import {
  searchWorkers,
  getWorkerById,
  getMyWorkerDashboard,
  updateMyWorkerProfile,
  uploadProfileAvatar,
  uploadVerificationDocument,
} from '../controllers/workerController.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/', searchWorkers);
router.get('/me/dashboard', protect, authorize('worker'), getMyWorkerDashboard);
router.put('/me/profile', protect, authorize('worker'), updateMyWorkerProfile);
router.post('/me/avatar', protect, upload.single('avatar'), uploadProfileAvatar);
router.post('/me/documents', protect, authorize('worker'), upload.single('document'), uploadVerificationDocument);
router.get('/:id', getWorkerById);

export default router;
