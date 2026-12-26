import React from 'react';
import { LucideIcon, Inbox } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  action,
}) => (
  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center flex flex-col items-center">
    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
      <Icon className="w-6 h-6" />
    </div>
    <h3 className="text-base font-semibold text-navy-950">{title}</h3>
    <p className="mt-1.5 text-sm text-slate-500 max-w-md">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);
