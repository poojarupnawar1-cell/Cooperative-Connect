import { getStore, saveStore, generateId, populateComplaint } from '../data/store.js';
import { createNotification } from '../utils/notificationService.js';

export const createComplaint = async (req, res, next) => {
  try {
    const store = getStore();
    const { bookingId, category = 'service_quality', subject, description, priority = 'medium' } = req.body;

    let againstWorker = null;
    let againstSociety = null;

    if (bookingId) {
      const booking = store.bookings.find((b) => b._id === bookingId);
      if (booking) {
        againstWorker = booking.worker;
        againstSociety = booking.cooperativeSociety || null;
      }
    }

    const complaint = {
      _id: generateId('cmp'),
      booking: bookingId || null,
      filedBy: req.user._id,
      againstWorker,
      againstSociety,
      category,
      subject,
      description,
      priority,
      status: 'open',
      adminNotes: '',
      resolvedBy: null,
      resolvedAt: null,
      createdAt: new Date().toISOString(),
    };

    store.complaints.unshift(complaint);
    saveStore(store);

    res.status(201).json({
      success: true,
      message: 'Complaint submitted. Our team will review it shortly.',
      complaint: populateComplaint(complaint, store),
    });
  } catch (err) {
    next(err);
  }
};

export const getComplaints = async (req, res, next) => {
  try {
    const store = getStore();
    let list = req.user.role === 'admin'
      ? store.complaints
      : store.complaints.filter((c) => c.filedBy === req.user._id);

    if (req.query.status && req.query.status !== 'all') {
      list = list.filter((c) => c.status === req.query.status);
    }

    const complaints = [...list]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((c) => populateComplaint(c, store));

    res.json({ success: true, complaints });
  } catch (err) {
    next(err);
  }
};

export const updateComplaintStatus = async (req, res, next) => {
  try {
    const store = getStore();
    const { status, adminNotes = '' } = req.body;
    const complaint = store.complaints.find((c) => c._id === req.params.id);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    complaint.status = status;
    complaint.adminNotes = adminNotes;
    if (status === 'resolved' || status === 'dismissed') {
      complaint.resolvedBy = req.user._id;
      complaint.resolvedAt = new Date().toISOString();
    }

    saveStore(store);

    await createNotification({
      recipient: complaint.filedBy,
      type: 'complaint_updated',
      title: 'Complaint Status Updated',
      message: `Your complaint "${complaint.subject}" is now "${status}". ${adminNotes}`,
      relatedId: complaint._id,
      relatedModel: 'Complaint',
    });

    res.json({
      success: true,
      message: 'Complaint updated.',
      complaint: populateComplaint(complaint, store),
    });
  } catch (err) {
    next(err);
  }
};
