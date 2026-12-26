import { getStore, saveStore, generateId, populateBooking } from '../data/store.js';
import { createNotification } from '../utils/notificationService.js';

export const createBooking = async (req, res, next) => {
  try {
    const store = getStore();
    const {
      workerId,
      serviceRequestId,
      categoryId,
      categoryName,
      title,
      description,
      scheduledDate,
      scheduledTimeSlot,
      location,
      price,
      allocationMethod = 'direct_search',
      matchScore = null,
    } = req.body;

    const worker = store.workerProfiles.find((w) => w._id === workerId);
    const workerUser = worker ? store.users.find((u) => u._id === worker.user) : null;

    if (!worker || !workerUser || workerUser.isActive === false) {
      return res.status(404).json({ success: false, message: 'Selected worker was not found.' });
    }

    if (worker.verificationStatus !== 'verified') {
      return res.status(400).json({
        success: false,
        message: 'Only verified workers can receive customer bookings.',
      });
    }

    let resolvedCategory = null;
    if (categoryId) {
      resolvedCategory = store.categories.find((c) => c._id === categoryId);
    } else if (categoryName) {
      resolvedCategory = store.categories.find(
        (c) => c.name.toLowerCase() === categoryName.trim().toLowerCase()
      );
    }

    const now = new Date().toISOString();
    const booking = {
      _id: generateId('bkg'),
      serviceRequest: serviceRequestId || null,
      customer: req.user._id,
      worker: worker._id,
      workerUser: workerUser._id,
      cooperativeSociety: worker.cooperativeSociety || null,
      category: resolvedCategory?._id || null,
      categoryName: resolvedCategory?.name || categoryName || worker.skills[0] || 'General Service',
      title,
      description: description || '',
      scheduledDate,
      scheduledTimeSlot,
      location: {
        city: location?.city || worker.location?.city || 'Local',
        area: location?.area || '',
        address: location?.address || location?.city || 'Customer Address',
      },
      price: Number(price) || worker.hourlyRate * 2,
      status: 'pending',
      allocationMethod,
      matchScore,
      statusHistory: [
        {
          status: 'pending',
          changedBy: req.user._id,
          note: 'Booking requested by customer',
          changedAt: now,
        },
      ],
      completedAt: null,
      isReviewed: false,
      createdAt: now,
    };

    store.bookings.unshift(booking);

    if (serviceRequestId) {
      const sr = store.serviceRequests.find((r) => r._id === serviceRequestId);
      if (sr) sr.status = 'booked';
    }

    const cp = store.customerProfiles.find((c) => c.user === req.user._id);
    if (cp) cp.totalBookings = (cp.totalBookings || 0) + 1;

    saveStore(store);

    await createNotification({
      recipient: workerUser._id,
      type: 'booking_request',
      title: 'New Service Booking Request',
      message: `${req.user.name} requested "${title}" for ${new Date(scheduledDate).toLocaleDateString()}.`,
      relatedId: booking._id,
      relatedModel: 'Booking',
    });

    res.status(201).json({
      success: true,
      message: 'Booking request submitted successfully.',
      booking: populateBooking(booking, store),
    });
  } catch (err) {
    next(err);
  }
};

export const getBookings = async (req, res, next) => {
  try {
    const store = getStore();
    let list = store.bookings;

    if (req.user.role === 'customer') {
      list = list.filter((b) => b.customer === req.user._id);
    } else if (req.user.role === 'worker') {
      const worker = store.workerProfiles.find((w) => w.user === req.user._id);
      if (!worker) return res.json({ success: true, bookings: [] });
      list = list.filter((b) => b.worker === worker._id);
    } else if (req.user.role === 'society') {
      const society = store.societies.find((s) => s.user === req.user._id);
      if (!society) return res.json({ success: true, bookings: [] });
      list = list.filter((b) => b.cooperativeSociety === society._id);
    }

    if (req.query.status && req.query.status !== 'all') {
      list = list.filter((b) => b.status === req.query.status);
    }

    const bookings = [...list]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((b) => populateBooking(b, store));

    res.json({ success: true, bookings });
  } catch (err) {
    next(err);
  }
};

export const updateBookingStatus = async (req, res, next) => {
  try {
    const store = getStore();
    const { status, note = '' } = req.body;
    const booking = store.bookings.find((b) => b._id === req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    const isCustomer = booking.customer === req.user._id;
    const isWorker = booking.workerUser === req.user._id;
    const isAdminOrSociety = ['admin', 'society'].includes(req.user.role);

    if (!isCustomer && !isWorker && !isAdminOrSociety) {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this booking.' });
    }

    if (status === 'cancelled') {
      if (!isCustomer && !isAdminOrSociety) {
        return res.status(403).json({ success: false, message: 'Only customer or admin can cancel bookings.' });
      }
      if (!['pending', 'accepted', 'confirmed'].includes(booking.status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot cancel a booking that is already ${booking.status}.`,
        });
      }
      booking.cancellationReason = note || 'Cancelled by customer';
    } else if (['accepted', 'rejected', 'in_progress', 'completed'].includes(status)) {
      if (!isWorker && !isAdminOrSociety) {
        return res.status(403).json({
          success: false,
          message: 'Only assigned worker or admin can update job progress.',
        });
      }
    }

    const prevStatus = booking.status;
    booking.status = status;
    if (!Array.isArray(booking.statusHistory)) booking.statusHistory = [];
    booking.statusHistory.push({
      status,
      changedBy: req.user._id,
      note: note || `Status updated from ${prevStatus} to ${status}`,
      changedAt: new Date().toISOString(),
    });

    if (status === 'completed') {
      booking.completedAt = new Date().toISOString();
    }

    const worker = store.workerProfiles.find((w) => w._id === booking.worker);
    if (worker) {
      const wasActive = ['accepted', 'confirmed', 'in_progress'].includes(prevStatus);
      const isNowActive = ['accepted', 'confirmed', 'in_progress'].includes(status);

      if (!wasActive && isNowActive) {
        worker.activeJobsCount = (worker.activeJobsCount || 0) + 1;
      } else if (wasActive && !isNowActive) {
        worker.activeJobsCount = Math.max(0, (worker.activeJobsCount || 0) - 1);
      }

      if (status === 'completed' && prevStatus !== 'completed') {
        worker.completedJobs = (worker.completedJobs || 0) + 1;
        worker.totalEarnings = (worker.totalEarnings || 0) + (booking.price || 0);
      }
    }

    saveStore(store);

    if (status === 'accepted' || status === 'confirmed') {
      await createNotification({
        recipient: booking.customer,
        type: status === 'accepted' ? 'booking_accepted' : 'booking_confirmed',
        title: `Booking ${status === 'accepted' ? 'Accepted' : 'Confirmed'}`,
        message: `Your booking "${booking.title}" has been ${status}.`,
        relatedId: booking._id,
        relatedModel: 'Booking',
      });
    } else if (status === 'completed') {
      await createNotification({
        recipient: booking.customer,
        type: 'booking_completed',
        title: 'Job Completed – Leave a Review',
        message: `"${booking.title}" is complete. Please rate and review your worker!`,
        relatedId: booking._id,
        relatedModel: 'Booking',
      });
    } else if (status === 'cancelled' || status === 'rejected') {
      const targetUser = isCustomer ? booking.workerUser : booking.customer;
      await createNotification({
        recipient: targetUser,
        type: 'booking_cancelled',
        title: `Booking ${status === 'cancelled' ? 'Cancelled' : 'Declined'}`,
        message: `"${booking.title}" was ${status}. ${note}`,
        relatedId: booking._id,
        relatedModel: 'Booking',
      });
    }

    res.json({
      success: true,
      message: `Booking status updated to ${status}.`,
      booking: populateBooking(booking, store),
    });
  } catch (err) {
    next(err);
  }
};
