import { getStore, sanitizeUser } from '../data/store.js';
import { verifyToken } from '../utils/jwt.js';

export const protect = async (req, res, next) => {
  try {
    let token = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized. Please log in.' });
    }

    const decoded = verifyToken(token);
    const store = getStore();
    const user = store.users.find((u) => u._id === decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: 'Account no longer exists.' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ success: false, message: 'Account has been deactivated. Contact admin.' });
    }

    req.user = sanitizeUser(user);
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}`,
      });
    }
    next();
  };
};
