import React from 'react';

export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
      <h2 className="text-2xl font-bold text-slate-900 mb-4">{title}</h2>
      <p className="text-slate-500">This page is currently under development. Please check back later.</p>
    </div>
  );
}
