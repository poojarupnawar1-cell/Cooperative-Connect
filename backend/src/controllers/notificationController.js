import { getStore, saveStore } from '../data/store.js';

export const getMyNotifications = async (req, res, next) => {
  try {
    const store = getStore();
    const allMine = store.notifications
      .filter((n) => n.recipient === req.user._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const notifications = allMine.slice(0, 30);
    const unreadCount = allMine.filter((n) => !n.isRead).length;

    res.json({ success: true, notifications, unreadCount });
  } catch (err) {
    next(err);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const store = getStore();
    const notification = store.notifications.find(
      (n) => n._id === req.params.id && n.recipient === req.user._id
    );
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    notification.isRead = true;
    saveStore(store);
    res.json({ success: true, notification });
  } catch (err) {
    next(err);
  }
};

export const markAllNotificationsRead = async (req, res, next) => {
  try {
    const store = getStore();
    for (const n of store.notifications) {
      if (n.recipient === req.user._id && !n.isRead) {
        n.isRead = true;
      }
    }
    saveStore(store);
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
};
