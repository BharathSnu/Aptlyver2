import React, { useState } from 'react';
import { Briefcase, ArrowRight, Loader2, AlertCircle, Upload, FileText, CheckCircle2 } from 'lucide-react';
import { createSession } from '../services/api';

interface SetupWizardProps {
  onSessionCreated: (session: any) => void;
  onCancel: () => void;
}

const PRESET_JDS = [
  {
    title: 'Senior Full Stack Engineer',
    jd: 'We are seeking a Senior Full Stack Engineer with expertise in Python, FastAPI, React, TypeScript, microservices architecture, and real-time data pipelines. Responsibilities include designing scalable REST APIs, optimizing web application performance, and leading code reviews.',
    resume: '4+ years of full-stack development experience building scalable web applications using Python, JavaScript/TypeScript, React, PostgreSQL, and AWS. Proven track record of improving API latency by 35%.',
  },
  {
    title: 'Backend Python & AI Engineer',
    jd: 'Looking for a Backend Engineer with strong mastery of Python, LLM orchestration, async processing, Celery, Redis, PostgreSQL, and Docker. Experience building AI agents, RAG systems, and RESTful APIs required.',
    resume: '3+ years experience as a Backend Software Engineer. Built production RAG pipelines using LangChain, OpenAI API, and FastAPI. Optimised vector database searches for high throughput.',
  },
  {
    title: 'Senior Frontend Developer (React/TS)',
    jd: 'Seeking a Senior Frontend Specialist to architect modern web applications with React 18+, TypeScript, Tailwind CSS, Vite, and state management. Strong focus on visual excellence, accessible UI/UX, and component modularity.',
    resume: '5 years specializing in modern frontend engineering with React, Next.js, and TypeScript. Expert in CSS architecture, WebSockets, and performance profiling.',
  },
  {
    title: 'Technical Product Manager',
    jd: 'Seeking a Technical PM to bridge engineering and business strategy. Responsibilities include defining product roadmaps, conducting customer discovery, writing technical PRDs, and running agile sprints.',
    resume: 'Lead PM with 4 years experience launching SaaS products. Managed cross-functional teams of 12 engineers and designers. Data-driven decision maker skilled in SQL and telemetry analytics.',
  },
];

export const SetupWizard: React.FC<SetupWizardProps> = ({ onSessionCreated, onCancel }) => {
  const [roleTitle, setRoleTitle] = useState(PRESET_JDS[0].title);
  const [jdText, setJdText] = useState(PRESET_JDS[0].jd);
  const [resumeText, setResumeText] = useState(PRESET_JDS[0].resume);

  const [interviewType, setInterviewType] = useState<'Mixed' | 'Technical' | 'Behavioral' | 'HR'>('Mixed');
  const [durationMinutes, setDurationMinutes] = useState<number | 'adaptive'>(10);
  const [difficulty, setDifficulty] = useState('medium');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setResumeText(content);
      }
    };
    reader.readAsText(file);
  };

  const handleApplyPreset = (preset: typeof PRESET_JDS[0]) => {
    setRoleTitle(preset.title);
    setJdText(preset.jd);
    setResumeText(preset.resume);
    setFileName(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jdText.trim() || !roleTitle.trim()) {
      setError('Please fill in both Role Title and Job Description.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const session = await createSession({
        role_title: roleTitle,
        jd_text: jdText,
        resume_text: resumeText || undefined,
        interview_type: interviewType,
        duration_minutes: durationMinutes,
        question_count: durationMinutes === 'adaptive' ? 5 : Math.max(3, Math.floor(Number(durationMinutes) / 2)),
        difficulty: difficulty,
      });

      onSessionCreated(session);
    } catch (err: any) {
      console.error('Setup error:', err);
      setError(err.message || 'Failed to initialize session. Please verify backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05070A] text-slate-100 py-12 px-4 flex flex-col justify-center items-center selection:bg-[#00F0FF] selection:text-black font-sans">
      <div className="w-full max-w-3xl bg-[#0B0F17]/90 border border-[#151D2A] rounded-3xl p-8 sm:p-10 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-[#151D2A] pb-6 mb-8">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#00F0FF]">// STEP 01: SIMULATION PARAMETERS</span>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-white flex items-center gap-3 mt-1">
              <Briefcase className="w-7 h-7 text-[#00F0FF]" /> Target Job Configuration
            </h2>
          </div>
          <button
            onClick={onCancel}
            className="text-slate-400 hover:text-white text-xs font-mono transition-colors"
          >
            CANCEL
          </button>
        </div>

        {/* Presets Quick Select */}
        <div className="mb-6">
          <span className="block text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">
            PRESET ROLE TEMPLATES
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PRESET_JDS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`p-2.5 rounded-xl border text-left text-xs font-medium transition-all ${
                  roleTitle === preset.title
                    ? 'bg-[#00F0FF]/10 border-[#00F0FF] text-[#00F0FF] font-bold shadow-lg shadow-cyan-500/10'
                    : 'bg-[#05070A] border-[#151D2A] text-slate-400 hover:border-slate-700 hover:text-white'
                }`}
              >
                {preset.title.split(' ')[0]} {preset.title.split(' ')[1]}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-800 text-red-300 text-xs font-mono flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Role Title */}
          <div>
            <label className="block text-xs font-mono font-bold uppercase text-slate-300 mb-2">Target Job Role Title</label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g. Senior Frontend Specialist, Machine Learning Engineer"
              className="w-full px-4 py-3 rounded-xl bg-[#05070A] border border-[#151D2A] text-slate-100 focus:outline-none focus:border-[#00F0FF] transition-colors text-sm"
              required
            />
          </div>

          {/* Job Description */}
          <div>
            <label className="block text-xs font-mono font-bold uppercase text-slate-300 mb-2">Job Description (JD Requirements)</label>
            <textarea
              rows={4}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste job description requirements, responsibilities, and qualifications..."
              className="w-full px-4 py-3 rounded-xl bg-[#05070A] border border-[#151D2A] text-slate-100 focus:outline-none focus:border-[#00F0FF] transition-colors text-sm resize-none"
              required
            />
          </div>

          {/* Resume / Candidate Info */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-mono font-bold uppercase text-slate-300">
                Candidate Resume Profile <span className="text-slate-500 font-normal">(Optional)</span>
              </label>

              <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs text-[#00F0FF] hover:text-white font-mono bg-[#00F0FF]/10 border border-[#00F0FF]/30 px-3 py-1 rounded-lg">
                <Upload className="w-3.5 h-3.5" /> Upload Resume (.txt)
                <input type="file" accept=".txt,.md,.text" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            {fileName && (
              <div className="mb-2 p-2 rounded-lg bg-[#05070A] border border-[#00F0FF]/40 text-xs font-mono text-[#00F0FF] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#00F0FF]" />
                <span>Uploaded: {fileName}</span>
              </div>
            )}

            <textarea
              rows={3}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste candidate resume summary or upload file..."
              className="w-full px-4 py-3 rounded-xl bg-[#05070A] border border-[#151D2A] text-slate-100 focus:outline-none focus:border-[#00F0FF] transition-colors text-sm resize-none"
            />
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
            <div>
              <label className="block text-xs font-mono font-bold text-slate-400 mb-2 uppercase">Interview Focus</label>
              <select
                value={interviewType}
                onChange={(e: any) => setInterviewType(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#05070A] border border-[#151D2A] text-slate-200 text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
              >
                <option value="Mixed">Mixed (Balanced)</option>
                <option value="Technical">Technical Deep Dive</option>
                <option value="Behavioral">Behavioral (STAR)</option>
                <option value="HR">HR / Culture Fit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-slate-400 mb-2 uppercase">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#05070A] border border-[#151D2A] text-slate-200 text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
              >
                <option value="easy">Junior / Easy</option>
                <option value="medium">Mid-Level / Medium</option>
                <option value="hard">Senior / Hard</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-slate-400 mb-2 uppercase">Session Duration</label>
              <select
                value={durationMinutes}
                onChange={(e) => {
                  const val = e.target.value;
                  setDurationMinutes(val === 'adaptive' ? 'adaptive' : Number(val));
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-[#05070A] border border-[#151D2A] text-slate-200 text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
              >
                <option value={5}>5 Minutes (Express)</option>
                <option value={10}>10 Minutes (Standard)</option>
                <option value={20}>20 Minutes (Deep Dive)</option>
                <option value={30}>30 Minutes (Comprehensive)</option>
                <option value={45}>45 Minutes (Executive)</option>
                <option value={60}>60 Minutes (Full Panel)</option>
                <option value="adaptive">Adaptive / Dynamic Duration</option>
              </select>
            </div>
          </div>

          <div className="pt-6 border-t border-[#151D2A] flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-display font-bold text-sm text-white bg-gradient-to-r from-[#0066FF] via-[#7000FF] to-[#00F0FF] hover:from-[#00F0FF] hover:to-[#0066FF] hover:text-black shadow-lg shadow-cyan-500/25 transition-all duration-200 flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> Analyzing Role & Generating Questions...
                </>
              ) : (
                <>
                  GENERATE INTERVIEW SESSION <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
