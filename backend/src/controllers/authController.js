import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { getStore, saveStore, generateId, sanitizeUser, populateWorker } from '../data/store.js';
import { signToken } from '../utils/jwt.js';

export const register = async (req, res, next) => {
  try {
    const store = getStore();
    const {
      name,
      email,
      password,
      role = 'customer',
      phone = '',
      location = {},
      skills = [],
      experienceYears = 0,
      hourlyRate = 25,
      societyName,
      registrationNumber,
      cooperativeSocietyId,
    } = req.body;

    if (!['customer', 'worker', 'society'].includes(role)) {
      return res.status(403).json({
        success: false,
        message: 'Public registration is only allowed for customer, worker, or cooperative society accounts.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    if (role === 'society' && (!societyName || !registrationNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Society name and registration number are required for cooperative society registration.',
      });
    }

    if (
      role === 'society' &&
      store.societies.some((s) => s.registrationNumber.toLowerCase() === registrationNumber.trim().toLowerCase())
    ) {
      return res.status(409).json({
        success: false,
        message: 'A cooperative society with this registration number already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date().toISOString();

    const user = {
      _id: generateId('usr'),
      name: name.trim(),
      email: normalizedEmail,
      password: passwordHash,
      role,
      phone,
      avatarUrl: '',
      location: {
        city: location.city || '',
        area: location.area || '',
        address: location.address || '',
      },
      isActive: true,
      createdAt: now,
    };

    store.users.push(user);

    if (role === 'customer') {
      store.customerProfiles.push({
        _id: generateId('cp'),
        user: user._id,
        city: location.city || '',
        area: location.area || '',
        address: location.address || '',
        preferredCategories: [],
        savedWorkers: [],
        totalBookings: 0,
      });
    } else if (role === 'worker') {
      store.workerProfiles.push({
        _id: generateId('wrk'),
        user: user._id,
        cooperativeSociety: cooperativeSocietyId || null,
        skills: Array.isArray(skills) ? skills : [],
        categories: [],
        bio: '',
        experienceYears: Number(experienceYears) || 0,
        hourlyRate: Number(hourlyRate) || 25,
        location: {
          city: location.city || '',
          area: location.area || '',
          address: location.address || '',
          coordinates: { lat: null, lng: null },
        },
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
        createdAt: now,
      });
    } else if (role === 'society') {
      store.societies.push({
        _id: generateId('soc'),
        user: user._id,
        name: societyName.trim(),
        registrationNumber: registrationNumber.trim(),
        description: '',
        location: {
          city: location.city || '',
          area: location.area || '',
          address: location.address || '',
        },
        contactEmail: normalizedEmail,
        contactPhone: phone,
        serviceAreas: [],
        specialties: [],
        verificationStatus: 'verified',
        teams: [],
        createdAt: now,
      });
    }

    saveStore(store);

    const token = signToken(user._id, user.role);
    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

export const registerAdmin = async (req, res, next) => {
  try {
    const store = getStore();
    const { name, email, password, setupKey } = req.body;
    const expectedKey = process.env.ADMIN_SETUP_KEY || 'coop-admin-setup-2026';

    if (setupKey !== expectedKey) {
      return res.status(403).json({
        success: false,
        message: 'Invalid admin setup key. Admin creation is restricted.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = {
      _id: generateId('usr'),
      name: name.trim(),
      email: normalizedEmail,
      password: passwordHash,
      role: 'admin',
      phone: '',
      avatarUrl: '',
      location: { city: '', area: '', address: '' },
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    saveStore(store);

    const token = signToken(user._id, user.role);
    res.status(201).json({
      success: true,
      message: 'Admin account created.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const store = getStore();
    const { email, password, expectedRole } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact support.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({
        success: false,
        message: `This portal is restricted to ${expectedRole} accounts.`,
      });
    }

    const token = signToken(user._id, user.role);

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const store = getStore();
    let profile = null;
    if (req.user.role === 'worker') {
      const wp = store.workerProfiles.find((w) => w.user === req.user._id);
      profile = wp ? populateWorker(wp, store) : null;
    } else if (req.user.role === 'customer') {
      profile = store.customerProfiles.find((c) => c.user === req.user._id) || null;
    } else if (req.user.role === 'society') {
      profile = store.societies.find((s) => s.user === req.user._id) || null;
    }

    res.json({
      success: true,
      user: req.user,
      profile,
    });
  } catch (err) {
    next(err);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const store = getStore();
    const { email } = req.body;
    const user = store.users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim());

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with that email address.',
      });
    }

    const rawToken = crypto.randomBytes(16).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    if (!store.resetTokens) store.resetTokens = {};
    store.resetTokens[hashedToken] = {
      userId: user._id,
      expiresAt: Date.now() + 30 * 60 * 1000,
    };
    saveStore(store);

    res.json({
      success: true,
      message: 'Password reset token generated. Enter the reset code to set a new password.',
      resetToken: rawToken,
      expiresInMinutes: 30,
    });
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const store = getStore();
    const { token, newPassword } = req.body;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const tokenEntry = store.resetTokens?.[hashedToken];
    if (!tokenEntry || tokenEntry.expiresAt < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Reset token is invalid or has expired.',
      });
    }

    const user = store.users.find((u) => u._id === tokenEntry.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    delete store.resetTokens[hashedToken];
    saveStore(store);

    res.json({
      success: true,
      message: 'Password updated successfully. You can now log in with your new password.',
    });
  } catch (err) {
    next(err);
  }
};
