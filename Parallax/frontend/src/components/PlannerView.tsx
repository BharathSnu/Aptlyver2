import React, { useState } from 'react';
import { Calendar, Clock, Plus, CheckCircle2 } from 'lucide-react';
import { createSchedule } from '../services/api';

export function PlannerView() {
  const [targetDate, setTargetDate] = useState('2026-09-01');
  const [daysCount, setDaysCount] = useState(14);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [plan, setPlan] = useState<any[] | null>(null);

  const handleGenerateSchedule = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await createSchedule('user_default', targetDate, daysCount);
      if (res && res.schedule && Array.isArray(res.schedule)) {
        setPlan(res.schedule);
      } else {
        setErrorMessage('Unable to generate your plan. Please try again.');
      }
    } catch (e) {
      console.error('Schedule generation error:', e);
      setErrorMessage('Unable to generate your plan. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    handleGenerateSchedule();
  }, []);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#060B08] text-slate-100 p-6 sm:p-10 space-y-8 selection:bg-[#FF007A] selection:text-white">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <div className="flex items-center gap-2 text-[#FF66B2]">
            <Calendar className="w-5 h-5" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider">AI Practice Planner</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Adaptive Practice Schedule</h1>
          <p className="mt-1 text-sm text-slate-400">
            Generate an automated practice roadmap based on your target interview date.
          </p>
        </div>

        {/* Schedule Setup Controls */}
        <div className="bg-[#0B130E]/80 border border-[#18271C] rounded-3xl p-6 shadow-xl flex flex-col sm:flex-row items-end justify-between gap-4 backdrop-blur-md">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Target Interview Date</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#060B08] border border-[#18271C] text-slate-100 text-sm focus:outline-none focus:border-[#FF007A]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Preparation Window</label>
              <select
                value={daysCount}
                onChange={(e) => setDaysCount(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-[#060B08] border border-[#18271C] text-slate-100 text-sm focus:outline-none focus:border-[#FF007A]"
              >
                <option value={3}>3 Days (Express Prep)</option>
                <option value={7}>7 Days (Standard Prep)</option>
                <option value={14}>14 Days (Comprehensive Prep)</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleGenerateSchedule}
            disabled={isLoading}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl font-bold bg-gradient-to-r from-[#FF007A] to-[#E0006C] hover:from-[#FF3396] hover:to-[#FF007A] disabled:opacity-50 text-white text-sm transition-all whitespace-nowrap flex items-center justify-center gap-2 shadow-lg shadow-[#FF007A]/25"
          >
            {isLoading ? (
              <span>Generating your personalized {daysCount}-day plan...</span>
            ) : (
              <span>Generate Adaptive Plan</span>
            )}
          </button>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-950/80 border border-rose-800 text-rose-300 text-sm">
            {errorMessage}
          </div>
        )}

        {/* Plan Timeline */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Your Daily Preparation Timeline ({plan ? plan.length : 0} Days)</h2>
            {plan && <span className="text-xs text-emerald-400 font-mono font-medium">Your 14-day plan is ready.</span>}
          </div>
          <div className="space-y-3">
            {plan?.map((dayItem: any, idx: number) => (
              <div key={idx} className="bg-[#0B130E]/80 border border-[#18271C] rounded-2xl p-5 shadow-xl flex items-center justify-between gap-4 backdrop-blur-sm hover:border-[#FF007A]/40 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#060B08] border border-[#FF007A]/40 flex items-center justify-center font-mono font-bold text-[#FF66B2] text-sm shrink-0 shadow-inner">
                    D{dayItem.day}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{dayItem.topic}</h4>
                    <p className="text-xs text-slate-400">Focus: {dayItem.focus}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" /> {dayItem.duration}
                  </span>
                  {dayItem.completed ? (
                    <span className="text-xs font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-800 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Done
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        setPlan((prev) =>
                          prev ? prev.map((item, i) => (i === idx ? { ...item, completed: true } : item)) : null
                        );
                      }}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#060B08] hover:bg-[#18271C] border border-[#18271C] text-slate-300 transition-colors"
                    >
                      Mark Complete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PlannerView;
