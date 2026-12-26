import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  LayoutDashboard,
  TrendingUp,
  ShieldCheck,
  Users,
  CalendarCheck,
  MessageSquareWarning,
  Layers,
  DollarSign,
  Building2,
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
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { DashboardLayout, NavTab } from '../layouts/DashboardLayout';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { DemandForecastPanel } from '../components/analytics/DemandForecastPanel';
import { api } from '../services/api';
import {
  Booking,
  Complaint,
  ForecastReport,
  ServiceCategory,
  User,
  WorkerProfile,
} from '../types';

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    totalUsers: 0,
    totalWorkers: 0,
    totalCustomers: 0,
    totalSocieties: 0,
    totalRequests: 0,
    totalBookings: 0,
    completedJobs: 0,
    pendingJobs: 0,
    totalRevenue: 0,
    openComplaints: 0,
    verifiedWorkers: 0,
    pendingWorkerVerifications: 0,
  });
  const [monthlyStats, setMonthlyStats] = useState<Array<{ month: string; bookings: number; revenue: number }>>([]);
  const [categoryStats, setCategoryStats] = useState<Array<{ name: string; count: number }>>([]);
  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [forecast, setForecast] = useState<ForecastReport | null>(null);

  const [newCat, setNewCat] = useState({ name: '', description: '', basePrice: '35', estimatedDurationHours: '2' });
  const [complaintNote, setComplaintNote] = useState<Record<string, string>>({});

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, fcRes] = await Promise.all([api.get('/admin/overview'), api.get('/admin/forecast')]);
      setStats(ovRes.data.stats);
      setMonthlyStats(ovRes.data.monthlyStats || []);
      setCategoryStats(ovRes.data.categoryStats || []);
      setWorkers(ovRes.data.workers || []);
      setUsers(ovRes.data.users || []);
      setBookings(ovRes.data.bookings || []);
      setComplaints(ovRes.data.complaints || []);
      setCategories(ovRes.data.categories || []);
      setForecast(fcRes.data.forecast || null);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleWorkerVerify = async (workerId: string, verificationStatus: 'verified' | 'rejected') => {
    try {
      await api.patch(`/admin/workers/${workerId}/verify`, {
        verificationStatus,
        verificationNotes: `Updated by platform admin (${verificationStatus})`,
      });
      toast.success(`Worker verification set to ${verificationStatus}.`);
      loadAdminData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleToggleUser = async (userId: string) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/toggle-status`);
      toast.success(data.message);
      loadAdminData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleComplaintUpdate = async (complaintId: string, status: string) => {
    try {
      await api.patch(`/complaints/${complaintId}/status`, {
        status,
        adminNotes: complaintNote[complaintId] || `Marked as ${status} by administrator`,
      });
      toast.success(`Complaint updated to ${status}.`);
      loadAdminData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/categories', {
        name: newCat.name,
        description: newCat.description,
        basePrice: Number(newCat.basePrice),
        estimatedDurationHours: Number(newCat.estimatedDurationHours),
      });
      toast.success('Service category created.');
      setNewCat({ name: '', description: '', basePrice: '35', estimatedDurationHours: '2' });
      loadAdminData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    try {
      await api.delete(`/categories/${catId}`);
      toast.success('Category deleted.');
      loadAdminData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleBookingStatusChange = async (bookingId: string, status: string) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      toast.success(`Booking status updated to ${status}.`);
      loadAdminData();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const exportPlatformCSV = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Total Users', String(stats.totalUsers)],
      ['Total Workers', String(stats.totalWorkers)],
      ['Verified Workers', String(stats.verifiedWorkers)],
      ['Total Customers', String(stats.totalCustomers)],
      ['Total Cooperative Societies', String(stats.totalSocieties)],
      ['Total Service Requests', String(stats.totalRequests)],
      ['Total Bookings', String(stats.totalBookings)],
      ['Completed Jobs', String(stats.completedJobs)],
      ['Pending/Active Jobs', String(stats.pendingJobs)],
      ['Platform Revenue ($)', String(stats.totalRevenue)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'cooperativeconnect-admin-report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Platform analytics CSV exported!');
  };

  const tabs: NavTab[] = [
    { id: 'overview', label: 'Analytics Overview', icon: LayoutDashboard },
    { id: 'forecast', label: 'AI Demand Forecast', icon: TrendingUp },
    { id: 'verification', label: 'Worker Verification', icon: ShieldCheck, badge: stats.pendingWorkerVerifications },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
    { id: 'complaints', label: 'Complaints', icon: MessageSquareWarning, badge: stats.openComplaints },
    { id: 'categories', label: 'Categories', icon: Layers },
  ];

  return (
    <DashboardLayout
      title="Admin Command Center"
      subtitle="Platform analytics, AI demand forecasting, verification, and governance"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <LoadingSpinner label="Loading platform analytics..." />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex justify-end">
                <button
                  onClick={exportPlatformCSV}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-950 hover:bg-navy-900 text-white text-xs font-bold"
                >
                  <Download className="w-4 h-4" /> Export Platform Report (CSV)
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <StatCard title="Total Users" value={stats.totalUsers} subtitle={`${stats.totalCustomers} customers • ${stats.totalWorkers} workers`} icon={Users} accent="navy" />
                <StatCard title="Co-op Societies" value={stats.totalSocieties} subtitle={`${stats.verifiedWorkers} verified workers`} icon={Building2} accent="emerald" />
                <StatCard title="Service Jobs" value={stats.totalBookings} subtitle={`${stats.completedJobs} completed • ${stats.pendingJobs} active`} icon={CalendarCheck} accent="sky" />
                <StatCard title="Platform Revenue" value={`$${stats.totalRevenue}`} subtitle={`${stats.totalRequests} AI/service requests`} icon={DollarSign} accent="amber" />
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
                  <h3 className="font-display font-bold text-base text-navy-950 mb-4">Monthly Bookings & Revenue</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={monthlyStats}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="bookings" stroke="#0f172a" strokeWidth={2.5} />
                        <Line type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2.5} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
                  <h3 className="font-display font-bold text-base text-navy-950 mb-4">Bookings by Service Category</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryStats}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" fontSize={11} />
                        <YAxis fontSize={12} allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#10b981" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'forecast' && <DemandForecastPanel forecast={forecast} />}

          {activeTab === 'verification' && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-lg text-navy-950">Worker Verification Management</h2>
              {workers.map((w) => (
                <div key={w._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-bold text-navy-950">{w.user?.name}</h3>
                      <StatusBadge status={w.verificationStatus} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {w.user?.email} • {w.cooperativeSociety?.name || 'Independent'} • Skills: {w.skills.join(', ')}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleWorkerVerify(w._id, 'verified')}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                    </button>
                    <button
                      onClick={() => handleWorkerVerify(w._id, 'rejected')}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card overflow-x-auto">
              <h2 className="font-display font-bold text-lg text-navy-950 mb-4">All Registered Accounts ({users.length})</h2>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Name</th>
                    <th className="py-3 pr-4">Email</th>
                    <th className="py-3 pr-4">Role</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u._id || u.id}>
                      <td className="py-3 pr-4 font-semibold text-navy-950">{u.name}</td>
                      <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                      <td className="py-3 pr-4 capitalize">{u.role}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={u.isActive ? 'verified' : 'rejected'} />
                      </td>
                      <td className="py-3 text-right">
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleToggleUser((u._id || u.id) as string)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-navy-900"
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card overflow-x-auto">
              <h2 className="font-display font-bold text-lg text-navy-950 mb-4">Platform Bookings ({bookings.length})</h2>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Title</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Worker</th>
                    <th className="py-3 pr-4">Price</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td className="py-3 pr-4 font-semibold text-navy-950">{b.title}</td>
                      <td className="py-3 pr-4 text-slate-600">{b.customer?.name}</td>
                      <td className="py-3 pr-4 text-slate-600">{b.worker?.user?.name}</td>
                      <td className="py-3 pr-4 font-bold text-emerald-700">${b.price}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="py-3 text-right">
                        <select
                          value={b.status}
                          onChange={(e) => handleBookingStatusChange(b._id, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        >
                          {['pending', 'accepted', 'confirmed', 'in_progress', 'completed', 'cancelled'].map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'complaints' && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-lg text-navy-950">Complaint Resolution Center</h2>
              {complaints.map((c) => (
                <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-navy-950">{c.subject}</h3>
                      <p className="text-xs text-slate-500">
                        Filed by: {c.filedBy?.name} ({c.filedBy?.role}) • Category: {c.category}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <StatusBadge status={c.priority} />
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                  <p className="text-sm text-slate-700">{c.description}</p>
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <input
                      type="text"
                      value={complaintNote[c._id] ?? c.adminNotes ?? ''}
                      onChange={(e) => setComplaintNote({ ...complaintNote, [c._id]: e.target.value })}
                      placeholder="Add resolution notes..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleComplaintUpdate(c._id, 'in_review')}
                        className="px-3 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold"
                      >
                        Mark In Review
                      </button>
                      <button
                        onClick={() => handleComplaintUpdate(c._id, 'resolved')}
                        className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                      >
                        Resolve
                      </button>
                      <button
                        onClick={() => handleComplaintUpdate(c._id, 'dismissed')}
                        className="px-3 py-2 rounded-xl bg-slate-200 text-slate-700 text-xs font-semibold"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'categories' && (
            <div className="grid lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-card h-fit">
                <h2 className="font-display font-bold text-lg text-navy-950 mb-4">Add Service Category</h2>
                <form onSubmit={handleCreateCategory} className="space-y-4">
                  <input
                    type="text"
                    required
                    value={newCat.name}
                    onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                    placeholder="Category Name (e.g. Solar Technician)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <textarea
                    rows={3}
                    value={newCat.description}
                    onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                    placeholder="Short service description..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Base Price ($)</label>
                      <input
                        type="number"
                        value={newCat.basePrice}
                        onChange={(e) => setNewCat({ ...newCat, basePrice: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Est. Hours</label>
                      <input
                        type="number"
                        step="0.5"
                        value={newCat.estimatedDurationHours}
                        onChange={(e) => setNewCat({ ...newCat, estimatedDurationHours: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Create Category
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
                {categories.map((cat) => (
                  <div key={cat._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between">
                        <h3 className="font-bold text-navy-950">{cat.name}</h3>
                        <button
                          onClick={() => handleDeleteCategory(cat._id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{cat.description}</p>
                    </div>
                    <p className="mt-3 text-xs font-bold text-emerald-700">
                      Base: ${cat.basePrice} • ~{cat.estimatedDurationHours}h
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
};
