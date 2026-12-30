import React, { useState, useEffect } from 'react';
import { Dumbbell, AlertTriangle, CheckCircle2, Play } from 'lucide-react';
import { fetchProgress } from '../services/api';

interface PracticeViewProps {
  onStartDrill?: (drillTitle: string) => void;
}

export function PracticeView({ onStartDrill }: PracticeViewProps) {
  const [drills, setDrills] = useState<any[]>([
    {
      id: 'd1',
      title: 'Filler Word Elimination',
      duration: '3 mins',
      objective: 'Speak for 60 seconds without using "um", "uh", or "like".',
      targetMetric: '< 2 filler words / min',
      completed: false,
      score: null,
    },
    {
      id: 'd2',
      title: 'STAR Method Framing',
      duration: '5 mins',
      objective: 'Structure your answer strictly into Situation, Task, Action, and Result.',
      targetMetric: 'Include explicit metric result',
      completed: true,
      score: '92%',
    },
    {
      id: 'd3',
      title: 'Eye Contact & Presence',
      duration: '4 mins',
      objective: 'Maintain > 85% eye contact while answering complex algorithmic questions.',
      targetMetric: '> 85% Eye Contact',
      completed: false,
      score: null,
    },
    {
      id: 'd4',
      title: 'Concise Technical Opening',
      duration: '2 mins',
      objective: 'Deliver a crisp 30-second technical intro without hesitation.',
      targetMetric: '130 - 160 WPM pace',
      completed: false,
      score: null,
    },
  ]);

  const [weaknesses, setWeaknesses] = useState<string[]>([
    'Using filler words during pause transitions',
    'Looking away while formulating complex technical thoughts',
    'Closing answers without explicit quantitative metrics',
  ]);

  const [activeDrill, setActiveDrill] = useState<any | null>(null);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-950 text-slate-100 p-6 sm:p-10 space-y-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <div className="flex items-center gap-2 text-cyan-400">
            <Dumbbell className="w-5 h-5" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider">Personal AI Coach</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Practice & Actionable Drills</h1>
          <p className="mt-1 text-sm text-slate-400">
            Targeted practice drills built dynamically from your interview weaknesses.
          </p>
        </div>

        {/* Top Weaknesses Card */}
        <div className="bg-slate-900/80 border border-amber-500/30 rounded-2xl p-6 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2 text-amber-400 mb-4">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="text-base font-bold">Top Priority Areas to Practice</h2>
          </div>
          <div className="space-y-2">
            {weaknesses.map((w, idx) => (
              <div key={idx} className="flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-300">
                <span className="font-mono text-xs font-bold text-cyan-400">0{idx + 1}</span>
                <span>{w}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Drills Grid */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-white">Interactive Skill Drills</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {drills.map((drill) => (
              <div key={drill.id} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between space-y-4 hover:border-cyan-500/40 transition-all">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-400">{drill.duration}</span>
                    {drill.completed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Completed ({drill.score})
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-cyan-400 bg-cyan-950 px-2.5 py-0.5 rounded-full border border-cyan-800">
                        Ready
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-white">{drill.title}</h3>
                  <p className="text-xs text-slate-400 mt-1">{drill.objective}</p>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-xs font-mono text-cyan-300">Target: {drill.targetMetric}</span>
                  <button
                    onClick={() => onStartDrill ? onStartDrill(drill.title) : setActiveDrill(drill)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white flex items-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" /> {drill.completed ? 'Retry Drill' : 'Start Drill'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Drill Active Modal */}
      {activeDrill && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white">{activeDrill.title}</h3>
            <p className="text-xs text-slate-300">{activeDrill.objective}</p>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs text-cyan-400 font-mono">
              Target Metric: {activeDrill.targetMetric}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setActiveDrill(null)} className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300">
                Cancel
              </button>
              <button
                onClick={() => {
                  setDrills((prev) =>
                    prev.map((d) => (d.id === activeDrill.id ? { ...d, completed: true, score: '95%' } : d))
                  );
                  setActiveDrill(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 text-white"
              >
                Complete Practice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PracticeView;

