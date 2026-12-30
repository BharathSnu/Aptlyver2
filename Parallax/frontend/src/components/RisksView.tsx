import React from 'react';
import { AlertTriangle, Dumbbell, ShieldAlert } from 'lucide-react';

interface RisksViewProps {
  onStartDrill?: (drillTitle: string) => void;
}

export function RisksView({ onStartDrill }: RisksViewProps) {
  const risks = [
    {
      rank: '01',
      title: 'Filler Word Frequency Under Pressure',
      evidence: 'Detected 12 filler words across 3 response transitions.',
      impact: 'Reduces perceived executive presence and technical confidence.',
      drill: 'Silent Breath Pause Technique before answering.',
    },
    {
      rank: '02',
      title: 'Eye Contact Loss During Complex Formulations',
      evidence: 'Eye contact dropped to 62% when explaining architectural trade-offs.',
      impact: 'Can signal doubt or lack of ownership to technical leads.',
      drill: 'Camera Anchor Drill (maintain eye focus on lens).',
    },
    {
      rank: '03',
      title: 'Missing Measurable Business Results',
      evidence: '2 out of 3 answers lacked explicit numerical metrics.',
      impact: 'Weakens STAR method impact and ROI credibility.',
      drill: 'Metrics First Framework (lead with quantitative results).',
    },
  ];

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-950 text-slate-100 p-6 sm:p-10 space-y-8 font-sans selection:bg-cyan-500 selection:text-white">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <div className="flex items-center gap-2 text-rose-400">
            <ShieldAlert className="w-5 h-5" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider">Risk Telemetry</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Top Interview Vulnerabilities & Risks</h1>
          <p className="mt-1 text-sm text-slate-400">
            Critical delivery & content weaknesses identified across your practice sessions. Click any drill to launch a targeted practice round.
          </p>
        </div>

        <div className="space-y-6">
          {risks.map((risk, idx) => (
            <div key={idx} className="bg-slate-900/80 border border-slate-800 hover:border-rose-500/40 rounded-3xl p-6 sm:p-8 shadow-xl transition-all space-y-4">
              <div className="flex items-start gap-4">
                <span className="w-12 h-12 rounded-2xl bg-rose-950 border border-rose-800 flex items-center justify-center font-mono font-bold text-rose-400 text-lg shrink-0">
                  {risk.rank}
                </span>

                <div className="space-y-3 flex-1">
                  <h3 className="text-xl font-bold text-white">{risk.title}</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-xs">
                      <span className="font-bold text-rose-400 uppercase block mb-1">Observable Evidence</span>
                      <p className="text-slate-300">{risk.evidence}</p>
                    </div>

                    <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-xs">
                      <span className="font-bold text-amber-400 uppercase block mb-1">Impact Rating</span>
                      <p className="text-slate-300">{risk.impact}</p>
                    </div>
                  </div>

                  <div className="bg-cyan-950/40 border border-cyan-800/60 p-4 rounded-2xl flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-cyan-400 uppercase block">Target Practice Drill</span>
                      <span className="text-slate-200">{risk.drill}</span>
                    </div>
                    <button
                      onClick={() => onStartDrill && onStartDrill(risk.title)}
                      className="px-4 py-2 rounded-xl font-bold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors"
                    >
                      Start Drill
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default RisksView;
