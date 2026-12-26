import { resetStore } from './store.js';

const fresh = resetStore();
console.log('JSON sample data reset successfully:', {
  users: fresh.users.length,
  workers: fresh.workerProfiles.length,
  societies: fresh.societies.length,
  categories: fresh.categories.length,
  serviceRequests: fresh.serviceRequests.length,
  bookings: fresh.bookings.length,
});
