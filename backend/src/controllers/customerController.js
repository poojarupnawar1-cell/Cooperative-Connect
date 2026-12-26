import { getStore, saveStore, generateId, sanitizeUser, populateBooking } from '../data/store.js';

export const getMyCustomerDashboard = async (req, res, next) => {
  try {
    const store = getStore();
    let profile = store.customerProfiles.find((c) => c.user === req.user._id);
    if (!profile) {
      profile = {
        _id: generateId('cp'),
        user: req.user._id,
        city: req.user.location?.city || '',
        area: req.user.location?.area || '',
        address: req.user.location?.address || '',
        preferredCategories: [],
        savedWorkers: [],
        totalBookings: 0,
      };
      store.customerProfiles.push(profile);
      saveStore(store);
    }

    const bookings = store.bookings
      .filter((b) => b.customer === req.user._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((b) => populateBooking(b, store));

    const serviceRequests = store.serviceRequests
      .filter((r) => r.customer === req.user._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => ({
        ...r,
        category: store.categories.find((c) => c._id === r.category) || r.category,
      }));

    res.json({
      success: true,
      profile: {
        ...profile,
        user: sanitizeUser(store.users.find((u) => u._id === req.user._id)),
      },
      stats: {
        totalBookings: bookings.length,
        activeBookings: bookings.filter((b) =>
          ['pending', 'accepted', 'confirmed', 'in_progress'].includes(b.status)
        ).length,
        completedBookings: bookings.filter((b) => b.status === 'completed').length,
        totalRequests: serviceRequests.length,
      },
      bookings,
      serviceRequests,
    });
  } catch (err) {
    next(err);
  }
};

export const updateMyCustomerProfile = async (req, res, next) => {
  try {
    const store = getStore();
    const { name, phone, city, area, address, preferredCategories } = req.body;

    const user = store.users.find((u) => u._id === req.user._id);
    if (user) {
      if (name !== undefined) user.name = name;
      if (phone !== undefined) user.phone = phone;
      user.location = {
        city: city ?? user.location?.city ?? '',
        area: area ?? user.location?.area ?? '',
        address: address ?? user.location?.address ?? '',
      };
    }

    let profile = store.customerProfiles.find((c) => c.user === req.user._id);
    if (!profile) {
      profile = {
        _id: generateId('cp'),
        user: req.user._id,
        city: '',
        area: '',
        address: '',
        preferredCategories: [],
        savedWorkers: [],
        totalBookings: 0,
      };
      store.customerProfiles.push(profile);
    }

    if (city !== undefined) profile.city = city;
    if (area !== undefined) profile.area = area;
    if (address !== undefined) profile.address = address;
    if (preferredCategories !== undefined) profile.preferredCategories = preferredCategories;

    saveStore(store);

    res.json({
      success: true,
      message: 'Customer profile updated.',
      profile: { ...profile, user: sanitizeUser(user) },
    });
  } catch (err) {
    next(err);
  }
};
