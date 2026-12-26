import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-500">
    <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);
