import React from 'react';

export const EventCardSkeleton: React.FC = () => (
  <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="mb-4 h-40 rounded-xl bg-slate-200" />
    <div className="mb-2 flex justify-between gap-2">
      <div className="h-5 w-20 rounded bg-slate-200" />
      <div className="h-5 w-24 rounded bg-slate-200" />
    </div>
    <div className="mb-2 h-6 w-3/4 rounded bg-slate-200" />
    <div className="mb-4 h-4 w-1/2 rounded bg-slate-200" />
    <div className="space-y-2 border-t border-slate-100 pt-3">
      <div className="h-4 w-2/3 rounded bg-slate-200" />
      <div className="h-4 w-1/2 rounded bg-slate-200" />
    </div>
    <div className="mt-4 flex gap-2">
      <div className="h-10 flex-1 rounded-lg bg-slate-200" />
      <div className="h-10 flex-1 rounded-lg bg-slate-200" />
    </div>
  </div>
);

export const EventGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }).map((_, idx) => (
      <EventCardSkeleton key={idx} />
    ))}
  </div>
);
