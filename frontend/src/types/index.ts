export type UserRole = 'customer' | 'worker' | 'society' | 'admin';

export interface LocationInfo {
  city?: string;
  area?: string;
  address?: string;
  coordinates?: {
    lat: number | null;
    lng: number | null;
  };
}

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  avatarUrl?: string;
  location?: LocationInfo;
  isActive?: boolean;
  createdAt?: string;
}

export interface ServiceCategory {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  basePrice: number;
  estimatedDurationHours: number;
  isActive: boolean;
}

export interface CooperativeSociety {
  _id: string;
  user?: string | User;
  name: string;
  registrationNumber: string;
  description: string;
  location: LocationInfo;
  contactEmail: string;
  contactPhone: string;
  serviceAreas: string[];
  specialties: string[];
  verificationStatus: 'pending' | 'verified' | 'rejected';
  teams?: Array<{
    _id: string;
    name: string;
    category: string;
    leadWorker?: WorkerProfile | string | null;
    members: Array<WorkerProfile | string>;
  }>;
}

export interface WorkerDocument {
  _id: string;
  name: string;
  documentType: string;
  url?: string;
  status: 'pending' | 'verified' | 'rejected';
  uploadedAt: string;
}

export interface WorkerProfile {
  _id: string;
  user: User;
  cooperativeSociety?: CooperativeSociety | null;
  skills: string[];
  categories?: ServiceCategory[];
  bio: string;
  experienceYears: number;
  hourlyRate: number;
  location: LocationInfo;
  availability: 'available' | 'busy' | 'offline';
  availableDays: string[];
  verificationStatus: 'pending' | 'verified' | 'rejected';
  verificationNotes?: string;
  documents: WorkerDocument[];
  ratingAverage: number;
  totalReviews: number;
  completedJobs: number;
  activeJobsCount: number;
  totalEarnings: number;
}

export interface MatchBreakdown {
  skillsScore: number;
  locationScore: number;
  availabilityScore: number;
  experienceScore: number;
  ratingScore: number;
  workloadScore: number;
}

export interface WorkerMatchResult {
  worker: WorkerProfile;
  score: number;
  breakdown: MatchBreakdown;
  explanation: string;
}

export interface ServiceRequest {
  _id: string;
  customer: string | User;
  category: ServiceCategory | string;
  categoryName: string;
  title: string;
  description: string;
  requiredSkills: string[];
  location: LocationInfo;
  preferredDate: string;
  preferredTimeSlot: string;
  budget: number;
  urgency: 'low' | 'normal' | 'high' | 'emergency';
  status: 'open' | 'matched' | 'booked' | 'cancelled' | 'completed';
  matchedWorkers?: WorkerMatchResult[];
  createdAt: string;
}

export interface Booking {
  _id: string;
  serviceRequest?: string | null;
  customer: User;
  worker: WorkerProfile;
  workerUser: string;
  cooperativeSociety?: CooperativeSociety | null;
  categoryName: string;
  title: string;
  description: string;
  scheduledDate: string;
  scheduledTimeSlot: string;
  location: LocationInfo;
  price: number;
  status: 'pending' | 'accepted' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'rejected';
  allocationMethod: 'ai_match' | 'direct_search' | 'cooperative_fair_assign';
  matchScore?: number | null;
  cancellationReason?: string;
  completedAt?: string | null;
  isReviewed: boolean;
  createdAt: string;
}

export interface Review {
  _id: string;
  booking: string | Booking;
  customer: User;
  worker: string;
  rating: number;
  comment: string;
  workerResponse?: string;
  createdAt: string;
}

export interface Complaint {
  _id: string;
  booking?: Booking | null;
  filedBy: User;
  againstWorker?: WorkerProfile | null;
  category: string;
  subject: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'in_review' | 'resolved' | 'dismissed';
  adminNotes?: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface ForecastReport {
  sufficientData: boolean;
  totalHistoricalRecords: number;
  minimumRequired: number;
  message?: string;
  popularCategories: Array<{
    category: string;
    requestsCount: number;
    sharePercent: number;
    avgValue: number;
  }>;
  monthlyDemand: Array<{
    month: string;
    requests: number;
    revenuePotential: number;
    movingAverage: number;
  }>;
  highDemandLocations: Array<{
    city: string;
    requestsCount: number;
    verifiedWorkers: number;
    availableWorkers: number;
    demandSupplyRatio: number;
    topCategory: string;
  }>;
  nextMonthProjection: {
    month: string;
    projectedRequests: number;
    trendDirection: 'increasing' | 'decreasing' | 'stable';
    changePercent: number;
  } | null;
  planningSuggestions: Array<{
    priority: 'high' | 'medium' | 'low';
    category: string;
    message: string;
  }>;
}
