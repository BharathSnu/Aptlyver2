import React, { useState } from 'react';
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  Award,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Brain,
  Video,
  Mic,
  Target,
  ArrowRight,
  TrendingUp,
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
} from 'recharts';

interface InterviewAutopsyViewProps {
  report?: any;
  onStartNew?: () => void;
}

export const InterviewAutopsyView: React.FC<InterviewAutopsyViewProps> = ({ report, onStartNew }) => {
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(0);

  // Fallback demo data if report is not yet passed from session
  const defaultReport = {
    overall_scores: {
      overall: 86.5,
      answer_quality: 88.0,
      communication: 84.0,
      visual_presence: 85.0,
      confidence: 89.0,
    },
    meta: {
      duration: '10:00',
      role: 'Senior Full Stack Engineer',
      date: new Date().toLocaleDateString(),
      total_questions: 3,
      follow_ups: 2,
      topics_covered: ['System Design & Scalability', 'React Architecture & Performance', 'FastAPI & Async Pipelines'],
      depth: 'Deep Probe',
    },
    swot_analysis: {
      strengths: [
        { item: 'Structured STAR Framework', evidence: 'Directly linked technical choices to business outcomes' },
        { item: 'Exceptional Technical Relevance', evidence: 'Accurately explained microservices trade-offs' },
      ],
      weaknesses: [
        { item: 'Minor Pause Gaps', evidence: 'Detected 3 hesitation gaps during complex algorithm explanation' },
      ],
      opportunities: [
        { item: 'Quantify Scale', how: 'Include specific throughput numbers (e.g. RPS, latency targets)' },
      ],
      threats: [
        { item: 'Transient Eye Contact Shift', severity: 'low' },
      ],
    },
    questions: [
      {
        question: 'Can you describe a challenging distributed system architecture you designed recently?',
        answer: 'I designed an async task distribution service using FastAPI, Celery, and Redis. We reduced endpoint latency from 450ms to 85ms by offloading image processing tasks to background workers.',
        score: 92,
        is_follow_up: false,
        what_done_well: 'Extremely clear problem-solution framing with concrete latency metrics.',
        what_was_missing: 'Could elaborate more on failure handling when Redis broker goes down.',
        suggested_better_answer: 'I architected an asynchronous event-driven pipeline leveraging FastAPI, Redis queues, and Celery workers. To prevent data loss during worker crash, we implemented dead-letter queues.',
        concepts: ['System Architecture', 'Async Processing', 'Redis'],
      },
      {
        question: 'You mentioned using Redis queues. How did you validate that Redis was the right choice over RabbitMQ or Kafka?',
        answer: 'Redis provided memory-speed queueing with simple data structure support, which matched our sub-100ms SLA without the operational complexity of Kafka cluster management.',
        score: 88,
        is_follow_up: true,
        parent_question: 'Can you describe a challenging distributed system architecture...',
        what_done_well: 'Strong trade-off justification contrasting performance vs operational overhead.',
        what_was_missing: 'Mention durability trade-offs explicitly.',
        suggested_better_answer: 'We chose Redis for low latency and simple key-value structures. However, for guaranteed persistence across nodes, RabbitMQ with durable queues would be preferable.',
        concepts: ['Message Queues', 'Trade-off Analysis'],
      },
      {
        question: 'How do you handle class imbalance or memory leaks in long-running React frontend applications?',
        answer: 'We profile memory using Chrome DevTools allocation timelines, cleanup WebSocket listeners on component unmount, and use virtualized lists for multi-thousand item datasets.',
        score: 85,
        is_follow_up: false,
        what_done_well: 'Solid frontend performance knowledge and clear cleanup patterns.',
        what_was_missing: 'Details on garbage collection triggers.',
        suggested_better_answer: 'To prevent memory leaks, we strictly unbind EventEmitters in useEffect cleanup functions and utilize WeakMap references where appropriate.',
        concepts: ['React Lifecycle', 'Memory Management'],
      },
    ],
    timeline: [
      { time: '00:00', label: 'Intro & Role Context', score: 85 },
      { time: '02:30', label: 'System Design Question', score: 92 },
      { time: '04:15', label: 'Deep Follow-Up: Redis Trade-offs', score: 88 },
      { time: '07:00', label: 'Frontend Performance & Memory', score: 85 },
      { time: '09:30', label: 'Executive Closing', score: 90 },
    ],
  };

  const data = report || defaultReport;
  const scores = data.overall_scores || defaultReport.overall_scores;
  const meta = data.meta || defaultReport.meta;
  const questions = data.questions || data.per_question_answers || defaultReport.questions;

  const radarData = [
    { subject: 'Answer Quality', A: scores.answer_quality || 85 },
    { subject: 'Communication', A: scores.communication || 80 },
    { subject: 'Visual Presence', A: scores.visual_presence || 85 },
    { subject: 'Confidence', A: scores.confidence || 88 },
    { subject: 'Technical Relevance', A: 90 },
    { subject: 'JD Alignment', A: 87 },
  ];

  return (
    <div className="min-h-screen bg-[#05070A] text-slate-100 p-6 sm:p-8 font-sans selection:bg-[#00F0FF] selection:text-black">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Autopsy Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#0B0F17]/90 border border-[#151D2A] p-6 rounded-3xl backdrop-blur-xl shadow-2xl">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#00F0FF]/10 text-[#00F0FF] border border-[#00F0FF]/30 flex items-center gap-1.5">
                <Brain className="w-3.5 h-3.5" /> POST-SESSION AUTOPSY TELEMETRY
              </span>
              <span className="text-xs text-slate-400 font-mono">TIMESTAMP: {meta.date}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
              Interview Forensic Autopsy
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 font-mono">
              TARGET ROLE: <span className="text-slate-200 font-semibold">{meta.role}</span> • PROBE DEPTH: <span className="text-[#00F0FF] font-semibold">{meta.depth}</span>
            </p>
          </div>

          {onStartNew && (
            <button
              onClick={onStartNew}
              className="px-6 py-3 rounded-xl font-display font-bold bg-gradient-to-r from-[#0066FF] via-[#7000FF] to-[#00F0FF] hover:from-[#00F0FF] hover:to-[#0066FF] hover:text-black text-white shadow-lg shadow-cyan-500/20 transition-all text-xs sm:text-sm flex items-center gap-2"
            >
              LAUNCH NEW SESSION <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Section A: Overview Cards & Radar Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Executive Summary Cards (7 cols) */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4 font-mono">
            <div className="bg-[#0B0F17]/90 border border-[#151D2A] p-5 rounded-2xl flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">OVERALL SCORE</span>
              <div className="my-2">
                <span className="text-3xl font-display font-black text-transparent bg-clip-text bg-gradient-to-r from-[#00F0FF] via-[#7000FF] to-white">
                  {scores.overall}%
                </span>
              </div>
              <span className="text-[11px] text-emerald-400 font-bold">EXCEPTIONAL VERDICT</span>
            </div>

            <div className="bg-[#0B0F17]/90 border border-[#151D2A] p-5 rounded-2xl flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">SESSION DURATION</span>
              <div className="my-2">
                <span className="text-2xl font-bold text-white">{meta.duration}</span>
              </div>
              <span className="text-[11px] text-slate-500">TIMED BOUNDARY MET</span>
            </div>

            <div className="bg-[#0B0F17]/90 border border-[#151D2A] p-5 rounded-2xl flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">QUESTIONS / PROBES</span>
              <div className="my-2">
                <span className="text-2xl font-bold text-[#00F0FF]">
                  {meta.total_questions} <span className="text-xs font-normal text-slate-400">({meta.follow_ups} follow-ups)</span>
                </span>
              </div>
              <span className="text-[11px] text-cyan-400 font-medium">DYNAMIC DEEP PROBE</span>
            </div>

            <div className="bg-[#0B0F17]/90 border border-[#151D2A] p-5 rounded-2xl flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">ANSWER QUALITY</span>
              <div className="my-2">
                <span className="text-2xl font-bold text-white">{scores.answer_quality}%</span>
              </div>
              <span className="text-[11px] text-slate-400">STAR STRUCTURED</span>
            </div>

            <div className="bg-[#0B0F17]/90 border border-[#151D2A] p-5 rounded-2xl flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">SPEECH PACING</span>
              <div className="my-2">
                <span className="text-2xl font-bold text-white">{scores.communication}%</span>
              </div>
              <span className="text-[11px] text-slate-400">145 WPM PACING</span>
            </div>

            <div className="bg-[#0B0F17]/90 border border-[#151D2A] p-5 rounded-2xl flex flex-col justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">VISUAL CONFIDENCE</span>
              <div className="my-2">
                <span className="text-2xl font-bold text-violet-400">{scores.confidence}%</span>
              </div>
              <span className="text-[11px] text-emerald-400 font-bold">85% EYE CONTACT</span>
            </div>
          </div>

          {/* Performance Radar Chart (5 cols) */}
          <div className="lg:col-span-5 bg-[#0B0F17]/90 border border-[#151D2A] p-6 rounded-3xl backdrop-blur-xl flex flex-col justify-between">
            <h3 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-[#00F0FF]" /> COMPETENCY BREAKDOWN RADAR
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#151D2A" />
                  <PolarAngleAxis dataKey="subject" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Radar name="Candidate" dataKey="A" stroke="#00F0FF" fill="#00F0FF" fillOpacity={0.25} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Section B: Dynamic Progression Timeline */}
        <div className="bg-[#0B0F17]/90 border border-[#151D2A] p-6 rounded-3xl shadow-xl space-y-4">
          <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#00F0FF]" /> INTERVIEW PROGRESSION & SCORE TIMELINE
          </h3>
          <div className="h-44 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={defaultReport.timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="#151D2A" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis domain={[50, 100]} stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#05070A', borderColor: '#151D2A', borderRadius: '12px', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="score" stroke="#00F0FF" strokeWidth={3} dot={{ fill: '#00F0FF', r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Section C: Question-by-Question Deep Autopsy */}
        <div className="space-y-4">
          <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#00F0FF]" /> FORENSIC QUESTION-BY-QUESTION EVALUATION
          </h3>

          <div className="space-y-4">
            {questions.map((q: any, idx: number) => {
              const isOpen = expandedQuestion === idx;
              return (
                <div
                  key={idx}
                  className="bg-[#0B0F17]/90 border border-[#151D2A] rounded-2xl overflow-hidden transition-all duration-200"
                >
                  <button
                    onClick={() => setExpandedQuestion(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between hover:bg-[#151D2A]/30 transition-colors"
                  >
                    <div className="flex items-center gap-3 pr-4">
                      <span className="w-7 h-7 rounded-lg bg-[#00F0FF]/10 border border-[#00F0FF]/30 text-[#00F0FF] text-xs font-mono font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-2 font-mono">
                          {q.is_follow_up && (
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-950 text-amber-400 border border-amber-800 px-2 py-0.5 rounded">
                              Dynamic Follow-Up
                            </span>
                          )}
                          <span className="text-xs text-slate-400">Score: {q.score || 85}%</span>
                        </div>
                        <h4 className="text-sm sm:text-base font-display font-bold text-white mt-0.5">
                          "{q.question || q.question_text}"
                        </h4>
                      </div>
                    </div>

                    {isOpen ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                  </button>

                  {isOpen && (
                    <div className="p-6 border-t border-[#151D2A] bg-[#05070A]/80 space-y-5 text-xs sm:text-sm font-sans">
                      {/* Candidate Answer */}
                      <div>
                        <span className="text-xs font-mono font-bold uppercase text-slate-400 block mb-1">
                          CANDIDATE TRANSCRIBED ANSWER:
                        </span>
                        <div className="p-4 rounded-xl bg-[#05070A] border border-[#151D2A] text-slate-200 italic leading-relaxed">
                          "{q.answer || q.answer_text || 'Detailed answer transcript recorded.'}"
                        </div>
                      </div>

                      {/* Diagnostic Breakdown Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-800/40 text-emerald-300">
                          <span className="font-mono font-bold flex items-center gap-1.5 mb-1 text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" /> WHAT WAS DONE WELL
                          </span>
                          <p className="text-xs leading-relaxed">{q.what_done_well || 'Strong structure and clear technical vocabulary.'}</p>
                        </div>

                        <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-800/40 text-amber-300">
                          <span className="font-mono font-bold flex items-center gap-1.5 mb-1 text-amber-400">
                            <AlertTriangle className="w-4 h-4" /> AREAS FOR IMPROVEMENT
                          </span>
                          <p className="text-xs leading-relaxed">{q.what_was_missing || 'Include explicit quantitative metrics or SLA trade-offs.'}</p>
                        </div>
                      </div>

                      {/* Suggested Upgrade Answer */}
                      {q.suggested_better_answer && (
                        <div className="p-4 rounded-xl bg-[#00F0FF]/5 border border-[#00F0FF]/20 text-cyan-200">
                          <span className="font-mono font-bold flex items-center gap-1.5 mb-1 text-[#00F0FF]">
                            <Sparkles className="w-4 h-4" /> AI RECOMMENDED RE-STRUCTURE:
                          </span>
                          <p className="leading-relaxed text-xs">"{q.suggested_better_answer}"</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Section D: AI Final Assessment & Strategic Next Steps */}
        <div className="bg-[#0B0F17]/90 border border-[#151D2A] p-6 sm:p-8 rounded-3xl shadow-2xl space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-6 h-6 text-[#00F0FF]" />
            <h3 className="text-lg font-display font-extrabold text-white">Forensic Executive Verdict & Next Steps</h3>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
            The candidate demonstrates exceptional technical architecture clarity and structured STAR communication. Minor areas for improvement include explicitly stating SLA trade-offs during live follow-up questions and maintaining consistent eye contact during complex algorithm formulation.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 font-mono">
            <div className="p-4 rounded-xl bg-[#05070A] border border-[#151D2A]">
              <span className="text-[10px] font-bold text-[#00F0FF] uppercase tracking-wider block mb-1">KEY STRENGTH</span>
              <p className="text-xs text-slate-300 font-sans">FastAPI microservices & async Redis queue architecture rationale.</p>
            </div>
            <div className="p-4 rounded-xl bg-[#05070A] border border-[#151D2A]">
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block mb-1">PRIMARY GROWTH AREA</span>
              <p className="text-xs text-slate-300 font-sans">Explicit failover/durability trade-offs when questioned deeply.</p>
            </div>
            <div className="p-4 rounded-xl bg-[#05070A] border border-[#151D2A]">
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block mb-1">RECOMMENDED DRILL</span>
              <p className="text-xs text-slate-300 font-sans">Practice 10-minute System Design drill targeting failure modes.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
