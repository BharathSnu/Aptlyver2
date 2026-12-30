import React, { useState } from 'react';
import { Activity } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

export function DeliveryAnalysisView() {
  const data = [
    { question: 'Q1', engagement: 82, energy: 78, stability: 85 },
    { question: 'Q2', engagement: 88, energy: 84, stability: 90 },
    { question: 'Q3', engagement: 85, energy: 82, stability: 88 },
  ];

  const tooltipStyle = {
    backgroundColor: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '12px',
    fontSize: '12px',
    color: '#f8fafc',
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-950 text-slate-100 p-6 sm:p-10 space-y-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <div className="flex items-center gap-2 text-cyan-400">
            <Activity className="size-5" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider">Observable Telemetry Signals</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Delivery & Engagement Analysis</h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time biometric & behavioral analytics across filler count, camera engagement, and energy.
          </p>
        </div>

        {/* Engagement & Energy Graph */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-lg font-bold text-white">Engagement & Energy Curves</h3>
          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid stroke="#1e293b" vertical={false} />
                <XAxis dataKey="question" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[50, 100]} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="engagement" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 4 }} name="Engagement" />
                <Line type="monotone" dataKey="energy" stroke="#14b8a6" strokeWidth={2.5} dot={{ r: 4 }} name="Energy" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Delivery Stability Graph */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-lg font-bold text-white">Delivery Stability Index</h3>
          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <CartesianGrid stroke="#1e293b" vertical={false} />
                <XAxis dataKey="question" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[50, 100]} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="stability" stroke="#10b981" fill="#10b981" fillOpacity={0.15} strokeWidth={2.5} name="Stability" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DeliveryAnalysisView;
