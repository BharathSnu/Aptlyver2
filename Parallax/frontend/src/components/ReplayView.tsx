import React, { useState } from 'react';
import { Film, Play } from 'lucide-react';

export function ReplayView() {
  const [activeMarker, setActiveMarker] = useState<number | null>(null);

  const markers = [
    { seconds: 15, timestamp: '00:15', type: 'filler', label: 'Filler Word "Um"', color: '#f43f5e' },
    { seconds: 45, timestamp: '00:45', type: 'eye_contact', label: 'Eye Contact Loss', color: '#f59e0b' },
    { seconds: 90, timestamp: '01:30', type: 'star_result', label: 'Strong STAR Metric Result', color: '#10b981' },
    { seconds: 150, timestamp: '02:30', type: 'pace', label: 'Fast Speech Cadence (170 WPM)', color: '#06b6d4' },
  ];

  const transcript = [
    { seconds: 15, timestamp: '00:15', speaker: 'Candidate', text: 'Um... in my previous role, I led the backend refactoring effort...' },
    { seconds: 45, timestamp: '00:45', speaker: 'Candidate', text: 'We had to look away... I mean, optimize the database queries to reduce lock contention.' },
    { seconds: 90, timestamp: '01:30', speaker: 'Candidate', text: 'As a direct result, API latency decreased by 35% and throughput doubled.' },
    { seconds: 150, timestamp: '02:30', speaker: 'Candidate', text: 'We deployed microservices across multiple Kubernetes clusters fast.' },
  ];

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-950 text-slate-100 p-6 sm:p-10 space-y-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <div className="flex items-center gap-2 text-cyan-400">
            <Film className="w-5 h-5" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider">Session Playback & Telemetry</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Session Replay & Timeline Annotations</h1>
          <p className="mt-1 text-sm text-slate-400">
            Review recorded interview moments with automated AI telemetry markers.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Player & Scrubber (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-md">
              <div className="aspect-video bg-slate-950 flex flex-col items-center justify-center text-slate-400 p-6">
                <div className="w-16 h-16 rounded-full bg-cyan-950 border border-cyan-800 flex items-center justify-center text-cyan-400 mb-3 shadow-lg">
                  <Play className="w-8 h-8 ml-1" />
                </div>
                <p className="text-sm font-bold text-white">Interview Video Playback Feed</p>
                <p className="text-xs text-slate-400">Click any marker on the right to scrub timeline</p>
              </div>

              {/* Scrubber */}
              <div className="p-4 border-t border-slate-800 bg-slate-900 space-y-2">
                <div className="relative h-2 bg-slate-950 rounded-full overflow-hidden">
                  <div className="h-full bg-cyan-500 w-1/3" />
                </div>
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span>00:00</span>
                  <span>03:00</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Timeline Markers & Transcript (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Markers */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider border-b border-slate-800 pb-2">
                AI Timeline Markers
              </h3>
              <div className="space-y-2">
                {markers.map((m) => (
                  <button
                    key={m.seconds}
                    onClick={() => setActiveMarker(m.seconds)}
                    className={`w-full text-left p-3 rounded-xl border text-xs flex items-center justify-between transition-all ${
                      activeMarker === m.seconds
                        ? 'bg-cyan-950/80 border-cyan-500 text-cyan-200'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                      <span className="font-semibold">{m.label}</span>
                    </div>
                    <span className="font-mono text-slate-400">{m.timestamp}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Transcript */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider border-b border-slate-800 pb-2">
                Annotated Transcript
              </h3>
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {transcript.map((line) => (
                  <div
                    key={line.seconds}
                    onClick={() => setActiveMarker(line.seconds)}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                      activeMarker === line.seconds
                        ? 'bg-cyan-950/80 border-cyan-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-cyan-400 mb-1">
                      <span>{line.speaker}</span>
                      <span>{line.timestamp}</span>
                    </div>
                    <p className="leading-relaxed">{line.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReplayView;
