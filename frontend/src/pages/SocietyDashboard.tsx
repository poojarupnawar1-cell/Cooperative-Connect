import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  LayoutDashboard,
  Users,
  Scale,
  Briefcase,
  TrendingUp,
  Building2,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Download,
  Plus,
  Trash2,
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
import { DemandForecastPanel } from '../components/analytics/DemandForecastPanel';
import { api } from '../services/api';
import {
  Booking,
  CooperativeSociety,
  ForecastReport,
  ServiceRequest,
  WorkerProfile,
} from '../types';

export const SocietyDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [society, setSociety] = useState<CooperativeSociety | null>(null);
  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [openRequests, setOpenRequests] = useState<ServiceRequest[]>([]);
  const [serviceDemand, setServiceDemand] = useState<Array<{ category: string; count: number }>>([]);
  const [forecast, setForecast] = useState<ForecastReport | null>(null);
  const [stats, setStats] = useState({
    totalWorkers: 0,
    verifiedWorkers: 0,
    pendingVerifications: 0,
    availableWorkers: 0,
    totalBookings: 0,
    completedJobs: 0,
    pendingJobs: 0,
    teamsCount: 0,
  });

  // Fair allocation state
  const [selectedReqId, setSelectedReqId] = useState<string>('');
  const [fairQueue, setFairQueue] = useState<
    Array<{ worker: WorkerProfile; fairnessScore: number; reasons: string[] }>
  >([]);

  // Team creation form
  const [teamForm, setTeamForm] = useState({ name: '', category: 'Electrician & Plumber', leadWorkerId: '' });

  // Society profile form
  const [socForm, setSocForm] = useState({
    name: '',
    description: '',
    city: '',
    area: '',
    contactEmail: '',
    contactPhone: '',
    specialtiesText: '',
  });

  const loadSocietyDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, forecastRes] = await Promise.all([
        api.get('/societies/me/dashboard'),
        api.get('/admin/forecast'),
      ]);
      const soc: CooperativeSociety = dashRes.data.society;
      setSociety(soc);
      setWorkers(dashRes.data.workers || []);
      setBookings(dashRes.data.bookings || []);
      setOpenRequests(dashRes.data.openRequests || []);
      setServiceDemand(dashRes.data.serviceDemand || []);
      setStats(dashRes.data.stats);
      setForecast(forecastRes.data.forecast || null);

      setSocForm({
        name: soc.name || '',
        description: soc.description || '',
        city: soc.location?.city || '',
        area: soc.location?.area || '',
        contactEmail: soc.contactEmail || '',
        contactPhone: soc.contactPhone || '',
        specialtiesText: (soc.specialties || []).join(', '),
      });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSocietyDashboard();
  }, [loadSocietyDashboard]);

  const handleVerifyWorker = async (
    workerId: string,
    verificationStatus: 'verified' | 'rejected',
    documentId?: string
  ) => {
    try {
      await api.patch(`/societies/me/workers/${workerId}/verify`, {
        verificationStatus,
        verificationNotes:
          verificationStatus === 'verified'
            ? 'Verified by cooperative society coordinator'
            : 'Documents require resubmission',
        ...(documentId ? { documentId, documentStatus: verificationStatus } : {}),
      });
      toast.success(`Worker marked as ${verificationStatus}.`);
      loadSocietyDashboard();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleLoadFairQueue = async (req: ServiceRequest) => {
    setSelectedReqId(req._id);
    try {
      const params = new URLSearchParams({
        skill: req.categoryName || '',
        city: req.location?.city || '',
      });
      const { data } = await api.get(`/societies/me/fair-allocation?${params.toString()}`);
      setFairQueue(data.rankedWorkers || []);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleFairAssign = async (serviceRequestId: string, workerId?: string) => {
    try {
      const { data } = await api.post('/societies/me/fair-assign', { serviceRequestId, workerId });
      toast.success(data.message);
      setSelectedReqId('');
      setFairQueue([]);
      loadSocietyDashboard();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/societies/me/teams', {
        name: teamForm.name,
        category: teamForm.category,
        leadWorkerId: teamForm.leadWorkerId || null,
        memberIds: teamForm.leadWorkerId ? [teamForm.leadWorkerId] : [],
      });
      toast.success('Cooperative team created.');
      setTeamForm({ name: '', category: 'Electrician & Plumber', leadWorkerId: '' });
      loadSocietyDashboard();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    try {
      await api.delete(`/societies/me/teams/${teamId}`);
      toast.success('Team deleted.');
      loadSocietyDashboard();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/societies/me/profile', {
        name: socForm.name,
        description: socForm.description,
        location: { city: socForm.city, area: socForm.area },
        contactEmail: socForm.contactEmail,
        contactPhone: socForm.contactPhone,
        specialties: socForm.specialtiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      toast.success('Cooperative society profile updated.');
      loadSocietyDashboard();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const exportSocietyCSV = () => {
    const rows = [
      ['Worker Name', 'Email', 'Skills', 'Verification', 'Availability', 'Completed Jobs', 'Active Jobs', 'Rating'],
      ...workers.map((w) => [
        w.user?.name || '',
        w.user?.email || '',
        (w.skills || []).join('; '),
        w.verificationStatus,
        w.availability,
        String(w.completedJobs),
        String(w.activeJobsCount),
        String(w.ratingAverage),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${society?.registrationNumber || 'society'}-workforce-report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Workforce report downloaded!');
  };

  const tabs: NavTab[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'workers', label: 'Workers & Verify', icon: Users, badge: stats.pendingVerifications },
    { id: 'allocation', label: 'Fair Allocation', icon: Scale, badge: openRequests.length },
    { id: 'teams', label: 'Teams & Jobs', icon: Briefcase },
    { id: 'forecast', label: 'Demand Forecast', icon: TrendingUp },
    { id: 'profile', label: 'Society Profile', icon: Building2 },
  ];

  return (
    <DashboardLayout
      title={society?.name || 'Cooperative Society Dashboard'}
      subtitle={`Reg: ${society?.registrationNumber || '—'} • Manage member verification & fair work allocation`}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <LoadingSpinner label="Loading cooperative workspace..." />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex justify-end">
                <button
                  onClick={exportSocietyCSV}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-950 hover:bg-navy-900 text-white text-xs font-bold"
                >
                  <Download className="w-4 h-4" /> Export Workforce Report (CSV)
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <StatCard title="Registered Workers" value={stats.totalWorkers} subtitle={`${stats.verifiedWorkers} verified`} icon={Users} accent="emerald" />
                <StatCard title="Pending Verifications" value={stats.pendingVerifications} icon={ShieldCheck} accent="amber" />
                <StatCard title="Available Now" value={stats.availableWorkers} icon={CheckCircle2} accent="sky" />
                <StatCard title="Completed Jobs" value={stats.completedJobs} subtitle={`${stats.pendingJobs} active`} icon={Briefcase} accent="navy" />
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
                <h3 className="font-display font-bold text-lg text-navy-950 mb-4">Open Service Demand by Category</h3>
                {serviceDemand.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">No open service requests right now.</p>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={serviceDemand}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="category" fontSize={12} />
                        <YAxis fontSize={12} allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#059669" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'workers' && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-lg text-navy-950">
                Registered Cooperative Workers ({workers.length})
              </h2>
              {workers.length === 0 ? (
                <EmptyState
                  title="No workers enrolled in your society yet"
                  description="Workers can select your cooperative during registration or from their profile."
                />
              ) : (
                <div className="space-y-4">
                  {workers.map((w) => (
                    <div key={w._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card space-y-3">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="font-bold text-navy-950">{w.user?.name}</h3>
                            <StatusBadge status={w.verificationStatus} />
                            <StatusBadge status={w.availability} />
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            {w.user?.email} • {w.location?.city} • {w.experienceYears} yrs exp • Completed: {w.completedJobs} • Active: {w.activeJobsCount}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {w.skills.map((s) => (
                              <span key={s} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {w.verificationStatus !== 'verified' && (
                            <button
                              onClick={() => handleVerifyWorker(w._id, 'verified', w.documents?.[0]?._id)}
                              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Verify
                            </button>
                          )}
                          {w.verificationStatus !== 'rejected' && (
                            <button
                              onClick={() => handleVerifyWorker(w._id, 'rejected', w.documents?.[0]?._id)}
                              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          )}
                        </div>
                      </div>

                      {w.documents?.length > 0 && (
                        <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                          {w.documents.map((d) => (
                            <span key={d._id} className="text-xs px-3 py-1 rounded-lg bg-slate-50 border border-slate-200">
                              Doc: <strong>{d.name}</strong> ({d.status})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'allocation' && (
            <div className="grid lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 space-y-4">
                <h2 className="font-display font-bold text-lg text-navy-950">
                  Open Service Requests ({openRequests.length})
                </h2>
                {openRequests.length === 0 ? (
                  <EmptyState title="No open service requests" description="New customer requests awaiting allocation will appear here." />
                ) : (
                  openRequests.map((req) => (
                    <div
                      key={req._id}
                      className={`bg-white rounded-2xl border p-5 shadow-card transition-all ${
                        selectedReqId === req._id ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bold text-navy-950">{req.title}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {req.categoryName} • {req.location?.city} • Budget: ${req.budget}
                          </p>
                        </div>
                        <StatusBadge status={req.urgency} />
                      </div>
                      <p className="text-xs text-slate-600 mt-2">{req.description}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          onClick={() => handleLoadFairQueue(req)}
                          className="px-3.5 py-2 rounded-xl bg-navy-950 hover:bg-navy-900 text-white text-xs font-semibold"
                        >
                          Rank Workers Fairly
                        </button>
                        <button
                          onClick={() => handleFairAssign(req._id)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          Auto-Assign Best Fair Match
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="lg:col-span-6 space-y-4">
                <h2 className="font-display font-bold text-lg text-navy-950">Fair Allocation Queue</h2>
                {!selectedReqId ? (
                  <EmptyState
                    icon={Scale}
                    title="Select a service request"
                    description="Click 'Rank Workers Fairly' on any request to inspect worker fairness scores (workload, rotation equity, availability, and skills)."
                  />
                ) : fairQueue.length === 0 ? (
                  <EmptyState title="No eligible verified workers available" description="Verify more workers or wait until workers become available." />
                ) : (
                  fairQueue.map((entry, idx) => (
                    <div key={entry.worker._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-bold text-navy-950">
                            #{idx + 1} {entry.worker.user?.name}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Active Jobs: {entry.worker.activeJobsCount} • Completed: {entry.worker.completedJobs} •{' '}
                            {entry.worker.availability}
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">
                          Fairness: {entry.fairnessScore}
                        </span>
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {entry.reasons.map((r) => (
                          <span key={r} className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                            {r}
                          </span>
                        ))}
                      </div>
                      <div className="mt-4 flex justify-end">
                        <button
                          onClick={() => handleFairAssign(selectedReqId, entry.worker._id)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          Assign to {entry.worker.user?.name?.split(' ')[0]}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'teams' && (
            <div className="grid lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-card h-fit">
                <h2 className="font-display font-bold text-lg text-navy-950 mb-4">Create Cooperative Team</h2>
                <form onSubmit={handleCreateTeam} className="space-y-4">
                  <input
                    type="text"
                    required
                    value={teamForm.name}
                    onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                    placeholder="Team Name (e.g. South Zone Electrical Squad)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    value={teamForm.category}
                    onChange={(e) => setTeamForm({ ...teamForm, category: e.target.value })}
                    placeholder="Specialty Category"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <select
                    value={teamForm.leadWorkerId}
                    onChange={(e) => setTeamForm({ ...teamForm, leadWorkerId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">Select Team Lead (optional)</option>
                    {workers
                      .filter((w) => w.verificationStatus === 'verified')
                      .map((w) => (
                        <option key={w._id} value={w._id}>
                          {w.user?.name}
                        </option>
                      ))}
                  </select>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Create Team
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-3">
                  <h2 className="font-display font-bold text-lg text-navy-950">Cooperative Teams</h2>
                  {!society?.teams?.length ? (
                    <EmptyState title="No cooperative teams yet" description="Organize workers into specialized neighborhood squads." />
                  ) : (
                    society.teams.map((t) => (
                      <div key={t._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card flex items-center justify-between">
                        <div>
                          <h3 className="font-bold text-navy-950">{t.name}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {t.category} • {t.members?.length || 0} member(s)
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteTeam(t._id)}
                          className="p-2 rounded-xl text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div>
                  <h2 className="font-display font-bold text-lg text-navy-950 mb-3">
                    Recent Society Bookings ({bookings.length})
                  </h2>
                  <div className="space-y-2.5">
                    {bookings.slice(0, 6).map((b) => (
                      <div key={b._id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold text-navy-950">{b.title}</p>
                          <p className="text-slate-500">
                            Worker: {b.worker?.user?.name} • Customer: {b.customer?.name}
                          </p>
                        </div>
                        <StatusBadge status={b.status} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'forecast' && <DemandForecastPanel forecast={forecast} />}

          {activeTab === 'profile' && (
            <div className="max-w-2xl bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
              <h2 className="font-display font-bold text-lg text-navy-950 mb-4">Cooperative Society Profile</h2>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Society Name</label>
                  <input
                    type="text"
                    required
                    value={socForm.name}
                    onChange={(e) => setSocForm({ ...socForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={socForm.description}
                    onChange={(e) => setSocForm({ ...socForm, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">City</label>
                    <input
                      type="text"
                      value={socForm.city}
                      onChange={(e) => setSocForm({ ...socForm, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Primary Area</label>
                    <input
                      type="text"
                      value={socForm.area}
                      onChange={(e) => setSocForm({ ...socForm, area: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Email</label>
                    <input
                      type="email"
                      value={socForm.contactEmail}
                      onChange={(e) => setSocForm({ ...socForm, contactEmail: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Phone</label>
                    <input
                      type="text"
                      value={socForm.contactPhone}
                      onChange={(e) => setSocForm({ ...socForm, contactPhone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Specialties (comma-separated)</label>
                  <input
                    type="text"
                    value={socForm.specialtiesText}
                    onChange={(e) => setSocForm({ ...socForm, specialtiesText: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
                >
                  Save Society Profile
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
};
