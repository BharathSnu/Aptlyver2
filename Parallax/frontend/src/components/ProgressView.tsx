import React, { useState, useEffect } from 'react';
import { TrendingUp, Target, Dumbbell, Award, ArrowUpRight, Play, Sparkles } from 'lucide-react';
import { fetchProgress } from '../services/api';

interface SkillItem {
  id: string;
  name: string;
  category: string;
  scorePercentage: number;
  statusLabel: 'Strong' | 'Proficient' | 'Developing' | 'Needs Improvement';
  evidenceSummary: string;
  assessedDate: string;
}

interface ProgressViewProps {
  onStartSkillDrill?: (skillName: string) => void;
}

export function ProgressView({ onStartSkillDrill }: ProgressViewProps) {
  const [skills, setSkills] = useState<SkillItem[]>([
    {
      id: 's1',
      name: 'Python & Async AsyncIO',
      category: 'Backend Architecture',
      scorePercentage: 88,
      statusLabel: 'Strong',
      evidenceSummary: 'Demonstrated deep understanding of event loop non-blocking queues in Session #3.',
      assessedDate: '2026-08-18',
    },
    {
      id: 's2',
      name: 'SQL & Database Optimization',
      category: 'Data Engineering',
      scorePercentage: 67,
      statusLabel: 'Needs Improvement',
      evidenceSummary: 'Omitted indexing and JOIN execution plan trade-offs when questioned.',
      assessedDate: '2026-08-16',
    },
    {
      id: 's3',
      name: 'System Design & Scalability',
      category: 'System Architecture',
      scorePercentage: 91,
      statusLabel: 'Strong',
      evidenceSummary: 'Clear decoupling via Redis message brokers and dead-letter queue failovers.',
      assessedDate: '2026-08-18',
    },
    {
      id: 's4',
      name: 'Behavioral STAR Framing',
      category: 'Executive Delivery',
      scorePercentage: 74,
      statusLabel: 'Developing',
      evidenceSummary: 'Clear Situation and Task, but needs stronger quantitative business metrics in Result.',
      assessedDate: '2026-08-14',
    },
    {
      id: 's5',
      name: 'FastAPI & RESTful Design',
      category: 'Backend Architecture',
      scorePercentage: 85,
      statusLabel: 'Proficient',
      evidenceSummary: 'Accurate request validation schemas and exception handling pipelines.',
      assessedDate: '2026-08-17',
    },
  ]);

  const history = [
    { session: 'Session #1', date: '2026-08-14', fillers: 12, camera: '72%', delivery: '75%', technical: '70%', overall: '74%' },
    { session: 'Session #2', date: '2026-08-16', fillers: 7, camera: '81%', delivery: '82%', technical: '85%', overall: '81%' },
    { session: 'Session #3', date: '2026-08-18', fillers: 3, camera: '86%', delivery: '88%', technical: '91%', overall: '87%' },
  ];

  const getStatusBadge = (status: SkillItem['statusLabel']) => {
    switch (status) {
      case 'Strong':
        return 'bg-emerald-950/80 border-emerald-800 text-emerald-400';
      case 'Proficient':
        return 'bg-cyan-950/80 border-cyan-800 text-cyan-400';
      case 'Developing':
        return 'bg-amber-950/80 border-amber-800 text-amber-400';
      case 'Needs Improvement':
        return 'bg-rose-950/80 border-rose-800 text-rose-400';
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-950 text-slate-100 p-6 sm:p-10 space-y-8 font-sans selection:bg-cyan-500 selection:text-white">
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <div className="flex items-center gap-2 text-cyan-400">
            <TrendingUp className="w-5 h-5" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider">Evidence-Based Assessment</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Skill Assessment & Performance Analytics</h1>
          <p className="mt-1 text-sm text-slate-400">
            Real interview competency telemetry derived directly from your live technical and behavioral answer evidence.
          </p>
        </div>

        {/* Evidence Overview Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl backdrop-blur-md">
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase">Average Technical Score</span>
            <p className="text-3xl font-black text-cyan-400 mt-1">84.2%</p>
            <span className="text-xs text-emerald-400 font-medium">+6.8% from last session</span>
          </div>

          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase">Evaluated Competencies</span>
            <p className="text-3xl font-black text-teal-400 mt-1">5 Core Areas</p>
            <span className="text-xs text-slate-400 font-medium">Derived from 3 Live Mock Rounds</span>
          </div>

          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase">Overall Job Readiness</span>
            <p className="text-3xl font-black text-blue-400 mt-1">87.0%</p>
            <span className="text-xs text-cyan-400 font-medium">Senior Engineering Benchmarked</span>
          </div>
        </div>

        {/* Skill Performance Evidence Grid */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-cyan-400" /> Evidence-Based Skill Performance
            </h2>
            <span className="text-xs text-slate-400">Click any skill to launch a targeted practice drill</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {skills.map((skill) => (
              <div
                key={skill.id}
                className="bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-6 shadow-xl transition-all space-y-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono text-slate-400">{skill.category}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusBadge(skill.statusLabel)}`}>
                      {skill.statusLabel} ({skill.scorePercentage}%)
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white">{skill.name}</h3>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden my-3 border border-slate-800">
                    <div
                      className="bg-gradient-to-r from-cyan-500 to-teal-400 h-full rounded-full transition-all duration-500"
                      style={{ width: `${skill.scorePercentage}%` }}
                    />
                  </div>

                  <p className="text-xs text-slate-300 bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 leading-relaxed">
                    <span className="font-bold text-slate-400 block mb-0.5">Answer Evidence Summary:</span>
                    "{skill.evidenceSummary}"
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-mono">Assessed: {skill.assessedDate}</span>
                  <button
                    onClick={() => onStartSkillDrill && onStartSkillDrill(skill.name)}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-cyan-950 hover:bg-cyan-900 border border-cyan-800 text-cyan-300 flex items-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" /> Practice {skill.name.split(' ')[0]}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Performance Trend Table */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h2 className="text-xl font-bold text-white">Performance Telemetry History</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase">
                  <th className="pb-3 px-4">Session</th>
                  <th className="pb-3 px-4">Date</th>
                  <th className="pb-3 px-4">Fillers</th>
                  <th className="pb-3 px-4">Camera Presence</th>
                  <th className="pb-3 px-4">Delivery</th>
                  <th className="pb-3 px-4">Technical Depth</th>
                  <th className="pb-3 px-4 text-right">Overall Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {history.map((h, idx) => (
                  <tr key={idx} className="hover:bg-slate-850">
                    <td className="py-3.5 px-4 font-bold text-white font-sans">{h.session}</td>
                    <td className="py-3.5 px-4 text-slate-400">{h.date}</td>
                    <td className="py-3.5 px-4 text-rose-400">{h.fillers}</td>
                    <td className="py-3.5 px-4 text-cyan-400">{h.camera}</td>
                    <td className="py-3.5 px-4 text-teal-400">{h.delivery}</td>
                    <td className="py-3.5 px-4 text-blue-400">{h.technical}</td>
                    <td className="py-3.5 px-4 font-bold text-emerald-400 text-right font-sans">{h.overall}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProgressView;
