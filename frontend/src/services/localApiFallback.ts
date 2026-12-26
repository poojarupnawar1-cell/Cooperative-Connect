import { createInitialLocalDatabase, LocalDatabase } from '../data/sampleLocalData';
import { Booking, Complaint, ForecastReport, ServiceRequest, User, WorkerMatchResult, WorkerProfile } from '../types';

const STORAGE_KEY = 'cc_local_database_v1';

const getDb = (): LocalDatabase => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as LocalDatabase;
  } catch {
    // ignore corrupted storage
  }
  const initial = createInitialLocalDatabase();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
};

const saveDb = (db: LocalDatabase) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
};

const uid = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`;

const sanitizeUser = (u: LocalDatabase['users'][number] | undefined): User | undefined => {
  if (!u) return undefined;
  const { password: _, ...rest } = u;
  return rest;
};

const populateWorker = (w: LocalDatabase['workerProfiles'][number], db: LocalDatabase): WorkerProfile => ({
  ...w,
  user: sanitizeUser(db.users.find((u) => u._id === w.user))!,
  cooperativeSociety: w.cooperativeSociety ? db.societies.find((s) => s._id === w.cooperativeSociety) || null : null,
});

const populateBooking = (b: LocalDatabase['bookings'][number], db: LocalDatabase) => {
  const w = db.workerProfiles.find((x) => x._id === b.worker);
  return {
    ...b,
    customer: sanitizeUser(db.users.find((u) => u._id === b.customer)),
    worker: w ? populateWorker(w, db) : null,
    cooperativeSociety: b.cooperativeSociety ? db.societies.find((s) => s._id === b.cooperativeSociety) || null : null,
  };
};

const getCurrentUser = (db: LocalDatabase) => {
  const token = localStorage.getItem('cc_token') || '';
  if (!token.startsWith('local:')) return null;
  const userId = token.replace('local:', '');
  return db.users.find((u) => u._id === userId) || null;
};

const buildForecast = (db: LocalDatabase): ForecastReport => {
  const events = [
    ...db.serviceRequests.map((r) => ({ category: r.categoryName, city: r.location.city || 'Austin', date: new Date(r.preferredDate || r.createdAt), value: r.budget })),
    ...db.bookings.filter((b) => !b.serviceRequest).map((b) => ({ category: b.categoryName, city: b.location.city || 'Austin', date: new Date(b.scheduledDate || b.createdAt), value: b.price })),
  ];
  const total = events.length;
  if (total < 5) {
    return { sufficientData: false, totalHistoricalRecords: total, minimumRequired: 5, message: 'Insufficient historical service data.', popularCategories: [], monthlyDemand: [], highDemandLocations: [], nextMonthProjection: null, planningSuggestions: [] };
  }
  const catMap = new Map<string, { count: number; val: number }>();
  const monthMap = new Map<string, { requests: number; revenuePotential: number }>();
  const locMap = new Map<string, { count: number; cats: Record<string, number> }>();
  for (const ev of events) {
    const c = catMap.get(ev.category) || { count: 0, val: 0 };
    c.count += 1; c.val += ev.value; catMap.set(ev.category, c);
    const ym = `${ev.date.getFullYear()}-${String(ev.date.getMonth() + 1).padStart(2, '0')}`;
    const m = monthMap.get(ym) || { requests: 0, revenuePotential: 0 };
    m.requests += 1; m.revenuePotential += ev.value; monthMap.set(ym, m);
    const l = locMap.get(ev.city) || { count: 0, cats: {} };
    l.count += 1; l.cats[ev.category] = (l.cats[ev.category] || 0) + 1; locMap.set(ev.city, l);
  }
  const popularCategories = Array.from(catMap.entries()).map(([category, v]) => ({
    category, requestsCount: v.count, sharePercent: Number(((v.count / total) * 100).toFixed(1)), avgValue: Number((v.val / v.count).toFixed(2)),
  })).sort((a, b) => b.requestsCount - a.requestsCount);

  const monthlyDemand = Array.from(monthMap.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([month, v], idx, arr) => {
    const slice = arr.slice(Math.max(0, idx - 2), idx + 1);
    const avg = slice.reduce((s, x) => s + x[1].requests, 0) / slice.length;
    return { month, ...v, movingAverage: Number(avg.toFixed(1)) };
  });

  const verified = db.workerProfiles.filter((w) => w.verificationStatus === 'verified');
  const highDemandLocations = Array.from(locMap.entries()).map(([city, v]) => {
    const cw = verified.filter((w) => (w.location.city || '').toLowerCase() === city.toLowerCase());
    return {
      city, requestsCount: v.count, verifiedWorkers: cw.length, availableWorkers: cw.filter((w) => w.availability === 'available').length,
      demandSupplyRatio: cw.length > 0 ? Number((v.count / cw.length).toFixed(2)) : v.count,
      topCategory: Object.entries(v.cats).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A',
    };
  });

  return {
    sufficientData: true,
    totalHistoricalRecords: total,
    minimumRequired: 5,
    popularCategories,
    monthlyDemand,
    highDemandLocations,
    nextMonthProjection: monthlyDemand.length >= 2 ? { month: 'Next Month', projectedRequests: Math.max(1, Math.round(monthlyDemand[monthlyDemand.length - 1].movingAverage)), trendDirection: 'stable', changePercent: 0 } : null,
    planningSuggestions: [{ priority: 'low', category: 'LocalStorage Sample Engine', message: 'Demand forecast computed directly from local sample JSON & browser LocalStorage records.' }],
  };
};

export const handleLocalApiFallback = async (method: string, rawUrl: string, body: Record<string, unknown> = {}) => {
  const db = getDb();
  const [pathOnly, queryStr] = rawUrl.split('?');
  const path = pathOnly.replace(/^\/api/, '');
  const params = new URLSearchParams(queryStr || '');
  const upper = method.toUpperCase();
  const me = getCurrentUser(db);

  if (path === '/admin/public-stats' && upper === 'GET') {
    return {
      success: true,
      stats: {
        verifiedWorkers: db.workerProfiles.filter((w) => w.verificationStatus === 'verified').length,
        totalCustomers: db.users.filter((u) => u.role === 'customer').length,
        totalSocieties: db.societies.length,
        completedJobs: db.bookings.filter((b) => b.status === 'completed').length,
      },
      categories: db.categories,
    };
  }

  if (path === '/categories' && upper === 'GET') return { success: true, categories: db.categories };
  if (path === '/societies' && upper === 'GET') return { success: true, societies: db.societies };

  if (path === '/auth/login' && upper === 'POST') {
    const email = String(body.email || '').toLowerCase().trim();
    const u = db.users.find((x) => x.email.toLowerCase() === email && x.password === body.password);
    if (!u) throw new Error('Invalid email or password.');
    if (body.expectedRole && u.role !== body.expectedRole) throw new Error(`This portal is restricted to ${body.expectedRole} accounts.`);
    return { success: true, token: `local:${u._id}`, user: sanitizeUser(u) };
  }

  if (path === '/auth/register' && upper === 'POST') {
    const email = String(body.email || '').toLowerCase().trim();
    if (db.users.some((x) => x.email.toLowerCase() === email)) throw new Error('Email already exists.');
    const role = (body.role as User['role']) || 'customer';
    const id = uid('usr');
    const newUser = {
      id, _id: id, name: String(body.name), email, password: String(body.password), role,
      phone: String(body.phone || ''), avatarUrl: '', location: (body.location as User['location']) || {}, isActive: true, createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    if (role === 'worker') {
      db.workerProfiles.push({
        _id: uid('wrk'), user: id, cooperativeSociety: (body.cooperativeSocietyId as string) || null,
        skills: (body.skills as string[]) || [], bio: '', experienceYears: Number(body.experienceYears) || 0,
        hourlyRate: Number(body.hourlyRate) || 25, location: newUser.location || {}, availability: 'available',
        availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], verificationStatus: 'pending', documents: [],
        ratingAverage: 0, totalReviews: 0, completedJobs: 0, activeJobsCount: 0, totalEarnings: 0,
      });
    } else if (role === 'society') {
      db.societies.push({
        _id: uid('soc'), user: id, name: String(body.societyName || newUser.name),
        registrationNumber: String(body.registrationNumber || uid('COOP')), description: '',
        location: newUser.location || {}, contactEmail: email, contactPhone: newUser.phone || '',
        serviceAreas: [], specialties: [], verificationStatus: 'verified', teams: [],
      });
    }
    saveDb(db);
    return { success: true, token: `local:${id}`, user: sanitizeUser(newUser) };
  }

  if (path === '/auth/me' && upper === 'GET') {
    if (!me) throw new Error('Not authorized.');
    return { success: true, user: sanitizeUser(me), profile: null };
  }

  if (path === '/notifications' && upper === 'GET') {
    const list = me ? db.notifications.filter((n) => n.recipient === me._id) : [];
    return { success: true, notifications: list, unreadCount: list.filter((n) => !n.isRead).length };
  }

  if (path === '/workers' && upper === 'GET') {
    let list = db.workerProfiles.filter((w) => w.verificationStatus === 'verified').map((w) => populateWorker(w, db));
    const skill = params.get('skill')?.toLowerCase();
    const city = params.get('city')?.toLowerCase();
    const search = params.get('search')?.toLowerCase();
    const minRating = Number(params.get('minRating') || 0);
    if (skill) list = list.filter((w) => w.skills.some((s) => s.toLowerCase().includes(skill)));
    if (city) list = list.filter((w) => (w.location.city || '').toLowerCase().includes(city));
    if (minRating) list = list.filter((w) => w.ratingAverage >= minRating);
    if (search) list = list.filter((w) => w.user.name.toLowerCase().includes(search) || w.skills.some((s) => s.toLowerCase().includes(search)));
    return { success: true, workers: list };
  }

  if (path.startsWith('/workers/') && path !== '/workers/me/dashboard' && upper === 'GET') {
    const wid = path.split('/')[2];
    const w = db.workerProfiles.find((x) => x._id === wid);
    if (!w) throw new Error('Worker not found');
    const reviews = db.reviews.filter((r) => r.worker === wid).map((r) => ({ ...r, customer: sanitizeUser(db.users.find((u) => u._id === r.customer)) }));
    return { success: true, worker: populateWorker(w, db), reviews };
  }

  if (path === '/customers/me/dashboard' && upper === 'GET' && me) {
    const bookings = db.bookings.filter((b) => b.customer === me._id).map((b) => populateBooking(b, db));
    const serviceRequests = db.serviceRequests.filter((r) => r.customer === me._id);
    return {
      success: true,
      bookings,
      serviceRequests,
      stats: {
        totalBookings: bookings.length,
        activeBookings: bookings.filter((b) => ['pending', 'accepted', 'confirmed', 'in_progress'].includes(b.status)).length,
        completedBookings: bookings.filter((b) => b.status === 'completed').length,
        totalRequests: serviceRequests.length,
      },
    };
  }

  if (path === '/service-requests' && upper === 'POST' && me) {
    const cat = db.categories.find((c) => c._id === body.categoryId) || db.categories[0];
    const reqObj: ServiceRequest = {
      _id: uid('req'), customer: me._id, category: cat._id, categoryName: cat.name,
      title: String(body.title), description: String(body.description),
      requiredSkills: (body.requiredSkills as string[])?.length ? (body.requiredSkills as string[]) : [cat.name],
      location: body.location as ServiceRequest['location'], preferredDate: String(body.preferredDate),
      preferredTimeSlot: String(body.preferredTimeSlot), budget: Number(body.budget) || cat.basePrice,
      urgency: (body.urgency as ServiceRequest['urgency']) || 'normal', status: 'matched', createdAt: new Date().toISOString(),
    };
    const matches: WorkerMatchResult[] = db.workerProfiles
      .filter((w) => w.verificationStatus === 'verified' && w.availability !== 'offline')
      .map((w) => {
        const pw = populateWorker(w, db);
        const skillFit = pw.skills.some((s) => s.toLowerCase().includes(cat.name.toLowerCase())) ? 30 : 12;
        const locFit = (pw.location.city || '').toLowerCase() === (reqObj.location.city || '').toLowerCase() ? 20 : 8;
        const availFit = pw.availability === 'available' ? 20 : 8;
        const expFit = Math.min(10, pw.experienceYears);
        const rateFit = pw.totalReviews > 0 ? Number(((pw.ratingAverage / 5) * 10).toFixed(1)) : 6;
        const workFit = pw.activeJobsCount === 0 ? 10 : 6;
        return {
          worker: pw,
          score: Math.round(skillFit + locFit + availFit + expFit + rateFit + workFit),
          breakdown: { skillsScore: skillFit, locationScore: locFit, availabilityScore: availFit, experienceScore: expFit, ratingScore: rateFit, workloadScore: workFit },
          explanation: `Skill alignment in ${cat.name}, ${pw.location.city} location proximity, and ${pw.availability} status.`,
        };
      })
      .sort((a, b) => b.score - a.score);
    db.serviceRequests.unshift(reqObj);
    saveDb(db);
    return { success: true, message: `Found ${matches.length} compatible verified workers.`, serviceRequest: reqObj, matches };
  }

  if (path === '/bookings' && upper === 'POST' && me) {
    const w = db.workerProfiles.find((x) => x._id === body.workerId);
    if (!w) throw new Error('Worker not found.');
    const b = {
      _id: uid('bkg'), serviceRequest: (body.serviceRequestId as string) || null, customer: me._id, worker: w._id, workerUser: w.user,
      cooperativeSociety: w.cooperativeSociety, categoryName: String(body.categoryName || w.skills[0]),
      title: String(body.title), description: String(body.description || ''), scheduledDate: String(body.scheduledDate),
      scheduledTimeSlot: String(body.scheduledTimeSlot), location: body.location as Booking['location'],
      price: Number(body.price) || w.hourlyRate * 2, status: 'pending' as const,
      allocationMethod: (body.allocationMethod as Booking['allocationMethod']) || 'direct_search',
      matchScore: (body.matchScore as number) ?? null, completedAt: null, isReviewed: false, createdAt: new Date().toISOString(),
    };
    db.bookings.unshift(b);
    saveDb(db);
    return { success: true, booking: populateBooking(b, db) };
  }

  if (path.startsWith('/bookings/') && path.endsWith('/status') && upper === 'PATCH') {
    const bid = path.split('/')[2];
    const b = db.bookings.find((x) => x._id === bid);
    if (!b) throw new Error('Booking not found.');
    b.status = body.status as Booking['status'];
    if (b.status === 'completed') {
      b.completedAt = new Date().toISOString();
      const w = db.workerProfiles.find((x) => x._id === b.worker);
      if (w) { w.completedJobs += 1; w.totalEarnings += b.price; }
    }
    saveDb(db);
    return { success: true, booking: populateBooking(b, db) };
  }

  if (path === '/reviews' && upper === 'POST' && me) {
    const b = db.bookings.find((x) => x._id === body.bookingId);
    if (!b || b.status !== 'completed') throw new Error('Reviews are only allowed for completed bookings.');
    const r = { _id: uid('rev'), booking: b._id, customer: me._id, worker: b.worker, rating: Number(body.rating), comment: String(body.comment), createdAt: new Date().toISOString() };
    db.reviews.unshift(r);
    b.isReviewed = true;
    saveDb(db);
    return { success: true, review: r };
  }

  if (path === '/complaints' && upper === 'GET' && me) {
    const list = me.role === 'admin' ? db.complaints : db.complaints.filter((c) => c.filedBy === me._id);
    return { success: true, complaints: list.map((c) => ({ ...c, filedBy: sanitizeUser(db.users.find((u) => u._id === c.filedBy)) })) };
  }

  if (path === '/complaints' && upper === 'POST' && me) {
    const c = { _id: uid('cmp'), booking: (body.bookingId as string) || null, filedBy: me._id, againstWorker: null, category: String(body.category || 'service_quality'), subject: String(body.subject), description: String(body.description), priority: (body.priority as Complaint['priority']) || 'medium', status: 'open' as const, adminNotes: '', createdAt: new Date().toISOString() };
    db.complaints.unshift(c);
    saveDb(db);
    return { success: true, complaint: c };
  }

  if (path === '/workers/me/dashboard' && upper === 'GET' && me) {
    const w = db.workerProfiles.find((x) => x.user === me._id) || db.workerProfiles[0];
    const bookings = db.bookings.filter((b) => b.worker === w._id).map((b) => populateBooking(b, db));
    const reviews = db.reviews.filter((r) => r.worker === w._id).map((r) => ({ ...r, customer: sanitizeUser(db.users.find((u) => u._id === r.customer)) }));
    return {
      success: true, profile: populateWorker(w, db), bookings, reviews, monthlyEarnings: [{ month: 'Current', earnings: w.totalEarnings }],
      stats: { totalCompleted: w.completedJobs, pendingRequestsCount: bookings.filter((b) => b.status === 'pending').length, activeJobsCount: bookings.filter((b) => ['accepted', 'confirmed', 'in_progress'].includes(b.status)).length, totalEarnings: w.totalEarnings, ratingAverage: w.ratingAverage, totalReviews: w.totalReviews },
    };
  }

  if (path === '/societies/me/dashboard' && upper === 'GET' && me) {
    const soc = db.societies.find((s) => s.user === me._id) || db.societies[0];
    const workers = db.workerProfiles.filter((w) => w.cooperativeSociety === soc._id).map((w) => populateWorker(w, db));
    const bookings = db.bookings.filter((b) => b.cooperativeSociety === soc._id).map((b) => populateBooking(b, db));
    const openRequests = db.serviceRequests.filter((r) => ['open', 'matched'].includes(r.status));
    return {
      success: true, society: soc, workers, bookings, openRequests,
      serviceDemand: [{ category: 'Electrician', count: 2 }, { category: 'Plumber', count: 1 }],
      stats: { totalWorkers: workers.length, verifiedWorkers: workers.filter((w) => w.verificationStatus === 'verified').length, pendingVerifications: workers.filter((w) => w.verificationStatus === 'pending').length, availableWorkers: workers.filter((w) => w.availability === 'available').length, totalBookings: bookings.length, completedJobs: bookings.filter((b) => b.status === 'completed').length, pendingJobs: bookings.filter((b) => b.status !== 'completed').length, teamsCount: soc.teams?.length || 0 },
    };
  }

  if (path === '/admin/overview' && upper === 'GET') {
    const bookings = db.bookings.map((b) => populateBooking(b, db));
    const workers = db.workerProfiles.map((w) => populateWorker(w, db));
    const complaints = db.complaints.map((c) => ({ ...c, filedBy: sanitizeUser(db.users.find((u) => u._id === c.filedBy)) }));
    return {
      success: true,
      stats: {
        totalUsers: db.users.length, totalWorkers: workers.length, totalCustomers: db.users.filter((u) => u.role === 'customer').length,
        totalSocieties: db.societies.length, totalRequests: db.serviceRequests.length, totalBookings: bookings.length,
        completedJobs: bookings.filter((b) => b.status === 'completed').length, pendingJobs: bookings.filter((b) => b.status !== 'completed').length,
        totalRevenue: bookings.filter((b) => b.status === 'completed').reduce((s, b) => s + b.price, 0),
        openComplaints: complaints.filter((c) => c.status === 'open').length,
        verifiedWorkers: workers.filter((w) => w.verificationStatus === 'verified').length,
        pendingWorkerVerifications: workers.filter((w) => w.verificationStatus === 'pending').length,
      },
      monthlyStats: buildForecast(db).monthlyDemand.map((m) => ({ month: m.month, bookings: m.requests, revenue: m.revenuePotential })),
      categoryStats: buildForecast(db).popularCategories.map((c) => ({ name: c.category, count: c.requestsCount })),
      workers, users: db.users.map(sanitizeUser), bookings, complaints, categories: db.categories, societies: db.societies,
    };
  }

  if (path === '/admin/forecast' && upper === 'GET') {
    return { success: true, forecast: buildForecast(db) };
  }

  throw new Error('Backend server not reachable. Start with "npm run dev" for full server persistence.');
};
