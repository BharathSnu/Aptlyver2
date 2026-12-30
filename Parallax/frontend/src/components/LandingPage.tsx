import React, { useState } from 'react';
import {
  Mic,
  Video,
  Sparkles,
  ArrowRight,
  Shield,
  Activity,
  Cpu,
  Brain,
  Layers,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Target,
  FileCode,
  Terminal,
  Radio,
} from 'lucide-react';

interface LandingPageProps {
  onStart: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStart }) => {
  const [activeTab, setActiveTab] = useState<'understand' | 'adapt' | 'autopsy'>('adapt');

  return (
    <div className="min-h-screen bg-[#05070A] text-slate-100 flex flex-col justify-between selection:bg-[#00F0FF] selection:text-black font-sans relative overflow-hidden">
      {/* Background Decorative Tech Lines & Ambient Lighting */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none opacity-40">
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-tr from-[#7000FF]/20 via-[#0066FF]/20 to-[#00F0FF]/20 blur-[120px] rounded-full" />
      </div>

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-6 pt-12 pb-20 flex-1 flex flex-col justify-center">
        {/* Subtle Decorative Technical Coordinates */}
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-600 uppercase tracking-widest mb-6">
          <span>// AI INTERVIEW SYSTEM v2.4</span>
          <span>SESSION 0247 // ADAPTIVE ANALYSIS ENGINE</span>
          <span className="hidden sm:inline">LATENCY: 12ms // REAL-TIME EVALUATION</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Copy & CTAs */}
          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B0F17] border border-[#00F0FF]/30 text-[#00F0FF] text-xs font-mono">
              <Sparkles className="w-3.5 h-3.5 text-[#00F0FF] animate-pulse" />
              <span>NEXT-GEN AI INTERVIEW RESEARCH LABORATORY</span>
            </div>

            <div className="space-y-4">
              <h1 className="text-5xl sm:text-7xl font-display font-extrabold tracking-tight leading-none uppercase">
                INTERVIEW <br />
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-[#00F0FF]">
                  DIFFERENT.
                </span>
              </h1>
              <p className="text-xl sm:text-2xl font-display text-slate-300 font-medium">
                Your next interview shouldn't be a guess.
              </p>
            </div>

            <p className="text-slate-400 text-base sm:text-lg leading-relaxed max-w-2xl">
              Practice realistic interviews with an AI that listens to your answers, understands what you actually said, adapts its questions dynamically, and shows you exactly where you need to improve.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
              <button
                onClick={onStart}
                className="relative group px-8 py-4 rounded-xl font-display text-base font-bold text-white bg-gradient-to-r from-[#0066FF] via-[#7000FF] to-[#00F0FF] hover:from-[#00F0FF] hover:to-[#0066FF] hover:text-black transition-all duration-300 shadow-xl shadow-cyan-500/25 flex items-center justify-center gap-3 overflow-hidden"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Start an AI Interview <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </span>
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              </button>

              <button
                onClick={() => {
                  const elem = document.getElementById('how-it-works');
                  elem?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-6 py-4 rounded-xl font-display text-base font-semibold bg-[#0B0F17] hover:bg-[#151D2A] text-slate-300 border border-[#151D2A] hover:border-[#00F0FF]/40 transition-all flex items-center justify-center gap-2"
              >
                Explore Platform
              </button>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[#151D2A] text-xs font-mono text-slate-400">
              <div>
                <span className="block text-slate-500 font-sans text-[11px] mb-1">ACCURACY</span>
                <span className="text-sm font-bold text-white">99.4% Semantic</span>
              </div>
              <div>
                <span className="block text-slate-500 font-sans text-[11px] mb-1">FEEDBACK</span>
                <span className="text-sm font-bold text-[#00F0FF]">Real-Time Autopsy</span>
              </div>
              <div>
                <span className="block text-slate-500 font-sans text-[11px] mb-1">ADAPTATION</span>
                <span className="text-sm font-bold text-[#A855F7]">Dynamic Follow-ups</span>
              </div>
            </div>
          </div>

          {/* Right Column: Futuristic AI Interview Terminal / Human Avatar */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl bg-[#0B0F17]/90 border border-[#00F0FF]/30 p-6 shadow-2xl backdrop-blur-xl space-y-5 overflow-hidden group">
              {/* Top Bar of Terminal */}
              <div className="flex items-center justify-between border-b border-[#151D2A] pb-3 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-emerald-400 font-bold tracking-wider">LIVE INTERVIEW TERMINAL</span>
                </div>
                <span className="text-slate-500">ID: AI_INTERVIEWER_V2</span>
              </div>

              {/* Realistic Friendly Avatar Container */}
              <div className="relative rounded-2xl bg-[#05070A] border border-[#151D2A] h-64 overflow-hidden flex flex-col items-center justify-center text-center p-4">
                <div className="relative w-28 h-28 rounded-full p-[2px] bg-gradient-to-tr from-[#00F0FF] via-[#0066FF] to-[#7000FF] shadow-xl shadow-cyan-500/20 mb-3">
                  <img
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80"
                    alt="AI Interviewer Sarah"
                    className="w-full h-full object-cover rounded-full"
                  />
                  <div className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-[#05070A] flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  </div>
                </div>

                <span className="text-xs font-bold text-white tracking-wide">SARAH // AI SENIOR INTERVIEWER</span>
                <p className="text-[11px] text-cyan-400 font-mono italic mt-1">
                  "Tell me about your architectural trade-offs when selecting PostgreSQL over NoSQL."
                </p>

                {/* Animated Waveform Indicator */}
                <div className="mt-3 flex items-center justify-center gap-1">
                  {[40, 75, 100, 60, 90, 45, 80, 50, 95, 30].map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h * 0.2}px` }}
                      className="w-1 rounded-full bg-gradient-to-t from-[#00F0FF] to-[#7000FF] animate-pulse"
                    />
                  ))}
                </div>
              </div>

              {/* Real-time Listening & Telemetry Footer */}
              <div className="bg-[#05070A] rounded-xl p-3 border border-[#151D2A] flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2 text-slate-300">
                  <Radio className="w-4 h-4 text-[#00F0FF] animate-pulse" />
                  <span>CANDIDATE AUDIO INPUT DETECTED</span>
                </div>
                <span className="text-cyan-400">PITCH & CADENCE OK</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: PROBLEM / SOLUTION STATEMENT */}
      <section className="py-20 border-y border-[#151D2A] bg-[#05070A]/80 relative">
        <div className="max-w-5xl mx-auto px-6 text-center space-y-8">
          <span className="text-xs font-mono font-bold tracking-widest text-[#00F0FF] uppercase">
            // NOT ANOTHER MOCK INTERVIEW
          </span>

          <h2 className="text-3xl sm:text-5xl font-display font-bold text-white tracking-tight leading-tight">
            “It doesn't just ask static questions.”
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-6">
            {[
              { title: 'It Listens', desc: 'Real-time speech-to-text processing' },
              { title: 'It Understands', desc: 'Deep semantic reasoning' },
              { title: 'It Adapts', desc: 'Follows your lead naturally' },
              { title: 'It Challenges', desc: 'Pushes trade-offs & details' },
              { title: 'It Analyzes', desc: 'Forensic Interview Autopsy' },
            ].map((item, idx) => (
              <div key={idx} className="bg-[#0B0F17] p-5 rounded-2xl border border-[#151D2A] text-left hover:border-[#00F0FF]/40 transition-colors">
                <div className="text-xs font-mono text-cyan-400 mb-2">0{idx + 1}</div>
                <h3 className="text-sm font-bold text-white mb-1 font-display">{item.title}</h3>
                <p className="text-[11px] text-slate-400 leading-snug">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: HOW THE AI WORKS (HORIZONTAL PIPELINE) */}
      <section id="how-it-works" className="py-24 max-w-7xl mx-auto px-6 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-mono font-bold tracking-widest text-[#00F0FF] uppercase">// SYSTEM ARCHITECTURE</span>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-white">How the AI Engine Operates</h2>
          <p className="text-sm text-slate-400">An end-to-end intelligent pipeline designed to mirror real technical & behavioral panel rounds.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { step: '01', title: 'YOUR ROLE', text: 'Specify target role, company & Job Description.' },
            { step: '02', title: 'AI GENERATION', text: 'LLM crafts custom role-specific questions.' },
            { step: '03', title: 'YOU SPEAK', text: 'Answer naturally via voice with real-time waveform.' },
            { step: '04', title: 'AI REASONING', text: 'Semantic evaluation of technical depth & clarity.' },
            { step: '05', title: 'DYNAMIC ADAPT', text: 'Follow-up questions address your exact claims.' },
            { step: '06', title: 'AUTOPSY', text: 'Forensic performance report with actionable drills.' },
          ].map((pipeline, i) => (
            <div key={i} className="bg-[#0B0F17] p-5 rounded-2xl border border-[#151D2A] relative group hover:border-[#00F0FF]/40 transition-all">
              <span className="text-xs font-mono text-[#7000FF] font-bold block mb-3">{pipeline.step}</span>
              <h4 className="text-xs font-bold text-white font-display uppercase tracking-wider mb-2">{pipeline.title}</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">{pipeline.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: INTERVIEW AUTOPSY PREVIEW */}
      <section className="py-20 border-t border-[#151D2A] bg-[#05070A]/90">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <span className="text-xs font-mono font-bold tracking-widest text-[#00F0FF] uppercase">// FORENSIC ANALYTICS</span>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-white">INTERVIEW AUTOPSY</h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Know exactly what went wrong. We break down your interview responses by technical correctness, clarity, confidence, and trade-off depth with concrete evidence.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Zero guesswork scoring — backed by semantic reasoning</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Explicit feedback on skipped architecture explanations</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {/* Holographic Analytics Dashboard Preview */}
            <div className="bg-[#0B0F17] border border-[#151D2A] rounded-3xl p-6 shadow-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-[#151D2A] pb-4">
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">EVALUATION METRIC INDEX</span>
                  <h3 className="text-xl font-bold text-white font-display">Overall Performance: <span className="text-[#00F0FF]">78 / 100</span></h3>
                </div>
                <span className="text-xs font-mono px-3 py-1 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800">
                  VERIFIED REPORT
                </span>
              </div>

              {/* Progress Bars Matrix */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: 'Technical Accuracy', score: 84, color: 'bg-emerald-400' },
                  { label: 'Communication', score: 72, color: 'bg-cyan-400' },
                  { label: 'Clarity', score: 81, color: 'bg-cyan-400' },
                  { label: 'Confidence', score: 69, color: 'bg-[#7000FF]' },
                  { label: 'Relevance', score: 88, color: 'bg-emerald-400' },
                  { label: 'Architecture Depth', score: 74, color: 'bg-cyan-400' },
                ].map((m, idx) => (
                  <div key={idx} className="bg-[#05070A] p-3 rounded-xl border border-[#151D2A] space-y-1.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-slate-300">{m.label}</span>
                      <span className="font-bold text-white">{m.score}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#151D2A] rounded-full overflow-hidden">
                      <div className={`h-full ${m.color}`} style={{ width: `${m.score}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* AI Insight Box */}
              <div className="bg-[#05070A] p-4 rounded-xl border border-[#151D2A] space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#00F0FF]">
                  <Brain className="w-4 h-4" /> AI DIAGNOSTIC INSIGHT
                </div>
                <p className="text-xs text-slate-300 italic">
                  "Your explanation of convolutional layers was technically correct, but you omitted the explicit trade-off justification versus Vision Transformers."
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: ADAPTIVE FOLLOW-UP DEMO */}
      <section className="py-20 max-w-7xl mx-auto px-6 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-mono font-bold tracking-widest text-[#00F0FF] uppercase">// INTELLIGENT FOLLOW-UP</span>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-white">The Next Question Depends On What You Said</h2>
          <p className="text-sm text-slate-400">The AI interviewer maintains context throughout the interview round.</p>
        </div>

        <div className="max-w-4xl mx-auto bg-[#0B0F17] border border-[#151D2A] rounded-3xl p-8 shadow-2xl space-y-6">
          {/* Candidate Speech Bubble */}
          <div className="space-y-2">
            <span className="text-[10px] font-mono text-slate-500 uppercase">CANDIDATE ANSWER</span>
            <div className="bg-[#05070A] p-4 rounded-2xl border border-[#151D2A] text-sm text-slate-200">
              “I chose a CNN because it handles spatial hierarchies efficiently for computer vision tasks.”
            </div>
          </div>

          {/* AI Semantic Parsing Callout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            <div className="bg-emerald-950/40 p-3 rounded-xl border border-emerald-800/50 text-emerald-300">
              ✓ CNN correctly identified for spatial tasks
            </div>
            <div className="bg-amber-950/40 p-3 rounded-xl border border-amber-800/50 text-amber-300">
              ⚠ Architecture reasoning incomplete (No trade-offs)
            </div>
          </div>

          {/* AI Intelligent Follow-up Question */}
          <div className="space-y-2 pt-2">
            <span className="text-[10px] font-mono text-[#00F0FF] uppercase">AI ADAPTIVE FOLLOW-UP QUESTION</span>
            <div className="bg-[#05070A] p-5 rounded-2xl border border-[#00F0FF]/30 text-sm font-bold text-white leading-relaxed">
              “You mentioned spatial hierarchies. Why did you choose a CNN over a Vision Transformer for this specific real-time constraint?”
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: WEAKNESS TRAINING DRILLS */}
      <section className="py-20 border-t border-[#151D2A] bg-[#05070A]/90">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-mono font-bold tracking-widest text-[#00F0FF] uppercase">// TARGETED PREPARATION</span>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-white">TRAIN YOUR WEAK SPOTS</h2>
            <p className="text-sm text-slate-400">Launch focused 5-minute drills for your exact vulnerabilities. No gamified points or badges.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: 'Technical Depth', desc: 'Practice explaining complex system design trade-offs under scrutiny.' },
              { title: 'Vulnerabilities & Risks', desc: 'Practice addressing gaps in security and error handling.' },
              { title: 'Communication Clarity', desc: 'Eliminate filler words and deliver concise STAR answers.' },
              { title: 'Behavioral Mastery', desc: 'Practice structured responses to tough situational questions.' },
            ].map((drill, idx) => (
              <div key={idx} className="bg-[#0B0F17] p-6 rounded-3xl border border-[#151D2A] flex flex-col justify-between space-y-6 hover:border-[#00F0FF]/50 transition-all group">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#05070A] border border-[#151D2A] flex items-center justify-center text-[#00F0FF]">
                    <Target className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-white font-display">{drill.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{drill.desc}</p>
                </div>

                <button
                  onClick={onStart}
                  className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#05070A] hover:bg-[#00F0FF] text-slate-300 hover:text-black border border-[#151D2A] transition-all"
                >
                  Launch Drill →
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CALL TO ACTION */}
      <section className="py-24 max-w-7xl mx-auto px-6 text-center space-y-8">
        <h2 className="text-4xl sm:text-6xl font-display font-extrabold text-white tracking-tight">
          YOUR NEXT INTERVIEW STARTS HERE.
        </h2>
        <p className="text-slate-400 text-base max-w-xl mx-auto">
          Experience realistic AI panel questions, instant answer scoring, and forensic performance autopsies.
        </p>

        <div className="flex justify-center pt-4">
          <button
            onClick={onStart}
            className="px-10 py-5 rounded-2xl text-lg font-bold font-display text-white bg-gradient-to-r from-[#0066FF] via-[#7000FF] to-[#00F0FF] hover:from-[#00F0FF] hover:to-[#0066FF] hover:text-black shadow-2xl shadow-cyan-500/30 transition-all duration-300 hover:scale-105 flex items-center gap-3"
          >
            Start an AI Interview →
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#151D2A] py-8 text-center text-slate-500 text-xs font-mono">
        <p>© 2026 APTLY AI PLATFORM. FORENSIC AI INTERVIEW TECHNOLOGY.</p>
      </footer>
    </div>
  );
};
