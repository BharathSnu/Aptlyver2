import React, { useState, useEffect } from 'react';
import { AlertCircle, Eye, Volume2, Sparkles, X } from 'lucide-react';
import { cn } from '../utils/cn';

export interface CoachAlert {
  id: string;
  type: 'pace' | 'eye' | 'filler' | 'praise';
  title: string;
  message: string;
}

interface LiveCoachAlertProps {
  visionMetrics?: any;
  audioMetrics?: any;
  isRecording?: boolean;
}

export const LiveCoachAlert: React.FC<LiveCoachAlertProps> = ({ visionMetrics, audioMetrics, isRecording }) => {
  const [currentAlert, setCurrentAlert] = useState<CoachAlert | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isRecording) {
      setCurrentAlert(null);
      return;
    }

    setDismissed(false);

    // Evaluate live feedback triggers based on vision & volume
    if (visionMetrics && visionMetrics.eye_contact_percentage < 60) {
      setCurrentAlert({
        id: 'eye_contact',
        type: 'eye',
        title: 'Maintain Eye Contact',
        message: 'Try looking directly at the camera lens when making key points.',
      });
    } else if (visionMetrics && visionMetrics.blink_count > 15) {
      setCurrentAlert({
        id: 'blink_rate',
        type: 'pace',
        title: 'Stay Relaxed',
        message: 'Take a calm breath to maintain steady delivery.',
      });
    } else {
      setCurrentAlert({
        id: 'good_pace',
        type: 'praise',
        title: 'Great Delivery',
        message: 'Solid eye contact and posture alignment detected.',
      });
    }
  }, [visionMetrics, audioMetrics, isRecording]);

  if (!isRecording || !currentAlert || dismissed) return null;

  const iconMap = {
    pace: <Volume2 className="w-4 h-4 text-amber-400 shrink-0" />,
    eye: <Eye className="w-4 h-4 text-cyan-400 shrink-0" />,
    filler: <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />,
    praise: <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />,
  };

  const borderMap = {
    pace: 'border-amber-500/40 bg-amber-950/70 text-amber-200',
    eye: 'border-cyan-500/40 bg-cyan-950/70 text-cyan-200',
    filler: 'border-rose-500/40 bg-rose-950/70 text-rose-200',
    praise: 'border-emerald-500/40 bg-emerald-950/70 text-emerald-200',
  };

  return (
    <div className={cn('p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-lg transition-all duration-300 animate-fade-in', borderMap[currentAlert.type])}>
      <div className="flex items-center gap-2.5">
        {iconMap[currentAlert.type]}
        <div>
          <span className="font-bold block uppercase tracking-wider text-[10px]">{currentAlert.title}</span>
          <span className="text-slate-300 text-xs">{currentAlert.message}</span>
        </div>
      </div>
      <button
        onClick={() => setDismissed(true)}
        className="text-slate-400 hover:text-white p-1 transition-colors"
        aria-label="Dismiss feedback"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
