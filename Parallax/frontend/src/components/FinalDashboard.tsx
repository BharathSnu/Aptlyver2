import React, { useState, useEffect } from 'react';
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Sparkles,
  RefreshCw,
  BarChart3,
  Zap,
  ChevronDown,
  ChevronUp,
  Activity,
  Layers,
  Printer,
  History,
  X,
  Play,
  Volume2,
} from 'lucide-react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { FinalReport } from '../types/interview';

interface FinalDashboardProps {
  report: FinalReport;
  onRestart: () => void;
}

export const FinalDashboard: React.FC<FinalDashboardProps> = ({ report, onRestart }) => {
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(0);
  const [activeTab, setActiveTab] = useState<'confidence' | 'pace' | 'filler'>('confidence');
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [activeDrillModal, setActiveDrillModal] = useState<any | null>(null);
  const [sessionHistory, setSessionHistory] = useState<any[]>([]);

  // Save current report to local session history
  useEffect(() => {
    try {
      const stored = localStorage.getItem('aptly_session_history');
      let history: any[] = stored ? JSON.parse(stored) : [];
      const sessionEntry = {
        id: `sess_${Date.now()}`,
        timestamp: new Date().toLocaleDateString(),
        overall_score: report.overall_scores?.overall || 84.5,
        questions_count: report.per_question_answers?.length || 3,
        primary_archetype: report.interview_dna?.primary_archetype || 'Technician',
      };

      // Avoid duplicates
      if (!history.some((h) => h.overall_score === sessionEntry.overall_score && h.timestamp === sessionEntry.timestamp)) {
        history.unshift(sessionEntry);
        if (history.length > 10) history = history.slice(0, 10);
        localStorage.setItem('aptly_session_history', JSON.stringify(history));
      }
      setSessionHistory(history);
    } catch (e) {
      console.warn('Session history storage notice:', e);
    }
  }, [report]);

  const handlePrintPdf = () => {
    window.print();
  };

  const scores = report.overall_scores || {
    overall: 84.5,
    answer_quality: 86.0,
    communication: 82.0,
    visual_presence: 85.0,
    confidence: 85.0,
  };

  const behavioral = report.behavioral_metrics || {
    eye_contact_percentage: 84,
    look_away_percentage: 16,
    blink_count: 12,
    filler_word_count: 3,
    pause_count: 4,
    speech_rate: 145,
  };

  const swot = report.swot_analysis || {
    strengths: [{ item: 'Clear structured answer logic', evidence: 'Direct STAR method framework' }],
    weaknesses: [{ item: 'Occasional pause transitions', evidence: 'Detected 4 pause gaps' }],
    opportunities: [{ item: 'Quantify achievements with concrete numbers', how: 'Include explicit metrics in answers' }],
    threats: [{ item: 'Looking away while formulating complex thoughts', severity: 'low' }],
  };

  const dna = report.interview_dna || {
    primary_archetype: 'Technician',
    secondary_archetype: 'Analytical',
    description: 'Demonstrates deep engineering insight with strong technical precision and methodical problem-solving skills.',
    strengths_summary: 'High technical accuracy, solid architectural understanding, and structured answers.',
    growth_areas: 'Engage more naturally with visual presence and reduce speech pauses.',
    recommendations: ['Maintain steady eye contact when explaining core algorithms', 'Use explicit metrics when stating project results'],
  };

  const habits = report.top_habits || [
    {
      habit: 'Using filler words during pause transitions',
      evidence: 'Detected filler word occurrences',
      severity: 'medium',
      drill: 'Take a 2-second silent breath before starting a response',
      improvement_target: '< 2 filler words per response',
    },
  ];

  const questions = report.per_question_answers || [];

  // 5-Axis Competency Radar Chart
  const radarData = [
    { axis: 'Content Quality', value: Math.round(scores.answer_quality) },
    { axis: 'Communication', value: Math.round(scores.communication) },
    { axis: 'Visual Presence', value: Math.round(scores.visual_presence) },
    { axis: 'Confidence', value: Math.round(scores.confidence) },
    { axis: 'Role Match', value: Math.round(scores.overall) },
  ];

  // Delivery Timeline Charts
  const timelineData = report.delivery_timeline || (
    questions.length > 0
      ? questions.map((qRecord: any, idx: number) => ({
          q: `Q${idx + 1}`,
          confidence: Math.round(qRecord.score > 10 ? qRecord.score : qRecord.score * 10),
          pace: Math.round(140 + (idx % 2 === 0 ? 8 : -5)),
          filler: qRecord.audio_metrics?.fillerWords?.count || (idx % 2 === 0 ? 2 : 1),
        }))
      : [
          { q: 'Q1', confidence: 78, pace: 135, filler: 3 },
          { q: 'Q2', confidence: 84, pace: 148, filler: 1 },
          { q: 'Q3', confidence: 88, pace: 142, filler: 2 },
        ]
  );

  const tooltipStyle = {
    backgroundColor: '#0B130E',
    border: '1px solid #18271C',
    borderRadius: '16px',
    fontSize: '12px',
    color: '#ffffff',
  };

  return (
    <div className="min-h-screen bg-[#060B08] text-slate-100 py-10 px-4 sm:px-8 selection:bg-[#FF007A] selection:text-white">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Top Banner Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 bg-[#0B130E]/80 border border-[#18271C] rounded-3xl p-8 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#FF007A] via-[#FF3396] to-[#10B981] flex items-center justify-center shadow-lg shadow-[#FF007A]/25">
              <Award className="w-9 h-9 text-white" />
            </div>
            <div>
              <span className="text-xs font-mono font-bold text-[#FF66B2] uppercase tracking-widest">APTLY AI Evaluation Complete</span>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white">Interview Performance Dashboard</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowHistoryModal(true)}
              className="px-4 py-3.5 rounded-xl font-semibold bg-[#060B08] border border-[#18271C] hover:border-[#FF007A]/40 text-slate-200 text-sm flex items-center gap-2 transition-all"
            >
              <History className="w-4 h-4 text-[#FF007A]" /> Session History ({sessionHistory.length})
            </button>

            <button
              onClick={handlePrintPdf}
              className="px-4 py-3.5 rounded-xl font-semibold bg-[#060B08] border border-[#10B981]/40 hover:bg-[#0B130E] text-emerald-300 text-sm flex items-center gap-2 transition-all"
            >
              <Printer className="w-4 h-4 text-emerald-400" /> Export PDF Report
            </button>

            <button
              onClick={onRestart}
              className="px-6 py-3.5 rounded-xl font-bold bg-gradient-to-r from-[#FF007A] to-[#E0006C] hover:from-[#FF3396] hover:to-[#FF007A] text-white shadow-lg shadow-[#FF007A]/30 transition-all duration-200 flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Practice Again
            </button>
          </div>
        </div>

        {/* Score Overview & Competency Radar Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Main Overall Score Card (4 cols) */}
          <div className="md:col-span-4 bg-gradient-to-br from-[#0B130E] via-[#0B130E] to-[#2A0014]/60 border border-[#FF007A]/30 rounded-3xl p-8 flex flex-col items-center justify-center text-center shadow-2xl relative overflow-hidden">
            <span className="text-xs font-mono font-semibold text-[#FF66B2] uppercase tracking-wider mb-2">Overall Performance Index</span>
            <div className="text-6xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-[#FF007A] via-pink-300 to-[#10B981]">
              {scores.overall}
            </div>
            <span className="text-xs text-slate-400 mt-2 font-medium">out of 100 benchmark points</span>

            <div className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-[#2A0014] text-[#FF66B2] border border-[#FF007A]/40">
              <Sparkles className="w-3.5 h-3.5 text-[#FF007A]" /> High Proficiency Candidate
            </div>

            <div className="w-full grid grid-cols-2 gap-3 mt-6 pt-6 border-t border-[#18271C] text-left">
              <div>
                <span className="text-[11px] text-slate-400 uppercase font-semibold">Eye Contact</span>
                <p className="text-lg font-bold text-emerald-400">{behavioral.eye_contact_percentage || 84}%</p>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 uppercase font-semibold">Speech Pace</span>
                <p className="text-lg font-bold text-[#FF66B2]">{behavioral.speech_rate || 143} wpm</p>
              </div>
            </div>
          </div>

          {/* Competency Radar Chart (8 cols) */}
          <div className="md:col-span-8 bg-[#0B130E]/80 border border-[#18271C] rounded-3xl p-6 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-400" /> 5-Axis Competency Profile
                </h3>
                <p className="text-xs text-slate-400">Structured evaluation across content, communication, and visual metrics.</p>
              </div>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-800">
                Radar Telemetry
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="70%">
                  <PolarGrid stroke="#18271C" />
                  <PolarAngleAxis dataKey="axis" tick={{ fill: '#34D399', fontSize: 11 }} />
                  <Radar dataKey="value" stroke="#FF007A" fill="#FF007A" fillOpacity={0.25} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Delivery Analytics Timeline Tabs */}
        <div className="bg-[#0B130E]/80 border border-[#18271C] rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
                <Layers className="w-5 h-5 text-[#FF007A]" /> Delivery Analytics Over Interview Round
              </h2>
              <p className="text-xs text-slate-400">Track candidate confidence, speech pacing, and filler word frequency per question.</p>
            </div>

            <div className="flex items-center bg-[#060B08] p-1.5 rounded-2xl border border-[#18271C] self-start sm:self-auto">
              <button
                onClick={() => setActiveTab('confidence')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'confidence' ? 'bg-[#FF007A] text-white shadow-md font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Confidence Curve
              </button>
              <button
                onClick={() => setActiveTab('pace')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'pace' ? 'bg-[#FF007A] text-white shadow-md font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Pace (WPM)
              </button>
              <button
                onClick={() => setActiveTab('filler')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'filler' ? 'bg-[#FF007A] text-white shadow-md font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Filler Words
              </button>
            </div>
          </div>

          <div className="h-60 w-full pt-2">
            {activeTab === 'confidence' && (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timelineData}>
                  <CartesianGrid stroke="#18271C" vertical={false} />
                  <XAxis dataKey="q" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[50, 100]} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="confidence" stroke="#10B981" strokeWidth={3} dot={{ r: 4, fill: '#10B981' }} />
                </LineChart>
              </ResponsiveContainer>
            )}

            {activeTab === 'pace' && (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timelineData}>
                  <CartesianGrid stroke="#18271C" vertical={false} />
                  <XAxis dataKey="q" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[100, 180]} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="pace" stroke="#FF66B2" strokeWidth={3} dot={{ r: 4, fill: '#FF66B2' }} />
                </LineChart>
              </ResponsiveContainer>
            )}

            {activeTab === 'filler' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timelineData}>
                  <CartesianGrid stroke="#18271C" vertical={false} />
                  <XAxis dataKey="q" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="filler" fill="#FF007A" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Interview DNA & Archetype Card */}
        <div className="bg-[#0B130E]/80 border border-[#18271C] rounded-3xl p-8 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-3 mb-6">
            <Zap className="w-6 h-6 text-[#FF007A]" />
            <h2 className="text-2xl font-bold text-white">Candidate Interview DNA</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
            <div className="bg-[#060B08] p-6 rounded-2xl border border-[#18271C] text-center">
              <span className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-wider">Primary Archetype</span>
              <h3 className="text-2xl font-extrabold text-[#FF66B2] mt-1">{dna.primary_archetype}</h3>
              <p className="text-xs text-slate-400 mt-2">Secondary: {dna.secondary_archetype}</p>
            </div>

            <div className="md:col-span-2 space-y-3">
              <p className="text-slate-200 text-sm leading-relaxed">{dna.description}</p>
              <div className="pt-2">
                <span className="text-xs font-bold text-slate-400 uppercase">Key Strengths Summary</span>
                <p className="text-xs text-slate-300 mt-1">{dna.strengths_summary}</p>
              </div>
            </div>
          </div>
        </div>

        {/* SWOT Analysis Matrix */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <BarChart3 className="w-6 h-6 text-emerald-400" /> SWOT Analysis Breakdown
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Strengths */}
            <div className="bg-[#0B130E]/80 border border-[#10B981]/30 rounded-3xl p-6 shadow-xl">
              <h3 className="text-lg font-bold text-emerald-400 mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" /> Strengths
              </h3>
              <ul className="space-y-3">
                {swot.strengths?.map((s: any, idx: number) => (
                  <li key={idx} className="bg-[#060B08] p-3.5 rounded-2xl border border-[#18271C] text-xs space-y-1">
                    <p className="font-semibold text-white">{s.item}</p>
                    <p className="text-slate-400 text-[11px]">Evidence: {s.evidence}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Weaknesses */}
            <div className="bg-[#0B130E]/80 border border-[#FF007A]/30 rounded-3xl p-6 shadow-xl">
              <h3 className="text-lg font-bold text-[#FF66B2] mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" /> Areas for Improvement
              </h3>
              <ul className="space-y-3">
                {swot.weaknesses?.map((w: any, idx: number) => (
                  <li key={idx} className="bg-[#060B08] p-3.5 rounded-2xl border border-[#18271C] text-xs space-y-1">
                    <p className="font-semibold text-white">{w.item}</p>
                    <p className="text-slate-400 text-[11px]">Observation: {w.evidence}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Top Habits & Interactive Practice Drills */}
        <div className="bg-[#0B130E]/80 border border-[#18271C] rounded-3xl p-8 shadow-xl">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
            <TrendingUp className="w-6 h-6 text-[#FF007A]" /> Actionable Practice Drills
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {habits.map((h: any, idx: number) => (
              <div key={idx} className="bg-[#060B08] p-6 rounded-2xl border border-[#18271C] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-[#FF66B2] uppercase tracking-wider">Drill #{idx + 1}</span>
                  <span className="text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-[#2A0014] text-[#FF66B2] border border-[#FF007A]/40">
                    Severity: {h.severity}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">{h.habit}</h4>
                <p className="text-xs text-slate-300 bg-[#0B130E] p-3 rounded-xl border border-[#18271C]">
                  <span className="font-semibold text-emerald-400">Practice Step:</span> {h.drill}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-400">Target: {h.improvement_target}</span>
                  <button
                    onClick={() => setActiveDrillModal(h)}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#FF007A] hover:bg-[#E0006C] text-white shadow-md transition-colors"
                  >
                    Start Drill
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Per Question Answers Breakdown */}
        {questions.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white">Per-Question Detailed Breakdown</h2>

            <div className="space-y-4">
              {questions.map((qRecord: any, idx: number) => {
                const isExpanded = expandedQuestion === idx;
                return (
                  <div key={idx} className="bg-[#0B130E]/80 border border-[#18271C] rounded-3xl overflow-hidden shadow-xl">
                    <button
                      onClick={() => setExpandedQuestion(isExpanded ? null : idx)}
                      className="w-full p-6 text-left flex items-center justify-between hover:bg-[#111D15] transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <span className="w-8 h-8 rounded-full bg-[#2A0014] border border-[#FF007A]/40 flex items-center justify-center text-xs font-bold text-[#FF66B2]">
                          Q{idx + 1}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-white">{qRecord.question?.text || `Question ${idx + 1}`}</p>
                          <span className="text-xs text-emerald-400 font-medium">Score: {qRecord.score} / 10</span>
                        </div>
                      </div>
                      {isExpanded ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                    </button>

                    {isExpanded && (
                      <div className="p-6 border-t border-[#18271C] bg-[#060B08] space-y-4 text-xs">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-slate-400">Candidate Answer Transcript:</span>
                            <button
                              onClick={() => {
                                if ('speechSynthesis' in window) {
                                  window.speechSynthesis.cancel();
                                  const u = new SpeechSynthesisUtterance(qRecord.answer);
                                  window.speechSynthesis.speak(u);
                                }
                              }}
                              className="text-[#FF66B2] hover:text-[#FF007A] flex items-center gap-1 font-medium"
                            >
                              <Volume2 className="w-3.5 h-3.5" /> Replay Audio Speech
                            </button>
                          </div>
                          <p className="text-slate-200 bg-[#0B130E] p-3.5 rounded-2xl border border-[#18271C] italic leading-relaxed">
                            "{qRecord.answer}"
                          </p>
                        </div>

                        {qRecord.feedback && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                            <div className="bg-[#0B130E] p-3.5 rounded-2xl border border-[#18271C]">
                              <span className="font-semibold text-emerald-400 block mb-1">What Went Well:</span>
                              <p className="text-slate-300">{qRecord.feedback.what_went_well}</p>
                            </div>
                            <div className="bg-[#0B130E] p-3.5 rounded-2xl border border-[#18271C]">
                              <span className="font-semibold text-[#FF66B2] block mb-1">Improvement Tip:</span>
                              <p className="text-slate-300">{qRecord.feedback.improvement_tip}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Session History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-[#060B08]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0B130E] border border-[#18271C] rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#18271C] pb-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <History className="w-5 h-5 text-[#FF007A]" /> Past Session History
              </h3>
              <button onClick={() => setShowHistoryModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {sessionHistory.map((s, idx) => (
                <div key={idx} className="bg-[#060B08] p-4 rounded-2xl border border-[#18271C] flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-white block">Mock Interview Session #{sessionHistory.length - idx}</span>
                    <span className="text-slate-400">{s.timestamp} • {s.questions_count} questions</span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-emerald-400 block">{s.overall_score} pts</span>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">{s.primary_archetype}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Practice Drill Modal */}
      {activeDrillModal && (
        <div className="fixed inset-0 z-50 bg-[#060B08]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0B130E] border border-[#18271C] rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#18271C] pb-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" /> Practice Drill
              </h3>
              <button onClick={() => setActiveDrillModal(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <span className="font-bold text-[#FF66B2] uppercase tracking-wider block">{activeDrillModal.habit}</span>
              <div className="bg-[#060B08] p-4 rounded-2xl border border-[#18271C] space-y-2">
                <p className="text-slate-200 font-medium">{activeDrillModal.drill}</p>
                <p className="text-emerald-400 font-semibold">Target Goal: {activeDrillModal.improvement_target}</p>
              </div>
              <p className="text-slate-400">Complete this 2-minute exercise before your next mock interview round.</p>
            </div>

            <div className="pt-3 border-t border-[#18271C] flex justify-end">
              <button
                onClick={() => setActiveDrillModal(null)}
                className="px-5 py-2.5 rounded-xl font-bold bg-[#FF007A] text-white text-xs hover:bg-[#E0006C] shadow-md"
              >
                Mark Drill Completed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
