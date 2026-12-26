import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import app from './app.js';
import { getStore } from './data/store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PORT = process.env.PORT || 5000;

const startServer = () => {
  const store = getStore();
  console.log(
    `Loaded sample JSON data store (${store.users.length} users, ${store.workerProfiles.length} workers, ${store.bookings.length} bookings)`
  );
  app.listen(PORT, () => {
    console.log(`CooperativeConnect API server running on http://localhost:${PORT} (no database required)`);
  });
};

startServer();
