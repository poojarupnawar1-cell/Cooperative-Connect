import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'emerald' | 'navy' | 'amber' | 'sky';
}

const accentStyles = {
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  navy: 'bg-slate-100 text-navy-900 ring-slate-200',
  amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  sky: 'bg-sky-50 text-sky-600 ring-sky-100',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'emerald',
}) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card hover:shadow-soft transition-shadow"
  >
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-2 text-2xl sm:text-3xl font-display font-bold text-navy-950">{value}</p>
        {subtitle && <p className="mt-1.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div className={`p-3 rounded-xl ring-1 ${accentStyles[accent]}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  </motion.div>
);
