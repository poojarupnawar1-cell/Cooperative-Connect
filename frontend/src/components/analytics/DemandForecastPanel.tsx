import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { TrendingUp, MapPin, AlertTriangle, Lightbulb, Sparkles } from 'lucide-react';
import { ForecastReport } from '../../types';

export const DemandForecastPanel: React.FC<{ forecast: ForecastReport | null }> = ({ forecast }) => {
  if (!forecast) return null;

  if (!forecast.sufficientData) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-4">
        <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <h3 className="font-display font-bold text-base text-amber-950">Insufficient Historical Data for Forecasting</h3>
          <p className="text-sm text-amber-800 mt-1">{forecast.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Projection Banner */}
      {forecast.nextMonthProjection && (
        <div className="bg-gradient-to-r from-navy-950 to-emerald-900 text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Sparkles className="w-4 h-4" /> AI Demand Forecast ({forecast.nextMonthProjection.month})
            </span>
            <h3 className="font-display text-2xl font-bold mt-1">
              Projected Demand: {forecast.nextMonthProjection.projectedRequests} Service Requests
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              Calculated from {forecast.totalHistoricalRecords} historical records using a 3-month moving average and
              trend slope ({forecast.nextMonthProjection.trendDirection}).
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-center shrink-0">
            <p className="text-xs text-slate-300">Month-over-Month</p>
            <p className="text-lg font-extrabold text-emerald-300">
              {forecast.nextMonthProjection.changePercent >= 0 ? '+' : ''}
              {forecast.nextMonthProjection.changePercent}%
            </p>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Monthly Demand Trend */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            <h3 className="font-display font-bold text-base text-navy-950">Monthly Service Demand & Moving Avg</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecast.monthlyDemand}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="requests" name="Actual Requests" stroke="#0f172a" strokeWidth={2.5} />
                <Line
                  type="monotone"
                  dataKey="movingAverage"
                  name="3-Mo Moving Avg"
                  stroke="#059669"
                  strokeWidth={2.5}
                  strokeDasharray="5 5"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Popular Categories Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
          <h3 className="font-display font-bold text-base text-navy-950 mb-4">Most Demanded Service Categories</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={forecast.popularCategories}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" fontSize={11} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="requestsCount" name="Requests" fill="#10b981" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* High-Demand Locations & Workforce Planning Suggestions */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-5 h-5 text-emerald-600" />
            <h3 className="font-display font-bold text-base text-navy-950">High-Demand Cities vs. Supply</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">City</th>
                  <th className="py-2 pr-3">Requests</th>
                  <th className="py-2 pr-3">Verified Pros</th>
                  <th className="py-2 pr-3">Ratio</th>
                  <th className="py-2">Top Need</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {forecast.highDemandLocations.map((loc) => (
                  <tr key={loc.city}>
                    <td className="py-2.5 pr-3 font-semibold text-navy-950">{loc.city}</td>
                    <td className="py-2.5 pr-3">{loc.requestsCount}</td>
                    <td className="py-2.5 pr-3">{loc.verifiedWorkers}</td>
                    <td className="py-2.5 pr-3 font-bold text-emerald-700">{loc.demandSupplyRatio}x</td>
                    <td className="py-2.5 text-slate-600">{loc.topCategory}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="w-5 h-5 text-amber-500" />
            <h3 className="font-display font-bold text-base text-navy-950">Workforce Planning Suggestions</h3>
          </div>
          {forecast.planningSuggestions.map((s, idx) => (
            <div
              key={idx}
              className={`rounded-xl p-3.5 border text-xs ${
                s.priority === 'high'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : s.priority === 'medium'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <span className="font-bold uppercase tracking-wider mr-2">[{s.priority}] {s.category}:</span>
              {s.message}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
