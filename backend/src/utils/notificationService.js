import { getStore, saveStore, generateId } from '../data/store.js';

export const createNotification = async ({
  recipient,
  type = 'system',
  title,
  message,
  relatedId = null,
  relatedModel = '',
}) => {
  if (!recipient) return null;
  const store = getStore();
  const notification = {
    _id: generateId('ntf'),
    recipient,
    type,
    title,
    message,
    relatedId,
    relatedModel,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(notification);
  saveStore(store);
  return notification;
};
