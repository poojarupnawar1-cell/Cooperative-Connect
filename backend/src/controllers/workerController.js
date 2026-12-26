import {
  getStore,
  saveStore,
  generateId,
  populateWorker,
  populateBooking,
  populateReview,
} from '../data/store.js';
import { createNotification } from '../utils/notificationService.js';

export const searchWorkers = async (req, res, next) => {
  try {
    const store = getStore();
    const {
      skill,
      category,
      city,
      area,
      availability,
      minRating,
      verifiedOnly = 'true',
      search,
    } = req.query;

    let workers = store.workerProfiles
      .map((w) => populateWorker(w, store))
      .filter((w) => w.user && w.user.isActive !== false);

    if (verifiedOnly === 'true') {
      workers = workers.filter((w) => w.verificationStatus === 'verified');
    }
    if (availability && availability !== 'all') {
      workers = workers.filter((w) => w.availability === availability);
    }
    if (city) {
      const c = city.trim().toLowerCase();
      workers = workers.filter((w) => (w.location?.city || '').toLowerCase().includes(c));
    }
    if (area) {
      const a = area.trim().toLowerCase();
      workers = workers.filter((w) => (w.location?.area || '').toLowerCase().includes(a));
    }
    if (minRating) {
      workers = workers.filter((w) => (w.ratingAverage || 0) >= Number(minRating));
    }
    const skillFilter = skill || category;
    if (skillFilter) {
      const sf = skillFilter.trim().toLowerCase();
      workers = workers.filter((w) => (w.skills || []).some((s) => s.toLowerCase().includes(sf)));
    }
    if (search) {
      const q = search.trim().toLowerCase();
      workers = workers.filter(
        (w) =>
          w.user.name.toLowerCase().includes(q) ||
          w.skills.some((s) => s.toLowerCase().includes(q)) ||
          (w.location?.city || '').toLowerCase().includes(q) ||
          (w.location?.area || '').toLowerCase().includes(q) ||
          (w.bio || '').toLowerCase().includes(q)
      );
    }

    workers.sort((a, b) => (b.ratingAverage || 0) - (a.ratingAverage || 0) || b.completedJobs - a.completedJobs);

    res.json({ success: true, count: workers.length, workers });
  } catch (err) {
    next(err);
  }
};

export const getWorkerById = async (req, res, next) => {
  try {
    const store = getStore();
    const raw = store.workerProfiles.find((w) => w._id === req.params.id);
    if (!raw) {
      return res.status(404).json({ success: false, message: 'Worker profile not found.' });
    }

    const worker = populateWorker(raw, store);
    const reviews = store.reviews
      .filter((r) => r.worker === worker._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 20)
      .map((r) => populateReview(r, store));

    res.json({ success: true, worker, reviews });
  } catch (err) {
    next(err);
  }
};

export const getMyWorkerDashboard = async (req, res, next) => {
  try {
    const store = getStore();
    let raw = store.workerProfiles.find((w) => w.user === req.user._id);
    if (!raw) {
      raw = {
        _id: generateId('wrk'),
        user: req.user._id,
        cooperativeSociety: null,
        skills: [],
        categories: [],
        bio: '',
        experienceYears: 0,
        hourlyRate: 25,
        location: { city: '', area: '', address: '', coordinates: { lat: null, lng: null } },
        availability: 'available',
        availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        verificationStatus: 'pending',
        verificationNotes: '',
        documents: [],
        ratingAverage: 0,
        totalReviews: 0,
        completedJobs: 0,
        activeJobsCount: 0,
        totalEarnings: 0,
        createdAt: new Date().toISOString(),
      };
      store.workerProfiles.push(raw);
      saveStore(store);
    }

    const profile = populateWorker(raw, store);
    const bookings = store.bookings
      .filter((b) => b.worker === profile._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((b) => populateBooking(b, store));

    const reviews = store.reviews
      .filter((r) => r.worker === profile._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => populateReview(r, store));

    const pendingRequests = bookings.filter((b) => b.status === 'pending');
    const activeJobs = bookings.filter((b) => ['accepted', 'confirmed', 'in_progress'].includes(b.status));
    const completedBookings = bookings.filter((b) => b.status === 'completed');

    const monthlyEarningsMap = new Map();
    for (const b of completedBookings) {
      const dt = new Date(b.completedAt || b.createdAt);
      const month = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      monthlyEarningsMap.set(month, (monthlyEarningsMap.get(month) || 0) + (b.price || 0));
    }
    const monthlyEarnings = Array.from(monthlyEarningsMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, earnings]) => ({ month, earnings }));

    res.json({
      success: true,
      profile,
      stats: {
        totalCompleted: profile.completedJobs,
        pendingRequestsCount: pendingRequests.length,
        activeJobsCount: activeJobs.length,
        totalEarnings: profile.totalEarnings,
        ratingAverage: profile.ratingAverage,
        totalReviews: profile.totalReviews,
      },
      bookings,
      reviews,
      monthlyEarnings,
    });
  } catch (err) {
    next(err);
  }
};

export const updateMyWorkerProfile = async (req, res, next) => {
  try {
    const store = getStore();
    const {
      name,
      phone,
      bio,
      skills,
      experienceYears,
      hourlyRate,
      location,
      availability,
      availableDays,
      cooperativeSociety,
    } = req.body;

    const user = store.users.find((u) => u._id === req.user._id);
    if (user) {
      if (name !== undefined) user.name = name;
      if (phone !== undefined) user.phone = phone;
      if (location !== undefined) user.location = { ...user.location, ...location };
    }

    const profile = store.workerProfiles.find((w) => w.user === req.user._id);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Worker profile not found.' });
    }

    if (bio !== undefined) profile.bio = bio;
    if (skills !== undefined) {
      profile.skills = Array.isArray(skills)
        ? skills.map((s) => s.trim()).filter(Boolean)
        : String(skills)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }
    if (experienceYears !== undefined) profile.experienceYears = Number(experienceYears);
    if (hourlyRate !== undefined) profile.hourlyRate = Number(hourlyRate);
    if (location !== undefined) profile.location = { ...profile.location, ...location };
    if (availability !== undefined) profile.availability = availability;
    if (availableDays !== undefined) profile.availableDays = availableDays;
    if (cooperativeSociety !== undefined) {
      profile.cooperativeSociety = cooperativeSociety || null;
    }

    saveStore(store);

    res.json({
      success: true,
      message: 'Worker profile updated.',
      profile: populateWorker(profile, store),
    });
  } catch (err) {
    next(err);
  }
};

export const uploadProfileAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file.' });
    }

    const store = getStore();
    const avatarUrl = `/uploads/${req.file.filename}`;
    const user = store.users.find((u) => u._id === req.user._id);
    if (user) {
      user.avatarUrl = avatarUrl;
      saveStore(store);
    }

    res.json({
      success: true,
      message: 'Profile photo updated.',
      avatarUrl,
    });
  } catch (err) {
    next(err);
  }
};

export const uploadVerificationDocument = async (req, res, next) => {
  try {
    const store = getStore();
    const { name, documentType = 'skill_certificate' } = req.body;
    const profile = store.workerProfiles.find((w) => w.user === req.user._id);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Worker profile not found.' });
    }

    const docUrl = req.file ? `/uploads/${req.file.filename}` : req.body.url || '';
    if (!name) {
      return res.status(400).json({ success: false, message: 'Document name is required.' });
    }

    profile.documents.push({
      _id: generateId('doc'),
      name,
      documentType,
      url: docUrl,
      status: 'pending',
      uploadedAt: new Date().toISOString(),
    });
    saveStore(store);

    if (profile.cooperativeSociety) {
      const society = store.societies.find((s) => s._id === profile.cooperativeSociety);
      if (society?.user) {
        await createNotification({
          recipient: society.user,
          type: 'verification_updated',
          title: 'New Worker Document Submitted',
          message: `${req.user.name} uploaded "${name}" for verification.`,
          relatedId: profile._id,
          relatedModel: 'WorkerProfile',
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Verification document submitted.',
      documents: profile.documents,
    });
  } catch (err) {
    next(err);
  }
};
