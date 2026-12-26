import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  LayoutDashboard,
  Sparkles,
  Search,
  CalendarCheck,
  MessageSquareWarning,
  User as UserIcon,
  Star,
  MapPin,
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { DashboardLayout, NavTab } from '../layouts/DashboardLayout';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Modal } from '../components/common/Modal';
import { api, getMediaUrl } from '../services/api';
import {
  Booking,
  Complaint,
  Review,
  ServiceCategory,
  ServiceRequest,
  WorkerMatchResult,
  WorkerProfile,
} from '../types';
import { useAuth } from '../contexts/AuthContext';

export const CustomerDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [stats, setStats] = useState({ totalBookings: 0, activeBookings: 0, completedBookings: 0, totalRequests: 0 });

  // Search filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSkill, setFilterSkill] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [filterMinRating, setFilterMinRating] = useState('');

  // AI Service Request form
  const [reqForm, setReqForm] = useState({
    categoryId: '',
    title: '',
    description: '',
    requiredSkills: '',
    city: user?.location?.city || '',
    area: user?.location?.area || '',
    address: user?.location?.address || '',
    preferredDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    preferredTimeSlot: '10:00 AM - 12:00 PM',
    budget: '80',
    urgency: 'normal',
  });
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [aiMatches, setAiMatches] = useState<WorkerMatchResult[]>([]);
  const [activeRequest, setActiveRequest] = useState<ServiceRequest | null>(null);

  // Modals
  const [selectedWorkerDetail, setSelectedWorkerDetail] = useState<{ worker: WorkerProfile; reviews: Review[] } | null>(null);
  const [bookingModalWorker, setBookingModalWorker] = useState<{
    worker: WorkerProfile;
    method: 'ai_match' | 'direct_search';
    matchScore?: number;
    serviceRequestId?: string;
  } | null>(null);
  const [bookForm, setBookForm] = useState({
    title: '',
    description: '',
    scheduledDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    scheduledTimeSlot: '10:00 AM - 12:00 PM',
    city: user?.location?.city || '',
    area: user?.location?.area || '',
    address: user?.location?.address || '',
    price: '',
  });

  const [reviewModalBooking, setReviewModalBooking] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const [complaintForm, setComplaintForm] = useState({
    bookingId: '',
    category: 'service_quality',
    subject: '',
    description: '',
    priority: 'medium',
  });

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.location?.city || '',
    area: user?.location?.area || '',
    address: user?.location?.address || '',
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, catRes, workerRes, compRes] = await Promise.all([
        api.get('/customers/me/dashboard'),
        api.get('/categories'),
        api.get('/workers'),
        api.get('/complaints'),
      ]);
      setBookings(dashRes.data.bookings || []);
      setRequests(dashRes.data.serviceRequests || []);
      setStats(dashRes.data.stats || { totalBookings: 0, activeBookings: 0, completedBookings: 0, totalRequests: 0 });
      const cats: ServiceCategory[] = catRes.data.categories || [];
      setCategories(cats);
      if (cats.length > 0 && !reqForm.categoryId) {
        setReqForm((prev) => ({ ...prev, categoryId: cats[0]._id, budget: String(cats[0].basePrice * 2) }));
      }
      setWorkers(workerRes.data.workers || []);
      setComplaints(compRes.data.complaints || []);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleWorkerSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.set('search', searchTerm);
      if (filterSkill) params.set('skill', filterSkill);
      if (filterCity) params.set('city', filterCity);
      if (filterMinRating) params.set('minRating', filterMinRating);
      const { data } = await api.get(`/workers?${params.toString()}`);
      setWorkers(data.workers || []);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const openWorkerDetails = async (workerId: string) => {
    try {
      const { data } = await api.get(`/workers/${workerId}`);
      setSelectedWorkerDetail({ worker: data.worker, reviews: data.reviews || [] });
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleRunAIMatching = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqForm.categoryId || !reqForm.title || !reqForm.city) {
      toast.error('Please fill in category, title, and city.');
      return;
    }
    setMatchingLoading(true);
    try {
      const skillsArray = reqForm.requiredSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const { data } = await api.post('/service-requests', {
        categoryId: reqForm.categoryId,
        title: reqForm.title,
        description: reqForm.description,
        requiredSkills: skillsArray,
        location: {
          city: reqForm.city,
          area: reqForm.area,
          address: reqForm.address || reqForm.city,
        },
        preferredDate: reqForm.preferredDate,
        preferredTimeSlot: reqForm.preferredTimeSlot,
        budget: Number(reqForm.budget) || 60,
        urgency: reqForm.urgency,
      });

      setAiMatches(data.matches || []);
      setActiveRequest(data.serviceRequest);
      toast.success(data.message);
      loadDashboard();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setMatchingLoading(false);
    }
  };

  const openBookModal = (
    worker: WorkerProfile,
    method: 'ai_match' | 'direct_search',
    matchScore?: number,
    serviceRequestId?: string
  ) => {
    setBookingModalWorker({ worker, method, matchScore, serviceRequestId });
    setBookForm({
      title: activeRequest?.title || `${worker.skills[0] || 'Household'} Service`,
      description: activeRequest?.description || '',
      scheduledDate: activeRequest?.preferredDate
        ? new Date(activeRequest.preferredDate).toISOString().split('T')[0]
        : new Date(Date.now() + 86400000).toISOString().split('T')[0],
      scheduledTimeSlot: activeRequest?.preferredTimeSlot || '10:00 AM - 12:00 PM',
      city: activeRequest?.location?.city || user?.location?.city || worker.location?.city || '',
      area: activeRequest?.location?.area || user?.location?.area || '',
      address: activeRequest?.location?.address || user?.location?.address || '',
      price: String(activeRequest?.budget || worker.hourlyRate * 2),
    });
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingModalWorker) return;
    try {
      await api.post('/bookings', {
        workerId: bookingModalWorker.worker._id,
        serviceRequestId: bookingModalWorker.serviceRequestId,
        categoryName: bookingModalWorker.worker.skills[0] || 'General Service',
        title: bookForm.title,
        description: bookForm.description,
        scheduledDate: bookForm.scheduledDate,
        scheduledTimeSlot: bookForm.scheduledTimeSlot,
        location: {
          city: bookForm.city,
          area: bookForm.area,
          address: bookForm.address,
        },
        price: Number(bookForm.price),
        allocationMethod: bookingModalWorker.method,
        matchScore: bookingModalWorker.matchScore ?? null,
      });
      toast.success('Booking request submitted! Worker has been notified.');
      setBookingModalWorker(null);
      setActiveTab('bookings');
      loadDashboard();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, {
        status: 'cancelled',
        note: 'Cancelled by customer',
      });
      toast.success('Booking cancelled.');
      loadDashboard();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewModalBooking) return;
    try {
      await api.post('/reviews', {
        bookingId: reviewModalBooking._id,
        rating: reviewRating,
        comment: reviewComment,
      });
      toast.success('Review submitted! Thank you.');
      setReviewModalBooking(null);
      setReviewComment('');
      setReviewRating(5);
      loadDashboard();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleFileComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/complaints', complaintForm);
      toast.success('Complaint submitted.');
      setComplaintForm({ bookingId: '', category: 'service_quality', subject: '', description: '', priority: 'medium' });
      loadDashboard();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/customers/me/profile', profileForm);
      await refreshUser();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const tabs: NavTab[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ai-match', label: 'AI Worker Match', icon: Sparkles },
    { id: 'search', label: 'Explore Workers', icon: Search },
    { id: 'bookings', label: 'My Bookings', icon: CalendarCheck, badge: stats.activeBookings },
    { id: 'complaints', label: 'Complaints', icon: MessageSquareWarning },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <DashboardLayout
      title="Customer Dashboard"
      subtitle="Request services, run AI worker matching, and track your bookings"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <LoadingSpinner label="Loading your dashboard..." />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <StatCard title="Total Bookings" value={stats.totalBookings} icon={CalendarCheck} accent="emerald" />
                <StatCard title="Active Jobs" value={stats.activeBookings} icon={Clock} accent="sky" />
                <StatCard title="Completed Jobs" value={stats.completedBookings} icon={CheckCircle2} accent="navy" />
                <StatCard title="AI Service Requests" value={stats.totalRequests} icon={Sparkles} accent="amber" />
              </div>

              <div className="bg-gradient-to-r from-navy-950 to-emerald-900 rounded-3xl p-7 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                    <Sparkles className="w-4 h-4" /> AI-Powered Matching
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-bold">Need a verified specialist right away?</h2>
                  <p className="mt-1 text-sm text-slate-300 max-w-xl">
                    Submit your service request and our weighted AI algorithm will score verified workers by skills,
                    proximity, availability, experience, ratings, and workload.
                  </p>
                </div>
                <div className="flex gap-3 shrink-0">
                  <button
                    onClick={() => setActiveTab('ai-match')}
                    className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-navy-950 font-bold text-sm transition-colors"
                  >
                    Start AI Match
                  </button>
                  <button
                    onClick={() => setActiveTab('search')}
                    className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors"
                  >
                    Browse Workers
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display font-bold text-lg text-navy-950">Recent Bookings</h3>
                  <button
                    onClick={() => setActiveTab('bookings')}
                    className="text-sm font-semibold text-emerald-600 hover:underline"
                  >
                    View all
                  </button>
                </div>
                {bookings.length === 0 ? (
                  <EmptyState
                    title="No bookings yet"
                    description="Use AI Worker Match or Explore Workers to schedule your first service."
                    action={
                      <button
                        onClick={() => setActiveTab('ai-match')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
                      >
                        Request a Service
                      </button>
                    }
                  />
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    {bookings.slice(0, 4).map((b) => (
                      <div key={b._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-navy-950">{b.title}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {b.categoryName} • Worker: {b.worker?.user?.name || 'Assigned'}
                            </p>
                          </div>
                          <StatusBadge status={b.status} />
                        </div>
                        <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
                          <span>
                            {new Date(b.scheduledDate).toLocaleDateString()} • {b.scheduledTimeSlot}
                          </span>
                          <span className="font-bold text-emerald-700">${b.price}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'ai-match' && (
            <div className="grid lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-card h-fit">
                <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-wider mb-1">
                  <Sparkles className="w-4 h-4" /> Step 1: Service Details
                </div>
                <h2 className="font-display font-bold text-xl text-navy-950 mb-5">
                  Request Service & Run AI Matching
                </h2>

                <form onSubmit={handleRunAIMatching} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Service Category *</label>
                    <select
                      value={reqForm.categoryId}
                      onChange={(e) => {
                        const cat = categories.find((c) => c._id === e.target.value);
                        setReqForm({
                          ...reqForm,
                          categoryId: e.target.value,
                          budget: cat ? String(cat.basePrice * 2) : reqForm.budget,
                        });
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name} (Base ${c.basePrice})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Request Title *</label>
                    <input
                      type="text"
                      required
                      value={reqForm.title}
                      onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })}
                      placeholder="e.g., Fix tripping kitchen breaker"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Requirements Description *</label>
                    <textarea
                      rows={3}
                      required
                      value={reqForm.description}
                      onChange={(e) => setReqForm({ ...reqForm, description: e.target.value })}
                      placeholder="Describe the issue, tools needed, or access notes..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Specific Skills (optional, comma-separated)
                    </label>
                    <input
                      type="text"
                      value={reqForm.requiredSkills}
                      onChange={(e) => setReqForm({ ...reqForm, requiredSkills: e.target.value })}
                      placeholder="e.g., Electrician, Smart Home Setup"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">City *</label>
                      <input
                        type="text"
                        required
                        value={reqForm.city}
                        onChange={(e) => setReqForm({ ...reqForm, city: e.target.value })}
                        placeholder="Austin"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Area / Neighborhood</label>
                      <input
                        type="text"
                        value={reqForm.area}
                        onChange={(e) => setReqForm({ ...reqForm, area: e.target.value })}
                        placeholder="North Loop"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Street Address</label>
                    <input
                      type="text"
                      value={reqForm.address}
                      onChange={(e) => setReqForm({ ...reqForm, address: e.target.value })}
                      placeholder="712 Duval St"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Preferred Date *</label>
                      <input
                        type="date"
                        required
                        value={reqForm.preferredDate}
                        onChange={(e) => setReqForm({ ...reqForm, preferredDate: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Time Slot *</label>
                      <select
                        value={reqForm.preferredTimeSlot}
                        onChange={(e) => setReqForm({ ...reqForm, preferredTimeSlot: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option>09:00 AM - 11:00 AM</option>
                        <option>10:00 AM - 12:00 PM</option>
                        <option>01:00 PM - 03:00 PM</option>
                        <option>03:00 PM - 05:00 PM</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Estimated Budget ($)</label>
                      <input
                        type="number"
                        min="10"
                        value={reqForm.budget}
                        onChange={(e) => setReqForm({ ...reqForm, budget: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Urgency</label>
                      <select
                        value={reqForm.urgency}
                        onChange={(e) => setReqForm({ ...reqForm, urgency: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="low">Low</option>
                        <option value="normal">Normal</option>
                        <option value="high">High</option>
                        <option value="emergency">Emergency</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={matchingLoading}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Sparkles className="w-4 h-4" />
                    {matchingLoading ? 'Analyzing Verified Workers...' : 'Find Best AI Matches'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display font-bold text-xl text-navy-950">AI-Recommended Workers</h2>
                    <p className="text-xs text-slate-500">
                      Scored live from verified worker profiles (Skills 30% • Location 20% • Availability 20% • Exp 10% • Rating 10% • Workload 10%)
                    </p>
                  </div>
                </div>

                {matchingLoading ? (
                  <LoadingSpinner label="Running weighted compatibility scoring..." />
                ) : aiMatches.length === 0 ? (
                  <EmptyState
                    icon={Sparkles}
                    title="Submit your request to see AI-ranked workers"
                    description="Fill out the form on the left and click 'Find Best AI Matches' to rank verified workers in real time."
                  />
                ) : (
                  <div className="space-y-4">
                    {aiMatches.map((m, idx) => (
                      <div
                        key={m.worker._id}
                        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card hover:border-emerald-300 transition-all"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-3.5">
                            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center overflow-hidden shrink-0">
                              {m.worker.user?.avatarUrl ? (
                                <img
                                  src={getMediaUrl(m.worker.user.avatarUrl)}
                                  alt={m.worker.user.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                m.worker.user?.name?.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-navy-900 text-white">
                                  #{idx + 1}
                                </span>
                                <h3 className="font-display font-bold text-base text-navy-950">
                                  {m.worker.user?.name}
                                </h3>
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                                  <ShieldCheck className="w-3.5 h-3.5" /> Verified
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-1 flex items-center gap-3 flex-wrap">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5" /> {m.worker.location?.city}{' '}
                                  {m.worker.location?.area ? `(${m.worker.location.area})` : ''}
                                </span>
                                <span>{m.worker.experienceYears} yrs exp</span>
                                <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                                  <Star className="w-3.5 h-3.5 fill-current" />{' '}
                                  {m.worker.ratingAverage?.toFixed(1) || 'New'} ({m.worker.totalReviews})
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-sm font-extrabold">
                              {m.score}% Match
                            </div>
                            <span className="text-xs font-bold text-navy-900">${m.worker.hourlyRate}/hr</span>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {m.worker.skills.map((sk) => (
                            <span
                              key={sk}
                              className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>

                        <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                          {[
                            { label: 'Skills', val: m.breakdown.skillsScore, max: 30 },
                            { label: 'Location', val: m.breakdown.locationScore, max: 20 },
                            { label: 'Avail.', val: m.breakdown.availabilityScore, max: 20 },
                            { label: 'Exp.', val: m.breakdown.experienceScore, max: 10 },
                            { label: 'Rating', val: m.breakdown.ratingScore, max: 10 },
                            { label: 'Workload', val: m.breakdown.workloadScore, max: 10 },
                          ].map((b) => (
                            <div key={b.label} className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                              <p className="text-[10px] uppercase text-slate-400 font-semibold">{b.label}</p>
                              <p className="text-xs font-bold text-navy-950">
                                {b.val}/{b.max}
                              </p>
                            </div>
                          ))}
                        </div>

                        <p className="mt-3 text-xs text-slate-600 bg-emerald-50/60 border border-emerald-100 rounded-xl p-3">
                          <strong>Why matched:</strong> {m.explanation}
                        </p>

                        <div className="mt-4 flex items-center justify-end gap-3">
                          <button
                            onClick={() => openWorkerDetails(m.worker._id)}
                            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            View Profile
                          </button>
                          <button
                            onClick={() => openBookModal(m.worker, 'ai_match', m.score, activeRequest?._id)}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            Book Worker
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'search' && (
            <div className="space-y-6">
              <form
                onSubmit={handleWorkerSearch}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-card grid sm:grid-cols-2 lg:grid-cols-5 gap-3"
              >
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name, skill, or bio..."
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={filterSkill}
                  onChange={(e) => setFilterSkill(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={filterCity}
                  onChange={(e) => setFilterCity(e.target.value)}
                  placeholder="City (e.g. Austin)"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={filterMinRating}
                  onChange={(e) => setFilterMinRating(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">Any Rating</option>
                  <option value="4">4.0★ & above</option>
                  <option value="4.5">4.5★ & above</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-navy-950 hover:bg-navy-900 text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" /> Filter Workers
                </button>
              </form>

              {workers.length === 0 ? (
                <EmptyState
                  icon={Search}
                  title="No verified workers match those filters"
                  description="Try clearing the city or skill filter to browse all verified cooperative workers."
                />
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {workers.map((w) => (
                    <div
                      key={w._id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center overflow-hidden">
                              {w.user?.avatarUrl ? (
                                <img
                                  src={getMediaUrl(w.user.avatarUrl)}
                                  alt={w.user.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                w.user?.name?.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div>
                              <h3 className="font-bold text-sm text-navy-950">{w.user?.name}</h3>
                              <p className="text-xs text-slate-500 flex items-center gap-1">
                                <MapPin className="w-3 h-3" /> {w.location?.city || 'Local'}
                              </p>
                            </div>
                          </div>
                          <StatusBadge status={w.availability} />
                        </div>

                        <div className="mt-3 flex items-center gap-3 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                            <Star className="w-3.5 h-3.5 fill-current" /> {w.ratingAverage?.toFixed(1) || 'New'}
                          </span>
                          <span>• {w.experienceYears} yrs exp</span>
                          <span>• ${w.hourlyRate}/hr</span>
                        </div>

                        <p className="mt-2.5 text-xs text-slate-600 line-clamp-2">{w.bio || 'Verified cooperative specialist.'}</p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {w.skills.map((s) => (
                            <span key={s} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          onClick={() => openWorkerDetails(w._id)}
                          className="text-xs font-semibold text-slate-600 hover:text-navy-950"
                        >
                          Profile & Reviews
                        </button>
                        <button
                          onClick={() => openBookModal(w, 'direct_search')}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          Book Now
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="space-y-4">
              {bookings.length === 0 ? (
                <EmptyState
                  title="No bookings found"
                  description="Once you book a worker, you can track progress, cancel pending requests, or submit reviews here."
                />
              ) : (
                bookings.map((b) => (
                  <div
                    key={b._id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="font-display font-bold text-base text-navy-950">{b.title}</h3>
                        <StatusBadge status={b.status} />
                        {b.matchScore && (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                            {b.matchScore}% AI Match
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        <strong>Worker:</strong> {b.worker?.user?.name} ({b.categoryName}) •{' '}
                        <strong>When:</strong> {new Date(b.scheduledDate).toLocaleDateString()} ({b.scheduledTimeSlot})
                      </p>
                      <p className="text-xs text-slate-500">
                        <strong>Location:</strong> {b.location?.address}, {b.location?.city} •{' '}
                        <strong className="text-emerald-700">Total: ${b.price}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {['pending', 'accepted', 'confirmed'].includes(b.status) && (
                        <button
                          onClick={() => handleCancelBooking(b._id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel
                        </button>
                      )}
                      {b.status === 'completed' && !b.isReviewed && (
                        <button
                          onClick={() => setReviewModalBooking(b)}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          <Star className="w-3.5 h-3.5" /> Rate & Review
                        </button>
                      )}
                      {b.status === 'completed' && b.isReviewed && (
                        <span className="text-xs font-semibold text-emerald-700 px-3 py-1.5 bg-emerald-50 rounded-xl">
                          Reviewed ✓
                        </span>
                      )}
                      <button
                        onClick={() => {
                          setComplaintForm((prev) => ({ ...prev, bookingId: b._id }));
                          setActiveTab('complaints');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                      >
                        <AlertCircle className="w-3.5 h-3.5" /> Report Issue
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'complaints' && (
            <div className="grid lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-card h-fit">
                <h2 className="font-display font-bold text-lg text-navy-950 mb-4">Submit a Complaint</h2>
                <form onSubmit={handleFileComplaint} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Related Booking (optional)</label>
                    <select
                      value={complaintForm.bookingId}
                      onChange={(e) => setComplaintForm({ ...complaintForm, bookingId: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="">General Platform Feedback</option>
                      {bookings.map((b) => (
                        <option key={b._id} value={b._id}>
                          {b.title} ({b.status})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                      <select
                        value={complaintForm.category}
                        onChange={(e) => setComplaintForm({ ...complaintForm, category: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="service_quality">Service Quality</option>
                        <option value="pricing">Pricing</option>
                        <option value="delay">Delay</option>
                        <option value="behavior">Behavior</option>
                        <option value="safety">Safety</option>
                        <option value="platform">Platform</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Priority</label>
                      <select
                        value={complaintForm.priority}
                        onChange={(e) => setComplaintForm({ ...complaintForm, priority: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Subject *</label>
                    <input
                      type="text"
                      required
                      value={complaintForm.subject}
                      onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Description *</label>
                    <textarea
                      rows={4}
                      required
                      value={complaintForm.description}
                      onChange={(e) => setComplaintForm({ ...complaintForm, description: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-navy-950 hover:bg-navy-900 text-white font-semibold text-sm"
                  >
                    Submit Complaint
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <h2 className="font-display font-bold text-lg text-navy-950">My Complaints History</h2>
                {complaints.length === 0 ? (
                  <EmptyState title="No complaints filed" description="Any complaints you submit will be tracked here." />
                ) : (
                  complaints.map((c) => (
                    <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-sm text-navy-950">{c.subject}</h3>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={c.priority} />
                          <StatusBadge status={c.status} />
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 mt-2">{c.description}</p>
                      {c.adminNotes && (
                        <p className="mt-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-700">
                          <strong>Admin Resolution Note:</strong> {c.adminNotes}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="max-w-xl bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
              <h2 className="font-display font-bold text-lg text-navy-950 mb-4">Account & Location Settings</h2>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">City</label>
                    <input
                      type="text"
                      value={profileForm.city}
                      onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Area</label>
                    <input
                      type="text"
                      value={profileForm.area}
                      onChange={(e) => setProfileForm({ ...profileForm, area: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Address</label>
                  <input
                    type="text"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
                >
                  Save Profile
                </button>
              </form>
            </div>
          )}
        </>
      )}

      {/* Worker Profile & Reviews Modal */}
      <Modal
        open={Boolean(selectedWorkerDetail)}
        onClose={() => setSelectedWorkerDetail(null)}
        title={selectedWorkerDetail?.worker.user?.name || 'Worker Profile'}
        maxWidth="max-w-2xl"
      >
        {selectedWorkerDetail && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-600">{selectedWorkerDetail.worker.bio}</p>
                <p className="text-xs text-slate-500 mt-2">
                  Cooperative: {selectedWorkerDetail.worker.cooperativeSociety?.name || 'Independent'} •{' '}
                  {selectedWorkerDetail.worker.experienceYears} yrs exp • ${selectedWorkerDetail.worker.hourlyRate}/hr
                </p>
              </div>
              <StatusBadge status={selectedWorkerDetail.worker.verificationStatus} />
            </div>

            <div>
              <h4 className="font-bold text-sm text-navy-950 mb-2">
                Customer Reviews ({selectedWorkerDetail.reviews.length})
              </h4>
              {selectedWorkerDetail.reviews.length === 0 ? (
                <p className="text-xs text-slate-500">No reviews yet for this worker.</p>
              ) : (
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {selectedWorkerDetail.reviews.map((r) => (
                    <div key={r._id} className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-navy-950">{r.customer?.name}</span>
                        <span className="text-amber-600 font-bold">{r.rating} ★</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{r.comment}</p>
                      {r.workerResponse && (
                        <p className="text-[11px] text-emerald-700 mt-1.5">Reply: {r.workerResponse}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Book Worker Modal */}
      <Modal
        open={Boolean(bookingModalWorker)}
        onClose={() => setBookingModalWorker(null)}
        title={`Book ${bookingModalWorker?.worker.user?.name || ''}`}
      >
        <form onSubmit={handleConfirmBooking} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Job Title *</label>
            <input
              type="text"
              required
              value={bookForm.title}
              onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Details</label>
            <textarea
              rows={2}
              value={bookForm.description}
              onChange={(e) => setBookForm({ ...bookForm, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date *</label>
              <input
                type="date"
                required
                value={bookForm.scheduledDate}
                onChange={(e) => setBookForm({ ...bookForm, scheduledDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Time Slot *</label>
              <select
                value={bookForm.scheduledTimeSlot}
                onChange={(e) => setBookForm({ ...bookForm, scheduledTimeSlot: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option>09:00 AM - 11:00 AM</option>
                <option>10:00 AM - 12:00 PM</option>
                <option>01:00 PM - 03:00 PM</option>
                <option>03:00 PM - 05:00 PM</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">City *</label>
              <input
                type="text"
                required
                value={bookForm.city}
                onChange={(e) => setBookForm({ ...bookForm, city: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Quoted Price ($)</label>
              <input
                type="number"
                required
                value={bookForm.price}
                onChange={(e) => setBookForm({ ...bookForm, price: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Service Address *</label>
            <input
              type="text"
              required
              value={bookForm.address}
              onChange={(e) => setBookForm({ ...bookForm, address: e.target.value })}
              placeholder="712 Duval St, Apt 4B"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
          >
            Confirm Booking Request
          </button>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal
        open={Boolean(reviewModalBooking)}
        onClose={() => setReviewModalBooking(null)}
        title={`Rate "${reviewModalBooking?.title || ''}"`}
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">Star Rating</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  className={`p-2.5 rounded-xl border ${
                    reviewRating >= n
                      ? 'bg-amber-50 border-amber-300 text-amber-500'
                      : 'border-slate-200 text-slate-300'
                  }`}
                >
                  <Star className="w-5 h-5 fill-current" />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Your Feedback *</label>
            <textarea
              rows={3}
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your experience with quality, punctuality, and pricing..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
          >
            Submit Verified Review
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
