import {
  Booking,
  Complaint,
  CooperativeSociety,
  NotificationItem,
  Review,
  ServiceCategory,
  ServiceRequest,
  User,
  WorkerProfile,
} from '../types';

export interface LocalDatabase {
  users: Array<User & { _id: string; password: string }>;
  workerProfiles: Array<Omit<WorkerProfile, 'user' | 'cooperativeSociety'> & { user: string; cooperativeSociety: string | null }>;
  societies: CooperativeSociety[];
  categories: ServiceCategory[];
  serviceRequests: ServiceRequest[];
  bookings: Array<Omit<Booking, 'customer' | 'worker' | 'cooperativeSociety'> & { customer: string; worker: string; cooperativeSociety: string | null }>;
  reviews: Array<Omit<Review, 'customer' | 'booking'> & { customer: string; booking: string }>;
  complaints: Array<Omit<Complaint, 'filedBy' | 'booking' | 'againstWorker'> & { filedBy: string; booking: string | null; againstWorker: string | null }>;
  notifications: Array<NotificationItem & { recipient: string }>;
}

const monthsAgoISO = (m: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() - m);
  return d.toISOString();
};

const daysAheadISO = (days: number) => new Date(Date.now() + 86400000 * days).toISOString();

export const createInitialLocalDatabase = (): LocalDatabase => {
  const now = new Date().toISOString();

  return {
    categories: [
      { _id: 'cat_electrician', name: 'Electrician', slug: 'electrician', description: 'Wiring, circuit breakers, lighting installation, appliance diagnostics, and safety inspections.', icon: 'Zap', basePrice: 45, estimatedDurationHours: 2, isActive: true },
      { _id: 'cat_plumber', name: 'Plumber', slug: 'plumber', description: 'Leak repairs, pipe fitting, drain unclogging, water heater service, and fixture installation.', icon: 'Droplets', basePrice: 40, estimatedDurationHours: 2, isActive: true },
      { _id: 'cat_carpenter', name: 'Carpenter', slug: 'carpenter', description: 'Custom cabinetry, door alignment, furniture restoration, framing, and woodwork repairs.', icon: 'Hammer', basePrice: 42, estimatedDurationHours: 3, isActive: true },
      { _id: 'cat_painter', name: 'Painter', slug: 'painter', description: 'Interior & exterior wall painting, surface prep, waterproofing coats, and decorative finishes.', icon: 'Paintbrush', basePrice: 35, estimatedDurationHours: 4, isActive: true },
      { _id: 'cat_cleaner', name: 'Cleaner', slug: 'cleaner', description: 'Deep home sanitization, post-renovation cleanup, kitchen & bath detailing, and eco cleaning.', icon: 'Sparkles', basePrice: 30, estimatedDurationHours: 3, isActive: true },
      { _id: 'cat_home_repair', name: 'Home Repair', slug: 'home-repair', description: 'Drywall patching, tiling, lock replacement, weatherproofing, and general handyman maintenance.', icon: 'Wrench', basePrice: 38, estimatedDurationHours: 2, isActive: true },
      { _id: 'cat_gardening', name: 'Gardening', slug: 'gardening', description: 'Lawn care, tree pruning, seasonal planting, irrigation maintenance, and organic landscaping.', icon: 'Sprout', basePrice: 32, estimatedDurationHours: 2.5, isActive: true },
      { _id: 'cat_other', name: 'Other Household Services', slug: 'other-household-services', description: 'Appliance mounting, smart-home setup, furniture assembly, and community maintenance tasks.', icon: 'Home', basePrice: 30, estimatedDurationHours: 2, isActive: true },
    ],
    users: [
      { id: 'usr_admin_1', _id: 'usr_admin_1', name: 'Elena Vance [Demo Admin]', email: 'admin@cooperativeconnect.com', password: 'Password@123', role: 'admin', phone: '+1-555-0100', avatarUrl: '', location: { city: 'Austin', area: 'Downtown' }, isActive: true, createdAt: monthsAgoISO(4) },
      { id: 'usr_soc_1', _id: 'usr_soc_1', name: 'Metro Skilled Artisans Co-op [Demo]', email: 'society@cooperativeconnect.com', password: 'Password@123', role: 'society', phone: '+1-555-0201', avatarUrl: '', location: { city: 'Austin', area: 'North Loop' }, isActive: true, createdAt: monthsAgoISO(4) },
      { id: 'usr_soc_2', _id: 'usr_soc_2', name: 'GreenValley Community Guild [Demo]', email: 'greenvalley@cooperativeconnect.com', password: 'Password@123', role: 'society', phone: '+1-555-0202', avatarUrl: '', location: { city: 'Seattle', area: 'Ballard' }, isActive: true, createdAt: monthsAgoISO(4) },
      { id: 'usr_cust_1', _id: 'usr_cust_1', name: 'Maya Lin [Demo Customer]', email: 'customer@cooperativeconnect.com', password: 'Password@123', role: 'customer', phone: '+1-555-0301', avatarUrl: '', location: { city: 'Austin', area: 'North Loop', address: '712 Duval St' }, isActive: true, createdAt: monthsAgoISO(4) },
      { id: 'usr_cust_2', _id: 'usr_cust_2', name: 'David Okafor [Demo]', email: 'david.customer@cooperativeconnect.com', password: 'Password@123', role: 'customer', phone: '+1-555-0302', avatarUrl: '', location: { city: 'Austin', area: 'South Congress' }, isActive: true, createdAt: monthsAgoISO(3) },
      { id: 'usr_cust_3', _id: 'usr_cust_3', name: 'Sophia Patel [Demo]', email: 'sophia.customer@cooperativeconnect.com', password: 'Password@123', role: 'customer', phone: '+1-555-0303', avatarUrl: '', location: { city: 'Seattle', area: 'Ballard' }, isActive: true, createdAt: monthsAgoISO(2) },
      { id: 'usr_wrk_1', _id: 'usr_wrk_1', name: 'Marcus Rivera [Demo Worker]', email: 'worker@cooperativeconnect.com', password: 'Password@123', role: 'worker', phone: '+1-555-0401', avatarUrl: '', location: { city: 'Austin', area: 'North Loop' }, isActive: true, createdAt: monthsAgoISO(4) },
      { id: 'usr_wrk_2', _id: 'usr_wrk_2', name: 'Priya Nair [Demo]', email: 'priya.worker@cooperativeconnect.com', password: 'Password@123', role: 'worker', phone: '+1-555-0402', avatarUrl: '', location: { city: 'Austin', area: 'Downtown' }, isActive: true, createdAt: monthsAgoISO(4) },
      { id: 'usr_wrk_3', _id: 'usr_wrk_3', name: 'Samuel Brooks [Demo]', email: 'samuel.worker@cooperativeconnect.com', password: 'Password@123', role: 'worker', phone: '+1-555-0403', avatarUrl: '', location: { city: 'Austin', area: 'South Congress' }, isActive: true, createdAt: monthsAgoISO(3) },
      { id: 'usr_wrk_4', _id: 'usr_wrk_4', name: 'Aisha Mohammed [Demo]', email: 'aisha.worker@cooperativeconnect.com', password: 'Password@123', role: 'worker', phone: '+1-555-0404', avatarUrl: '', location: { city: 'Austin', area: 'East Austin' }, isActive: true, createdAt: monthsAgoISO(3) },
      { id: 'usr_wrk_5', _id: 'usr_wrk_5', name: 'Liam Gallagher [Demo]', email: 'liam.worker@cooperativeconnect.com', password: 'Password@123', role: 'worker', phone: '+1-555-0405', avatarUrl: '', location: { city: 'Seattle', area: 'Ballard' }, isActive: true, createdAt: monthsAgoISO(3) },
      { id: 'usr_wrk_6', _id: 'usr_wrk_6', name: 'Noah Kim [Pending Demo Worker]', email: 'noah.pending@cooperativeconnect.com', password: 'Password@123', role: 'worker', phone: '+1-555-0406', avatarUrl: '', location: { city: 'Austin', area: 'North Loop' }, isActive: true, createdAt: monthsAgoISO(1) },
    ],
    societies: [
      {
        _id: 'soc_1',
        user: 'usr_soc_1',
        name: 'Metro Skilled Artisans Cooperative',
        registrationNumber: 'COOP-TX-2024-081',
        description: 'Worker-owned cooperative uniting certified electricians, plumbers, and home repair specialists in Austin.',
        location: { city: 'Austin', area: 'North Loop', address: '420 Cooperative Way, Austin, TX' },
        contactEmail: 'society@cooperativeconnect.com',
        contactPhone: '+1-555-0201',
        serviceAreas: ['North Loop', 'Downtown', 'South Congress', 'East Austin'],
        specialties: ['Electrician', 'Plumber', 'Home Repair', 'Carpenter'],
        verificationStatus: 'verified',
        teams: [{ _id: 'team_1', name: 'North Austin Rapid Electrical & Plumbing Unit', category: 'Electrician & Plumber', leadWorker: 'wrk_1', members: ['wrk_1', 'wrk_2', 'wrk_4'] }],
      },
      {
        _id: 'soc_2',
        user: 'usr_soc_2',
        name: 'GreenValley Eco & Home Cooperative',
        registrationNumber: 'COOP-WA-2024-114',
        description: 'Sustainable home maintenance, eco-cleaning, painting, and urban gardening cooperative in Seattle.',
        location: { city: 'Seattle', area: 'Ballard', address: '118 Market St, Seattle, WA' },
        contactEmail: 'greenvalley@cooperativeconnect.com',
        contactPhone: '+1-555-0202',
        serviceAreas: ['Ballard', 'Capitol Hill', 'Fremont'],
        specialties: ['Cleaner', 'Gardening', 'Painter', 'Other Household Services'],
        verificationStatus: 'verified',
        teams: [],
      },
    ],
    workerProfiles: [
      { _id: 'wrk_1', user: 'usr_wrk_1', cooperativeSociety: 'soc_1', skills: ['Electrician', 'Home Repair', 'Smart Home Setup'], bio: 'Licensed master electrician with 8 years in residential diagnostics, panel upgrades, and safe home wiring.', experienceYears: 8, hourlyRate: 48, location: { city: 'Austin', area: 'North Loop', address: '305 E 53rd St' }, availability: 'available', availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], verificationStatus: 'verified', documents: [{ _id: 'doc_1', name: 'Master Electrician License', documentType: 'skill_certificate', status: 'verified', uploadedAt: monthsAgoISO(4) }], ratingAverage: 4.9, totalReviews: 1, completedJobs: 18, activeJobsCount: 0, totalEarnings: 1920 },
      { _id: 'wrk_2', user: 'usr_wrk_2', cooperativeSociety: 'soc_1', skills: ['Plumber', 'Home Repair'], bio: 'Certified residential plumber specializing in eco-efficient fixtures, leak repair, and tankless water heaters.', experienceYears: 6, hourlyRate: 44, location: { city: 'Austin', area: 'Downtown', address: '800 Congress Ave' }, availability: 'available', availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], verificationStatus: 'verified', documents: [{ _id: 'doc_2', name: 'State Plumbing Certification', documentType: 'skill_certificate', status: 'verified', uploadedAt: monthsAgoISO(4) }], ratingAverage: 5.0, totalReviews: 1, completedJobs: 14, activeJobsCount: 1, totalEarnings: 1450 },
      { _id: 'wrk_3', user: 'usr_wrk_3', cooperativeSociety: 'soc_1', skills: ['Carpenter', 'Home Repair', 'Painter'], bio: 'Fine carpenter and home repair craftsperson focused on durable cabinetry, doors, and interior woodwork.', experienceYears: 10, hourlyRate: 45, location: { city: 'Austin', area: 'South Congress', address: '1900 S 1st St' }, availability: 'available', availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], verificationStatus: 'verified', documents: [{ _id: 'doc_3', name: 'Guild Carpentry Diploma', documentType: 'cooperative_membership', status: 'verified', uploadedAt: monthsAgoISO(3) }], ratingAverage: 5.0, totalReviews: 1, completedJobs: 22, activeJobsCount: 0, totalEarnings: 2340 },
      { _id: 'wrk_4', user: 'usr_wrk_4', cooperativeSociety: 'soc_1', skills: ['Electrician', 'Other Household Services'], bio: 'Residential electrical specialist and smart thermostat/EV charger installer committed to transparent pricing.', experienceYears: 4, hourlyRate: 42, location: { city: 'Austin', area: 'East Austin', address: '1405 E Cesar Chavez St' }, availability: 'available', availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], verificationStatus: 'verified', documents: [{ _id: 'doc_4', name: 'Electrical Journeyman Card', documentType: 'skill_certificate', status: 'verified', uploadedAt: monthsAgoISO(3) }], ratingAverage: 4.6, totalReviews: 0, completedJobs: 6, activeJobsCount: 0, totalEarnings: 620 },
      { _id: 'wrk_5', user: 'usr_wrk_5', cooperativeSociety: 'soc_2', skills: ['Gardening', 'Cleaner', 'Painter'], bio: 'Organic garden designer, pressure washer, and eco-friendly exterior/interior painter in Seattle.', experienceYears: 7, hourlyRate: 38, location: { city: 'Seattle', area: 'Ballard', address: '5412 Ballard Ave NW' }, availability: 'available', availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], verificationStatus: 'verified', documents: [{ _id: 'doc_5', name: 'Eco-Landscaping Certificate', documentType: 'skill_certificate', status: 'verified', uploadedAt: monthsAgoISO(3) }], ratingAverage: 5.0, totalReviews: 1, completedJobs: 15, activeJobsCount: 0, totalEarnings: 1520 },
      { _id: 'wrk_6', user: 'usr_wrk_6', cooperativeSociety: 'soc_1', skills: ['Plumber', 'Cleaner'], bio: 'Newly enrolled cooperative technician awaiting final document verification.', experienceYears: 3, hourlyRate: 35, location: { city: 'Austin', area: 'North Loop', address: '502 E 51st St' }, availability: 'available', availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], verificationStatus: 'pending', documents: [{ _id: 'doc_6', name: 'National ID & Plumbing Trade Cert', documentType: 'national_id', status: 'pending', uploadedAt: monthsAgoISO(1) }], ratingAverage: 0, totalReviews: 0, completedJobs: 0, activeJobsCount: 0, totalEarnings: 0 },
    ],
    serviceRequests: [
      { _id: 'req_1', customer: 'usr_cust_1', category: 'cat_electrician', categoryName: 'Electrician', title: 'Main Breaker Panel Diagnostic & Outlet Upgrade', description: 'Kitchen GFCI outlet trips under load; need inspection and replacement.', requiredSkills: ['Electrician'], location: { city: 'Austin', area: 'North Loop', address: '712 Duval St' }, preferredDate: monthsAgoISO(3), preferredTimeSlot: '09:00 AM - 11:00 AM', budget: 110, urgency: 'high', status: 'completed', createdAt: monthsAgoISO(3) },
      { _id: 'req_2', customer: 'usr_cust_2', category: 'cat_carpenter', categoryName: 'Carpenter', title: 'Kitchen Cabinet Hinge & Door Alignment', description: 'Three pantry doors are misaligned and need soft-close hinge replacement.', requiredSkills: ['Carpenter', 'Home Repair'], location: { city: 'Austin', area: 'South Congress', address: '1504 S Congress Ave' }, preferredDate: monthsAgoISO(2), preferredTimeSlot: '01:00 PM - 03:00 PM', budget: 95, urgency: 'normal', status: 'completed', createdAt: monthsAgoISO(2) },
      { _id: 'req_3', customer: 'usr_cust_1', category: 'cat_plumber', categoryName: 'Plumber', title: 'Bathroom Sink P-Trap Leak Repair', description: 'Slow drip under guest bathroom vanity.', requiredSkills: ['Plumber'], location: { city: 'Austin', area: 'North Loop', address: '712 Duval St' }, preferredDate: monthsAgoISO(2), preferredTimeSlot: '11:00 AM - 01:00 PM', budget: 88, urgency: 'normal', status: 'completed', createdAt: monthsAgoISO(2) },
      { _id: 'req_4', customer: 'usr_cust_3', category: 'cat_gardening', categoryName: 'Gardening', title: 'Front Yard Pruning & Mulch Refresh', description: 'Prune shrubs and lay organic bark mulch along front walkway.', requiredSkills: ['Gardening'], location: { city: 'Seattle', area: 'Ballard', address: '2201 NW 58th St' }, preferredDate: monthsAgoISO(1), preferredTimeSlot: '10:00 AM - 12:30 PM', budget: 85, urgency: 'low', status: 'completed', createdAt: monthsAgoISO(1) },
      { _id: 'req_5', customer: 'usr_cust_1', category: 'cat_electrician', categoryName: 'Electrician', title: 'Ceiling Fan & Dimmer Switch Installation', description: 'Install two ceiling fans in bedrooms with wall dimmer switches.', requiredSkills: ['Electrician'], location: { city: 'Austin', area: 'North Loop', address: '712 Duval St' }, preferredDate: monthsAgoISO(1), preferredTimeSlot: '02:00 PM - 04:00 PM', budget: 140, urgency: 'normal', status: 'booked', createdAt: monthsAgoISO(1) },
      { _id: 'req_6', customer: 'usr_cust_2', category: 'cat_plumber', categoryName: 'Plumber', title: 'Water Heater Flush & Valve Check', description: 'Annual maintenance flush and pressure relief valve inspection.', requiredSkills: ['Plumber'], location: { city: 'Austin', area: 'South Congress', address: '1504 S Congress Ave' }, preferredDate: daysAheadISO(2), preferredTimeSlot: '10:00 AM - 12:00 PM', budget: 90, urgency: 'normal', status: 'open', createdAt: now },
      { _id: 'req_7', customer: 'usr_cust_1', category: 'cat_electrician', categoryName: 'Electrician', title: 'Outdoor Porch Security Lighting Setup', description: 'Install motion-sensor LED floodlights at rear patio.', requiredSkills: ['Electrician', 'Home Repair'], location: { city: 'Austin', area: 'North Loop', address: '712 Duval St' }, preferredDate: daysAheadISO(3), preferredTimeSlot: '03:00 PM - 05:00 PM', budget: 120, urgency: 'normal', status: 'open', createdAt: now },
    ],
    bookings: [
      { _id: 'bkg_1', serviceRequest: 'req_1', customer: 'usr_cust_1', worker: 'wrk_1', workerUser: 'usr_wrk_1', cooperativeSociety: 'soc_1', categoryName: 'Electrician', title: 'Main Breaker Panel Diagnostic & Outlet Upgrade', description: 'Replaced faulty GFCI outlet and balanced kitchen circuit.', scheduledDate: monthsAgoISO(3), scheduledTimeSlot: '09:00 AM - 11:00 AM', location: { city: 'Austin', area: 'North Loop', address: '712 Duval St, Austin, TX' }, price: 110, status: 'completed', allocationMethod: 'ai_match', matchScore: 96, completedAt: monthsAgoISO(3), isReviewed: true, createdAt: monthsAgoISO(3) },
      { _id: 'bkg_2', serviceRequest: 'req_2', customer: 'usr_cust_2', worker: 'wrk_3', workerUser: 'usr_wrk_3', cooperativeSociety: 'soc_1', categoryName: 'Carpenter', title: 'Kitchen Cabinet Hinge & Door Alignment', description: 'Installed 6 soft-close hinges and leveled pantry doors.', scheduledDate: monthsAgoISO(2), scheduledTimeSlot: '01:00 PM - 03:00 PM', location: { city: 'Austin', area: 'South Congress', address: '1504 S Congress Ave, Austin, TX' }, price: 95, status: 'completed', allocationMethod: 'ai_match', matchScore: 94, completedAt: monthsAgoISO(2), isReviewed: true, createdAt: monthsAgoISO(2) },
      { _id: 'bkg_3', serviceRequest: 'req_3', customer: 'usr_cust_1', worker: 'wrk_2', workerUser: 'usr_wrk_2', cooperativeSociety: 'soc_1', categoryName: 'Plumber', title: 'Bathroom Sink P-Trap Leak Repair', description: 'Replaced worn gasket and P-trap assembly.', scheduledDate: monthsAgoISO(2), scheduledTimeSlot: '11:00 AM - 01:00 PM', location: { city: 'Austin', area: 'North Loop', address: '712 Duval St, Austin, TX' }, price: 88, status: 'completed', allocationMethod: 'cooperative_fair_assign', matchScore: 91, completedAt: monthsAgoISO(2), isReviewed: true, createdAt: monthsAgoISO(2) },
      { _id: 'bkg_4', serviceRequest: 'req_4', customer: 'usr_cust_3', worker: 'wrk_5', workerUser: 'usr_wrk_5', cooperativeSociety: 'soc_2', categoryName: 'Gardening', title: 'Front Yard Pruning & Mulch Refresh', description: 'Pruned hedges and spread organic cedar mulch.', scheduledDate: monthsAgoISO(1), scheduledTimeSlot: '10:00 AM - 12:30 PM', location: { city: 'Seattle', area: 'Ballard', address: '2201 NW 58th St, Seattle, WA' }, price: 85, status: 'completed', allocationMethod: 'direct_search', matchScore: null, completedAt: monthsAgoISO(1), isReviewed: true, createdAt: monthsAgoISO(1) },
      { _id: 'bkg_5', serviceRequest: null, customer: 'usr_cust_1', worker: 'wrk_1', workerUser: 'usr_wrk_1', cooperativeSociety: 'soc_1', categoryName: 'Home Repair', title: 'Smart Doorbell & Chime Installation', description: 'Wired smart doorbell transformer and synced chime.', scheduledDate: monthsAgoISO(1), scheduledTimeSlot: '04:00 PM - 05:30 PM', location: { city: 'Austin', area: 'North Loop', address: '712 Duval St, Austin, TX' }, price: 75, status: 'completed', allocationMethod: 'ai_match', matchScore: 95, completedAt: monthsAgoISO(1), isReviewed: false, createdAt: monthsAgoISO(1) },
      { _id: 'bkg_6', serviceRequest: 'req_5', customer: 'usr_cust_1', worker: 'wrk_1', workerUser: 'usr_wrk_1', cooperativeSociety: 'soc_1', categoryName: 'Electrician', title: 'Ceiling Fan & Dimmer Switch Installation', description: 'Install two ceiling fans in bedrooms with wall dimmer switches.', scheduledDate: daysAheadISO(1), scheduledTimeSlot: '02:00 PM - 04:00 PM', location: { city: 'Austin', area: 'North Loop', address: '712 Duval St, Austin, TX' }, price: 140, status: 'pending', allocationMethod: 'ai_match', matchScore: 97, completedAt: null, isReviewed: false, createdAt: now },
      { _id: 'bkg_7', serviceRequest: null, customer: 'usr_cust_2', worker: 'wrk_2', workerUser: 'usr_wrk_2', cooperativeSociety: 'soc_1', categoryName: 'Plumber', title: 'Kitchen Faucet Replacement', description: 'Swap older pull-out faucet with customer-supplied mixer.', scheduledDate: daysAheadISO(2), scheduledTimeSlot: '11:00 AM - 01:00 PM', location: { city: 'Austin', area: 'South Congress', address: '1504 S Congress Ave, Austin, TX' }, price: 92, status: 'confirmed', allocationMethod: 'direct_search', matchScore: null, completedAt: null, isReviewed: false, createdAt: now },
    ],
    reviews: [
      { _id: 'rev_1', booking: 'bkg_1', customer: 'usr_cust_1', worker: 'wrk_1', rating: 5, comment: 'Marcus arrived right on time, explained the breaker issue clearly, and fixed our GFCI outlet safely.', workerResponse: 'Thank you Maya! Glad your kitchen circuit is running safely.', createdAt: monthsAgoISO(3) },
      { _id: 'rev_2', booking: 'bkg_2', customer: 'usr_cust_2', worker: 'wrk_3', rating: 5, comment: 'Super clean carpentry work! Doors close silently now and pricing matched the cooperative quote.', createdAt: monthsAgoISO(2) },
      { _id: 'rev_3', booking: 'bkg_3', customer: 'usr_cust_1', worker: 'wrk_2', rating: 5, comment: 'Priya solved the leak in under an hour and left the area spotless.', createdAt: monthsAgoISO(2) },
      { _id: 'rev_4', booking: 'bkg_4', customer: 'usr_cust_3', worker: 'wrk_5', rating: 5, comment: 'Liam transformed our front yard with organic mulch and tidy pruning.', createdAt: monthsAgoISO(1) },
    ],
    complaints: [
      { _id: 'cmp_1', booking: 'bkg_2', filedBy: 'usr_cust_2', againstWorker: 'wrk_3', category: 'delay', subject: 'Arrival shifted by 25 minutes due to traffic', description: 'Worker communicated ahead of time, logging for cooperative schedule tracking.', priority: 'low', status: 'resolved', adminNotes: 'Reviewed with cooperative coordinator; communication was proactive and issue closed.', createdAt: monthsAgoISO(2) },
      { _id: 'cmp_2', booking: null, filedBy: 'usr_cust_1', againstWorker: null, category: 'platform', subject: 'Requesting evening weekend slots for emergency plumbing', description: 'Would love to see more after-6 PM slots on Saturdays in North Loop.', priority: 'medium', status: 'open', adminNotes: '', createdAt: monthsAgoISO(1) },
    ],
    notifications: [
      { _id: 'ntf_1', recipient: 'usr_wrk_1', type: 'booking_request', title: 'New AI-Matched Booking Request', message: 'Maya Lin requested "Ceiling Fan & Dimmer Switch Installation" (97% compatibility score).', isRead: false, createdAt: now },
      { _id: 'ntf_2', recipient: 'usr_cust_1', type: 'booking_completed', title: 'Rate Your Completed Service', message: '"Smart Doorbell & Chime Installation" was completed. Share your feedback!', isRead: false, createdAt: now },
      { _id: 'ntf_3', recipient: 'usr_soc_1', type: 'verification_updated', title: 'Pending Worker Application', message: 'Noah Kim uploaded verification documents and is awaiting cooperative review.', isRead: false, createdAt: now },
    ],
  };
};
