import { Router } from 'express';
import {
  listSocieties,
  getMySocietyDashboard,
  updateMySocietyProfile,
  verifySocietyWorker,
  enrollWorkerInSociety,
  getFairAllocationSuggestions,
  fairAssignRequestToWorker,
  manageSocietyTeam,
  deleteSocietyTeam,
} from '../controllers/societyController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', listSocieties);
router.get('/me/dashboard', protect, authorize('society'), getMySocietyDashboard);
router.put('/me/profile', protect, authorize('society'), updateMySocietyProfile);
router.patch('/me/workers/:workerId/verify', protect, authorize('society'), verifySocietyWorker);
router.post('/me/workers/enroll', protect, authorize('society'), enrollWorkerInSociety);
router.get('/me/fair-allocation', protect, authorize('society'), getFairAllocationSuggestions);
router.post('/me/fair-assign', protect, authorize('society'), fairAssignRequestToWorker);
router.post('/me/teams', protect, authorize('society'), manageSocietyTeam);
router.delete('/me/teams/:teamId', protect, authorize('society'), deleteSocietyTeam);

export default router;
