import { getStore, saveStore, generateId, populateWorker, populateBooking, sanitizeUser } from '../data/store.js';
import { rankWorkersForFairAllocation } from '../services/fairAllocationService.js';
import { createNotification } from '../utils/notificationService.js';

export const listSocieties = async (req, res, next) => {
  try {
    const store = getStore();
    const societies = [...store.societies]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((s) => ({
        _id: s._id,
        name: s.name,
        registrationNumber: s.registrationNumber,
        description: s.description,
        location: s.location,
        specialties: s.specialties,
        serviceAreas: s.serviceAreas,
        verificationStatus: s.verificationStatus,
      }));
    res.json({ success: true, societies });
  } catch (err) {
    next(err);
  }
};

export const getMySocietyDashboard = async (req, res, next) => {
  try {
    const store = getStore();
    const society = store.societies.find((s) => s.user === req.user._id);
    if (!society) {
      return res.status(404).json({ success: false, message: 'Cooperative society profile not found.' });
    }

    const workers = store.workerProfiles
      .filter((w) => w.cooperativeSociety === society._id)
      .map((w) => populateWorker(w, store))
      .sort((a, b) => a.verificationStatus.localeCompare(b.verificationStatus) || b.completedJobs - a.completedJobs);

    const workerIds = new Set(workers.map((w) => w._id));

    const bookings = store.bookings
      .filter((b) => b.cooperativeSociety === society._id || workerIds.has(b.worker))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((b) => populateBooking(b, store));

    const openRequests = store.serviceRequests
      .filter((r) => ['open', 'matched'].includes(r.status))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => ({
        ...r,
        customer: sanitizeUser(store.users.find((u) => u._id === r.customer)),
        category: store.categories.find((c) => c._id === r.category) || r.category,
      }));

    const demandByCategoryMap = new Map();
    for (const r of openRequests) {
      demandByCategoryMap.set(r.categoryName, (demandByCategoryMap.get(r.categoryName) || 0) + 1);
    }
    const serviceDemand = Array.from(demandByCategoryMap.entries()).map(([category, count]) => ({
      category,
      count,
    }));

    const stats = {
      totalWorkers: workers.length,
      verifiedWorkers: workers.filter((w) => w.verificationStatus === 'verified').length,
      pendingVerifications: workers.filter((w) => w.verificationStatus === 'pending').length,
      availableWorkers: workers.filter((w) => w.availability === 'available' && w.verificationStatus === 'verified')
        .length,
      totalBookings: bookings.length,
      completedJobs: bookings.filter((b) => b.status === 'completed').length,
      pendingJobs: bookings.filter((b) => ['pending', 'accepted', 'confirmed', 'in_progress'].includes(b.status))
        .length,
      teamsCount: society.teams.length,
    };

    res.json({
      success: true,
      society,
      stats,
      workers,
      bookings,
      openRequests,
      serviceDemand,
    });
  } catch (err) {
    next(err);
  }
};

export const updateMySocietyProfile = async (req, res, next) => {
  try {
    const store = getStore();
    const society = store.societies.find((s) => s.user === req.user._id);
    if (!society) {
      return res.status(404).json({ success: false, message: 'Society not found.' });
    }

    const { name, description, location, contactEmail, contactPhone, serviceAreas, specialties } = req.body;
    if (name !== undefined) society.name = name;
    if (description !== undefined) society.description = description;
    if (location !== undefined) society.location = { ...society.location, ...location };
    if (contactEmail !== undefined) society.contactEmail = contactEmail;
    if (contactPhone !== undefined) society.contactPhone = contactPhone;
    if (serviceAreas !== undefined) society.serviceAreas = serviceAreas;
    if (specialties !== undefined) society.specialties = specialties;

    saveStore(store);
    res.json({ success: true, message: 'Society profile updated.', society });
  } catch (err) {
    next(err);
  }
};

export const verifySocietyWorker = async (req, res, next) => {
  try {
    const store = getStore();
    const { workerId } = req.params;
    const { verificationStatus, verificationNotes = '', documentId, documentStatus } = req.body;

    const society = store.societies.find((s) => s.user === req.user._id);
    if (!society) {
      return res.status(404).json({ success: false, message: 'Society not found.' });
    }

    const worker = store.workerProfiles.find(
      (w) => w._id === workerId && w.cooperativeSociety === society._id
    );
    if (!worker) {
      return res.status(404).json({
        success: false,
        message: 'Worker not found in your cooperative society.',
      });
    }

    if (documentId && documentStatus) {
      const doc = worker.documents.find((d) => d._id === documentId);
      if (doc) doc.status = documentStatus;
    }

    if (verificationStatus && ['pending', 'verified', 'rejected'].includes(verificationStatus)) {
      worker.verificationStatus = verificationStatus;
      worker.verificationNotes = verificationNotes;
    }

    saveStore(store);

    if (verificationStatus) {
      await createNotification({
        recipient: worker.user,
        type: 'verification_updated',
        title: `Worker Verification ${verificationStatus.toUpperCase()}`,
        message: `Your cooperative (${society.name}) updated your verification status to "${verificationStatus}". ${verificationNotes}`,
        relatedId: worker._id,
        relatedModel: 'WorkerProfile',
      });
    }

    res.json({
      success: true,
      message: 'Worker verification updated.',
      worker: populateWorker(worker, store),
    });
  } catch (err) {
    next(err);
  }
};

export const enrollWorkerInSociety = async (req, res, next) => {
  try {
    const store = getStore();
    const { workerId } = req.body;
    const society = store.societies.find((s) => s.user === req.user._id);
    if (!society) {
      return res.status(404).json({ success: false, message: 'Society not found.' });
    }

    const worker = store.workerProfiles.find((w) => w._id === workerId);
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found.' });
    }

    worker.cooperativeSociety = society._id;
    saveStore(store);

    res.json({
      success: true,
      message: 'Worker added to cooperative society.',
      worker: populateWorker(worker, store),
    });
  } catch (err) {
    next(err);
  }
};

export const getFairAllocationSuggestions = async (req, res, next) => {
  try {
    const store = getStore();
    const society = store.societies.find((s) => s.user === req.user._id);
    if (!society) {
      return res.status(404).json({ success: false, message: 'Society not found.' });
    }

    const { skill = '', city = '' } = req.query;
    const rankedWorkers = await rankWorkersForFairAllocation(society._id, { skill, city });
    res.json({ success: true, rankedWorkers });
  } catch (err) {
    next(err);
  }
};

export const fairAssignRequestToWorker = async (req, res, next) => {
  try {
    const store = getStore();
    const { serviceRequestId, workerId } = req.body;
    const society = store.societies.find((s) => s.user === req.user._id);
    if (!society) {
      return res.status(404).json({ success: false, message: 'Society not found.' });
    }

    const request = store.serviceRequests.find((r) => r._id === serviceRequestId);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Service request not found.' });
    }

    let selectedWorker = null;
    let fairnessScore = null;

    if (workerId) {
      selectedWorker = store.workerProfiles.find(
        (w) =>
          w._id === workerId &&
          w.cooperativeSociety === society._id &&
          w.verificationStatus === 'verified'
      );
    } else {
      const ranked = await rankWorkersForFairAllocation(society._id, {
        skill: request.categoryName,
        city: request.location?.city,
      });
      if (ranked.length > 0) {
        selectedWorker = store.workerProfiles.find((w) => w._id === ranked[0].worker._id);
        fairnessScore = ranked[0].fairnessScore;
      }
    }

    if (!selectedWorker) {
      return res.status(400).json({
        success: false,
        message: 'No eligible verified cooperative worker is available for fair assignment.',
      });
    }

    const now = new Date().toISOString();
    const booking = {
      _id: generateId('bkg'),
      serviceRequest: request._id,
      customer: request.customer,
      worker: selectedWorker._id,
      workerUser: selectedWorker.user,
      cooperativeSociety: society._id,
      category: request.category,
      categoryName: request.categoryName,
      title: request.title,
      description: request.description,
      scheduledDate: request.preferredDate,
      scheduledTimeSlot: request.preferredTimeSlot,
      location: {
        city: request.location.city,
        area: request.location.area || '',
        address: request.location.address || request.location.city,
      },
      price: request.budget || selectedWorker.hourlyRate * 2,
      status: 'confirmed',
      allocationMethod: 'cooperative_fair_assign',
      matchScore: fairnessScore,
      statusHistory: [
        {
          status: 'confirmed',
          changedBy: req.user._id,
          note: `Fairly allocated by ${society.name}`,
          changedAt: now,
        },
      ],
      completedAt: null,
      isReviewed: false,
      createdAt: now,
    };

    store.bookings.unshift(booking);
    request.status = 'booked';
    selectedWorker.activeJobsCount = (selectedWorker.activeJobsCount || 0) + 1;
    saveStore(store);

    await Promise.all([
      createNotification({
        recipient: selectedWorker.user,
        type: 'fair_allocation',
        title: 'New Fair-Allocated Job Assigned',
        message: `${society.name} assigned you "${request.title}" in ${request.location.city}.`,
        relatedId: booking._id,
        relatedModel: 'Booking',
      }),
      createNotification({
        recipient: request.customer,
        type: 'booking_confirmed',
        title: 'Cooperative Assigned a Verified Worker',
        message: `${society.name} assigned a verified specialist for "${request.title}".`,
        relatedId: booking._id,
        relatedModel: 'Booking',
      }),
    ]);

    res.status(201).json({
      success: true,
      message: 'Service request fairly assigned to cooperative worker.',
      booking: populateBooking(booking, store),
    });
  } catch (err) {
    next(err);
  }
};

export const manageSocietyTeam = async (req, res, next) => {
  try {
    const store = getStore();
    const { name, category, leadWorkerId, memberIds = [] } = req.body;
    const society = store.societies.find((s) => s.user === req.user._id);
    if (!society) {
      return res.status(404).json({ success: false, message: 'Society not found.' });
    }

    society.teams.push({
      _id: generateId('team'),
      name,
      category: category || 'General',
      leadWorker: leadWorkerId || null,
      members: memberIds,
    });
    saveStore(store);

    res.status(201).json({
      success: true,
      message: 'Cooperative team created.',
      teams: society.teams,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteSocietyTeam = async (req, res, next) => {
  try {
    const store = getStore();
    const society = store.societies.find((s) => s.user === req.user._id);
    if (!society) {
      return res.status(404).json({ success: false, message: 'Society not found.' });
    }

    society.teams = society.teams.filter((t) => t._id !== req.params.teamId);
    saveStore(store);

    res.json({ success: true, message: 'Team removed.', teams: society.teams });
  } catch (err) {
    next(err);
  }
};
