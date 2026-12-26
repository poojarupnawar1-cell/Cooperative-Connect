import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  LayoutDashboard,
  Briefcase,
  DollarSign,
  UserCheck,
  Star,
  CheckCircle2,
  Clock,
  Upload,
  FileCheck,
  Plus,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { DashboardLayout, NavTab } from '../layouts/DashboardLayout';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { api, getMediaUrl } from '../services/api';
import { Booking, CooperativeSociety, Review, WorkerProfile } from '../types';
import { useAuth } from '../contexts/AuthContext';

export const WorkerDashboard: React.FC = () => {
  const { refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState<WorkerProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [societies, setSocieties] = useState<CooperativeSociety[]>([]);
  const [monthlyEarnings, setMonthlyEarnings] = useState<Array<{ month: string; earnings: number }>>([]);
  const [stats, setStats] = useState({
    totalCompleted: 0,
    pendingRequestsCount: 0,
    activeJobsCount: 0,
    totalEarnings: 0,
    ratingAverage: 0,
    totalReviews: 0,
  });

  // Profile editing state
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    bio: '',
    experienceYears: '0',
    hourlyRate: '25',
    city: '',
    area: '',
    address: '',
    availability: 'available' as 'available' | 'busy' | 'offline',
    cooperativeSociety: '',
  });
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('skill_certificate');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const loadWorkerData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, socRes] = await Promise.all([
        api.get('/workers/me/dashboard'),
        api.get('/societies'),
      ]);
      const p: WorkerProfile = dashRes.data.profile;
      setProfile(p);
      setBookings(dashRes.data.bookings || []);
      setReviews(dashRes.data.reviews || []);
      setMonthlyEarnings(dashRes.data.monthlyEarnings || []);
      setStats(dashRes.data.stats);
      setSocieties(socRes.data.societies || []);

      setSkills(p.skills || []);
      setEditForm({
        name: p.user?.name || '',
        phone: p.user?.phone || '',
        bio: p.bio || '',
        experienceYears: String(p.experienceYears || 0),
        hourlyRate: String(p.hourlyRate || 25),
        city: p.location?.city || '',
        area: p.location?.area || '',
        address: p.location?.address || '',
        availability: p.availability || 'available',
        cooperativeSociety: p.cooperativeSociety?._id || '',
      });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkerData();
  }, [loadWorkerData]);

  const handleAvailabilitySwitch = async (availability: 'available' | 'busy' | 'offline') => {
    try {
      await api.put('/workers/me/profile', { availability });
      setEditForm((prev) => ({ ...prev, availability }));
      toast.success(`Availability updated to "${availability}".`);
      loadWorkerData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleJobStatusUpdate = async (bookingId: string, status: string) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      toast.success(`Job marked as ${status.replace('_', ' ')}.`);
      loadWorkerData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/workers/me/profile', {
        name: editForm.name,
        phone: editForm.phone,
        bio: editForm.bio,
        skills,
        experienceYears: Number(editForm.experienceYears),
        hourlyRate: Number(editForm.hourlyRate),
        availability: editForm.availability,
        cooperativeSociety: editForm.cooperativeSociety || null,
        location: {
          city: editForm.city,
          area: editForm.area,
          address: editForm.address,
        },
      });
      await refreshUser();
      toast.success('Worker profile saved.');
      loadWorkerData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    try {
      await api.post('/workers/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Profile photo uploaded!');
      await refreshUser();
      loadWorkerData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleDocumentUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) {
      toast.error('Please enter a document name.');
      return;
    }
    const formData = new FormData();
    formData.append('name', docName);
    formData.append('documentType', docType);
    if (docFile) formData.append('document', docFile);

    try {
      await api.post('/workers/me/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Verification document submitted.');
      setDocName('');
      setDocFile(null);
      loadWorkerData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleReplyReview = async (reviewId: string) => {
    const msg = replyText[reviewId]?.trim();
    if (!msg) return;
    try {
      await api.patch(`/reviews/${reviewId}/reply`, { workerResponse: msg });
      toast.success('Reply posted.');
      loadWorkerData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const addSkillTag = () => {
    const trimmed = newSkill.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed]);
      setNewSkill('');
    }
  };

  const pendingJobs = bookings.filter((b) => b.status === 'pending');
  const activeJobs = bookings.filter((b) => ['accepted', 'confirmed', 'in_progress'].includes(b.status));
  const historyJobs = bookings.filter((b) => ['completed', 'cancelled', 'rejected'].includes(b.status));

  const tabs: NavTab[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'jobs', label: 'Jobs & Requests', icon: Briefcase, badge: pendingJobs.length },
    { id: 'earnings', label: 'Earnings & History', icon: DollarSign },
    { id: 'reviews', label: 'Customer Feedback', icon: Star },
    { id: 'profile', label: 'Profile & Verification', icon: UserCheck },
  ];

  return (
    <DashboardLayout
      title="Worker Dashboard"
      subtitle="Manage availability, service bookings, skills, and earnings"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <LoadingSpinner label="Loading worker workspace..." />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Top Profile & Availability Banner */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-800 font-bold text-xl flex items-center justify-center overflow-hidden">
                    {profile?.user?.avatarUrl ? (
                      <img
                        src={getMediaUrl(profile.user.avatarUrl)}
                        alt={profile.user.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      profile?.user?.name?.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="font-display font-bold text-xl text-navy-950">{profile?.user?.name}</h2>
                      <StatusBadge status={profile?.verificationStatus || 'pending'} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {profile?.cooperativeSociety?.name || 'Independent Worker'} • {profile?.location?.city || 'Local'}{' '}
                      • ${profile?.hourlyRate}/hr
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {profile?.skills.map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-medium">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-start md:items-end gap-2">
                  <span className="text-xs font-semibold text-slate-500">Current Availability</span>
                  <div className="inline-flex rounded-xl bg-slate-100 p-1">
                    {(['available', 'busy', 'offline'] as const).map((status) => (
                      <button
                        key={status}
                        onClick={() => handleAvailabilitySwitch(status)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                          editForm.availability === status
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-slate-600 hover:text-navy-950'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <StatCard title="Completed Jobs" value={stats.totalCompleted} icon={CheckCircle2} accent="emerald" />
                <StatCard title="Pending Requests" value={stats.pendingRequestsCount} icon={Clock} accent="amber" />
                <StatCard title="Total Earnings" value={`$${stats.totalEarnings}`} icon={DollarSign} accent="navy" />
                <StatCard
                  title="Average Rating"
                  value={stats.ratingAverage ? `${stats.ratingAverage.toFixed(1)} ★` : 'N/A'}
                  subtitle={`${stats.totalReviews} reviews`}
                  icon={Star}
                  accent="sky"
                />
              </div>

              {/* Pending Requests Quick List */}
              <div>
                <h3 className="font-display font-bold text-lg text-navy-950 mb-4">
                  Incoming Service Requests ({pendingJobs.length})
                </h3>
                {pendingJobs.length === 0 ? (
                  <EmptyState
                    title="No pending booking requests"
                    description="Keep your availability set to 'Available' to appear in AI customer matching."
                  />
                ) : (
                  <div className="space-y-3">
                    {pendingJobs.map((job) => (
                      <div
                        key={job._id}
                        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-navy-950">{job.title}</h4>
                            <StatusBadge status={job.status} />
                          </div>
                          <p className="text-xs text-slate-600 mt-1">
                            Customer: {job.customer?.name} • {new Date(job.scheduledDate).toLocaleDateString()} (
                            {job.scheduledTimeSlot}) • {job.location?.city}
                          </p>
                          <p className="text-xs text-emerald-700 font-bold mt-1">Payout: ${job.price}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleJobStatusUpdate(job._id, 'accepted')}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            Accept Job
                          </button>
                          <button
                            onClick={() => handleJobStatusUpdate(job._id, 'rejected')}
                            className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'jobs' && (
            <div className="space-y-8">
              <div>
                <h2 className="font-display font-bold text-lg text-navy-950 mb-4">
                  Pending Requests ({pendingJobs.length})
                </h2>
                {pendingJobs.length === 0 ? (
                  <EmptyState title="No pending requests" description="New customer requests will appear here." />
                ) : (
                  <div className="space-y-3">
                    {pendingJobs.map((job) => (
                      <div key={job._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card flex flex-col sm:flex-row justify-between gap-4">
                        <div>
                          <h3 className="font-bold text-navy-950">{job.title}</h3>
                          <p className="text-xs text-slate-600 mt-1">{job.description}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            {job.customer?.name} • {job.location?.address}, {job.location?.city} • ${job.price}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleJobStatusUpdate(job._id, 'accepted')}
                            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleJobStatusUpdate(job._id, 'rejected')}
                            className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h2 className="font-display font-bold text-lg text-navy-950 mb-4">
                  Assigned & Active Jobs ({activeJobs.length})
                </h2>
                {activeJobs.length === 0 ? (
                  <EmptyState title="No active jobs" description="Accepted or cooperative-assigned jobs show here." />
                ) : (
                  <div className="space-y-3">
                    {activeJobs.map((job) => (
                      <div key={job._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card flex flex-col sm:flex-row justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-navy-950">{job.title}</h3>
                            <StatusBadge status={job.status} />
                          </div>
                          <p className="text-xs text-slate-600 mt-1">
                            Customer: {job.customer?.name} ({job.customer?.phone || job.customer?.email})
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {new Date(job.scheduledDate).toLocaleDateString()} • {job.scheduledTimeSlot} •{' '}
                            {job.location?.address}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {job.status !== 'in_progress' && (
                            <button
                              onClick={() => handleJobStatusUpdate(job._id, 'in_progress')}
                              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                            >
                              Start Job
                            </button>
                          )}
                          <button
                            onClick={() => handleJobStatusUpdate(job._id, 'completed')}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            Mark Completed
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'earnings' && (
            <div className="space-y-8">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
                <h2 className="font-display font-bold text-lg text-navy-950 mb-4">Monthly Earnings Overview</h2>
                {monthlyEarnings.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    Complete jobs to visualize your monthly earnings trend.
                  </p>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyEarnings}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip />
                        <Bar dataKey="earnings" fill="#059669" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
                <h2 className="font-display font-bold text-lg text-navy-950 mb-4">Work History</h2>
                {historyJobs.length === 0 ? (
                  <EmptyState title="No completed or past jobs yet" description="Your job history will appear here." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="py-3 pr-4">Service</th>
                          <th className="py-3 pr-4">Customer</th>
                          <th className="py-3 pr-4">Date</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {historyJobs.map((j) => (
                          <tr key={j._id}>
                            <td className="py-3 pr-4 font-medium text-navy-950">{j.title}</td>
                            <td className="py-3 pr-4 text-slate-600">{j.customer?.name}</td>
                            <td className="py-3 pr-4 text-slate-500">
                              {new Date(j.scheduledDate).toLocaleDateString()}
                            </td>
                            <td className="py-3 pr-4">
                              <StatusBadge status={j.status} />
                            </td>
                            <td className="py-3 text-right font-bold text-emerald-700">${j.price}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-lg text-navy-950">
                Customer Feedback ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <EmptyState title="No reviews yet" description="Reviews from completed jobs will show up here." />
              ) : (
                reviews.map((r) => (
                  <div key={r._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-navy-950">{r.customer?.name}</span>
                      <span className="inline-flex items-center gap-1 text-amber-500 font-bold text-sm">
                        <Star className="w-4 h-4 fill-current" /> {r.rating}/5
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{r.comment}</p>
                    {r.workerResponse ? (
                      <p className="text-xs bg-emerald-50 text-emerald-800 p-3 rounded-xl">
                        <strong>Your reply:</strong> {r.workerResponse}
                      </p>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={replyText[r._id] || ''}
                          onChange={(e) => setReplyText({ ...replyText, [r._id]: e.target.value })}
                          placeholder="Write a polite response..."
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                        <button
                          onClick={() => handleReplyReview(r._id)}
                          className="px-4 py-2 rounded-xl bg-navy-950 text-white text-xs font-semibold"
                        >
                          Reply
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="grid lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
                <h2 className="font-display font-bold text-lg text-navy-950 mb-5">Edit Worker Profile & Skills</h2>

                {/* Photo Upload */}
                <div className="mb-6 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center overflow-hidden">
                    {profile?.user?.avatarUrl ? (
                      <img src={getMediaUrl(profile.user.avatarUrl)} alt="" className="w-full h-full object-cover" />
                    ) : (
                      profile?.user?.name?.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-navy-900">
                    <Upload className="w-4 h-4" /> Upload Profile Photo
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                  </label>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                      <input
                        type="text"
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Professional Bio</label>
                    <textarea
                      rows={3}
                      value={editForm.bio}
                      onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  {/* Dynamic Skills Editor */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Skills</label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {skills.map((sk) => (
                        <span
                          key={sk}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold"
                        >
                          {sk}
                          <button
                            type="button"
                            onClick={() => setSkills(skills.filter((s) => s !== sk))}
                            className="hover:text-rose-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newSkill}
                        onChange={(e) => setNewSkill(e.target.value)}
                        placeholder="Add skill (e.g. Plumber)"
                        className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                      <button
                        type="button"
                        onClick={addSkillTag}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Plus className="w-4 h-4" /> Add
                      </button>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Experience (yrs)</label>
                      <input
                        type="number"
                        min="0"
                        value={editForm.experienceYears}
                        onChange={(e) => setEditForm({ ...editForm, experienceYears: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Hourly Rate ($)</label>
                      <input
                        type="number"
                        min="5"
                        value={editForm.hourlyRate}
                        onChange={(e) => setEditForm({ ...editForm, hourlyRate: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Cooperative</label>
                      <select
                        value={editForm.cooperativeSociety}
                        onChange={(e) => setEditForm({ ...editForm, cooperativeSociety: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="">Independent</option>
                        {societies.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">City</label>
                      <input
                        type="text"
                        value={editForm.city}
                        onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Area</label>
                      <input
                        type="text"
                        value={editForm.area}
                        onChange={(e) => setEditForm({ ...editForm, area: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
                  >
                    Save Profile Changes
                  </button>
                </form>
              </div>

              {/* Document Verification Upload */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-card h-fit space-y-5">
                <div>
                  <h3 className="font-display font-bold text-lg text-navy-950">Verification Documents</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Upload licenses or IDs for your cooperative society or admin to verify.
                  </p>
                </div>

                <form onSubmit={handleDocumentUpload} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="Document title (e.g. Electrician License)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="skill_certificate">Skill Certificate</option>
                    <option value="national_id">National ID</option>
                    <option value="police_clearance">Police Clearance</option>
                    <option value="cooperative_membership">Cooperative Membership</option>
                  </select>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-600"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-navy-950 hover:bg-navy-900 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
                  >
                    <FileCheck className="w-4 h-4" /> Submit Document
                  </button>
                </form>

                <div className="space-y-2 pt-3 border-t border-slate-100">
                  {profile?.documents?.length ? (
                    profile.documents.map((doc) => (
                      <div key={doc._id} className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-50">
                        <div>
                          <p className="font-semibold text-navy-950">{doc.name}</p>
                          <p className="text-slate-500 capitalize">{doc.documentType.replace(/_/g, ' ')}</p>
                        </div>
                        <StatusBadge status={doc.status} />
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No documents submitted yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
};
