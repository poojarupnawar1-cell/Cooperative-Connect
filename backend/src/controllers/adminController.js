import {
  getStore,
  saveStore,
  sanitizeUser,
  populateWorker,
  populateBooking,
  populateComplaint,
} from '../data/store.js';
import { generateDemandForecast } from '../services/demandForecastService.js';
import { createNotification } from '../utils/notificationService.js';

export const getAdminOverview = async (req, res, next) => {
  try {
    const store = getStore();
    const users = store.users.map(sanitizeUser).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const workers = store.workerProfiles
      .map((w) => populateWorker(w, store))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const bookings = [...store.bookings]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((b) => populateBooking(b, store));
    const complaints = [...store.complaints]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((c) => populateComplaint(c, store));
    const categories = [...store.categories].sort((a, b) => a.name.localeCompare(b.name));
    const societies = store.societies.map((s) => ({
      ...s,
      user: sanitizeUser(store.users.find((u) => u._id === s.user)),
    }));

    const completedBookings = bookings.filter((b) => b.status === 'completed');
    const pendingBookings = bookings.filter((b) =>
      ['pending', 'accepted', 'confirmed', 'in_progress'].includes(b.status)
    );
    const totalRevenue = completedBookings.reduce((sum, b) => sum + (b.price || 0), 0);

    const monthlyMap = new Map();
    for (const b of bookings) {
      const dt = new Date(b.scheduledDate || b.createdAt);
      const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const curr = monthlyMap.get(ym) || { month: ym, bookings: 0, revenue: 0 };
      curr.bookings += 1;
      if (b.status === 'completed') curr.revenue += b.price || 0;
      monthlyMap.set(ym, curr);
    }
    const monthlyStats = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));

    const catMap = new Map();
    for (const b of bookings) {
      const cat = b.categoryName || 'Other';
      catMap.set(cat, (catMap.get(cat) || 0) + 1);
    }
    const categoryStats = Array.from(catMap.entries()).map(([name, count]) => ({ name, count }));

    res.json({
      success: true,
      stats: {
        totalUsers: users.length,
        totalWorkers: users.filter((u) => u.role === 'worker').length,
        totalCustomers: users.filter((u) => u.role === 'customer').length,
        totalSocieties: societies.length,
        totalRequests: store.serviceRequests.length,
        totalBookings: bookings.length,
        completedJobs: completedBookings.length,
        pendingJobs: pendingBookings.length,
        totalRevenue,
        openComplaints: complaints.filter((c) => ['open', 'in_review'].includes(c.status)).length,
        verifiedWorkers: workers.filter((w) => w.verificationStatus === 'verified').length,
        pendingWorkerVerifications: workers.filter((w) => w.verificationStatus === 'pending').length,
      },
      monthlyStats,
      categoryStats,
      workers,
      users,
      bookings,
      complaints,
      categories,
      societies,
    });
  } catch (err) {
    next(err);
  }
};

export const getPublicLandingStats = async (req, res, next) => {
  try {
    const store = getStore();
    res.json({
      success: true,
      stats: {
        verifiedWorkers: store.workerProfiles.filter((w) => w.verificationStatus === 'verified').length,
        totalCustomers: store.users.filter((u) => u.role === 'customer').length,
        totalSocieties: store.societies.length,
        completedJobs: store.bookings.filter((b) => b.status === 'completed').length,
      },
      categories: store.categories
        .filter((c) => c.isActive !== false)
        .sort((a, b) => a.name.localeCompare(b.name)),
    });
  } catch (err) {
    next(err);
  }
};

export const adminUpdateWorkerVerification = async (req, res, next) => {
  try {
    const store = getStore();
    const { verificationStatus, verificationNotes = '' } = req.body;
    const worker = store.workerProfiles.find((w) => w._id === req.params.workerId);
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found.' });
    }

    worker.verificationStatus = verificationStatus;
    worker.verificationNotes = verificationNotes;
    saveStore(store);

    await createNotification({
      recipient: worker.user,
      type: 'verification_updated',
      title: `Platform Verification ${verificationStatus.toUpperCase()}`,
      message: `Admin updated your verification status to "${verificationStatus}". ${verificationNotes}`,
      relatedId: worker._id,
      relatedModel: 'WorkerProfile',
    });

    res.json({
      success: true,
      message: 'Worker verification updated.',
      worker: populateWorker(worker, store),
    });
  } catch (err) {
    next(err);
  }
};

export const adminToggleUserStatus = async (req, res, next) => {
  try {
    const store = getStore();
    const user = store.users.find((u) => u._id === req.params.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    if (user._id === req.user._id) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own admin account.' });
    }

    user.isActive = !user.isActive;
    saveStore(store);

    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'}.`,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

export const getDemandForecastReport = async (req, res, next) => {
  try {
    const forecast = await generateDemandForecast();
    res.json({ success: true, forecast });
  } catch (err) {
    next(err);
  }
};
