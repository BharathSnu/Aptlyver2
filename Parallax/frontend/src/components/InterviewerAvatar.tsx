import React, { useState, useEffect } from 'react';
import { cn } from '../utils/cn';

export type AvatarState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'concerned' | 'encouraging';

interface InterviewerAvatarProps {
  state: AvatarState;
  personaName?: string;
  className?: string;
}

const STATE_CONFIG = {
  idle: { label: 'READY', color: 'text-slate-400', dot: 'bg-slate-500', pulseClass: '' },
  listening: { label: 'LISTENING', color: 'text-emerald-400', dot: 'bg-emerald-400', pulseClass: 'animate-pulse' },
  thinking: { label: 'EVALUATING', color: 'text-amber-400', dot: 'bg-amber-400', pulseClass: 'animate-pulse' },
  speaking: { label: 'SPEAKING', color: 'text-cyan-400', dot: 'bg-cyan-400', pulseClass: 'animate-pulse' },
  concerned: { label: 'ANALYZING', color: 'text-rose-400', dot: 'bg-rose-400', pulseClass: '' },
  encouraging: { label: 'ENGAGED', color: 'text-teal-400', dot: 'bg-teal-400', pulseClass: '' },
};

export const InterviewerAvatar: React.FC<InterviewerAvatarProps> = ({ state, personaName = 'AI Interviewer', className }) => {
  const config = STATE_CONFIG[state] || STATE_CONFIG.idle;
  const [mouthOpen, setMouthOpen] = useState(false);

  // Lip sync animation when speaking
  useEffect(() => {
    if (state !== 'speaking') {
      setMouthOpen(false);
      return;
    }
    const interval = setInterval(() => setMouthOpen((m) => !m), 220);
    return () => clearInterval(interval);
  }, [state]);

  return (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      {/* Avatar Box */}
      <div className={cn('relative rounded-2xl border border-cyan-500/40 bg-slate-950 p-1.5 shadow-xl transition-all duration-500 overflow-hidden', config.pulseClass)}>
        <div className="relative h-48 w-40 overflow-hidden rounded-xl bg-slate-900 flex items-center justify-center">
          {/* Avatar Image */}
          <img
            src="/assets/interviewer.png"
            alt="AI Interviewer"
            className={cn(
              'h-full w-full object-cover transition-transform duration-500',
              state === 'speaking' && 'scale-105 animate-pulse',
              state === 'thinking' && 'brightness-90 contrast-110',
              state === 'listening' && 'scale-100'
            )}
          />

          {/* Lip-Sync Animated Ring Overlay during TTS Speaking */}
          {state === 'speaking' && (
            <div className="absolute inset-0 border-2 border-cyan-400/80 rounded-xl animate-ping pointer-events-none" />
          )}

          {/* Thinking overlay indicator */}
          {state === 'thinking' && (
            <div className="absolute right-2 top-2 flex gap-1 bg-slate-950/80 px-2.5 py-1 rounded-full border border-amber-500/50 backdrop-blur-sm">
              <span className="w-1.5 h-1.5 animate-bounce rounded-full bg-amber-400" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 animate-bounce rounded-full bg-amber-400" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 animate-bounce rounded-full bg-amber-400" style={{ animationDelay: '300ms' }} />
            </div>
          )}
        </div>
      </div>

      {/* Persona Badge */}
      <div className="flex items-center gap-2">
        <span className={cn('w-2 h-2 rounded-full', config.dot, state === 'listening' && 'animate-pulse')} />
        <span className={cn('font-mono text-[11px] font-bold uppercase tracking-wider', config.color)}>
          {config.label}
        </span>
      </div>
    </div>
  );
};
