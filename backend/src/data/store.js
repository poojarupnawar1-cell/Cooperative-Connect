import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createInitialSampleData } from './sampleData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const runtimeDbPath = path.resolve(__dirname, 'runtime-db.json');

let memoryStore = null;

export const generateId = (prefix = 'id') =>
  `${prefix}_${crypto.randomBytes(6).toString('hex')}`;

export const sanitizeUser = (u) => {
  if (!u) return null;
  const { password, ...rest } = u;
  return { ...rest, id: u._id };
};

export const getStore = () => {
  if (process.env.NODE_ENV === 'test') {
    if (!memoryStore) {
      memoryStore = createInitialSampleData();
    }
    return memoryStore;
  }

  if (!memoryStore) {
    if (fs.existsSync(runtimeDbPath)) {
      try {
        const raw = fs.readFileSync(runtimeDbPath, 'utf-8');
        memoryStore = JSON.parse(raw);
      } catch {
        memoryStore = createInitialSampleData();
        saveStore(memoryStore);
      }
    } else {
      memoryStore = createInitialSampleData();
      saveStore(memoryStore);
    }
  }
  return memoryStore;
};

export const saveStore = (store = memoryStore) => {
  memoryStore = store;
  if (process.env.NODE_ENV !== 'test') {
    fs.writeFileSync(runtimeDbPath, JSON.stringify(store, null, 2), 'utf-8');
  }
  return memoryStore;
};

export const resetStore = () => {
  memoryStore = createInitialSampleData();
  saveStore(memoryStore);
  return memoryStore;
};

// Helper population utilities so API output matches nested frontend contracts
export const populateWorker = (worker, store = getStore()) => {
  if (!worker) return null;
  const user = sanitizeUser(store.users.find((u) => u._id === worker.user));
  const society = worker.cooperativeSociety
    ? store.societies.find((s) => s._id === worker.cooperativeSociety) || null
    : null;
  const categories = (worker.categories || [])
    .map((cid) => store.categories.find((c) => c._id === cid))
    .filter(Boolean);

  return {
    ...worker,
    user,
    cooperativeSociety: society
      ? {
          _id: society._id,
          name: society.name,
          location: society.location,
          contactEmail: society.contactEmail,
          contactPhone: society.contactPhone,
          verificationStatus: society.verificationStatus,
        }
      : null,
    categories,
  };
};

export const populateBooking = (booking, store = getStore()) => {
  if (!booking) return null;
  const customer = sanitizeUser(store.users.find((u) => u._id === booking.customer));
  const workerRaw = store.workerProfiles.find((w) => w._id === booking.worker);
  const worker = workerRaw ? populateWorker(workerRaw, store) : null;
  const society = booking.cooperativeSociety
    ? store.societies.find((s) => s._id === booking.cooperativeSociety)
    : null;

  return {
    ...booking,
    customer,
    worker,
    cooperativeSociety: society ? { _id: society._id, name: society.name } : null,
  };
};

export const populateReview = (review, store = getStore()) => {
  if (!review) return null;
  const customer = sanitizeUser(store.users.find((u) => u._id === review.customer));
  const booking = store.bookings.find((b) => b._id === review.booking);
  return {
    ...review,
    customer,
    booking: booking
      ? {
          _id: booking._id,
          title: booking.title,
          categoryName: booking.categoryName,
          completedAt: booking.completedAt,
        }
      : review.booking,
  };
};

export const populateComplaint = (complaint, store = getStore()) => {
  if (!complaint) return null;
  const filedBy = sanitizeUser(store.users.find((u) => u._id === complaint.filedBy));
  const booking = complaint.booking
    ? store.bookings.find((b) => b._id === complaint.booking)
    : null;
  const againstWorkerRaw = complaint.againstWorker
    ? store.workerProfiles.find((w) => w._id === complaint.againstWorker)
    : null;

  return {
    ...complaint,
    filedBy,
    booking: booking
      ? {
          _id: booking._id,
          title: booking.title,
          categoryName: booking.categoryName,
          scheduledDate: booking.scheduledDate,
          status: booking.status,
        }
      : null,
    againstWorker: againstWorkerRaw ? populateWorker(againstWorkerRaw, store) : null,
  };
};
