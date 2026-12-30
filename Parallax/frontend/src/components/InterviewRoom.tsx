import React, { useState, useEffect } from 'react';
import { Bot, Clock, Sparkles, Loader2, Video, CornerDownRight, Volume2, VolumeX, SkipForward, LogOut, Lightbulb, CheckCircle2 } from 'lucide-react';
import { VisionAnalyzer } from './VisionAnalyzer';
import { CameraRecorder } from './CameraRecorder';
import { InterviewerAvatar, AvatarState } from './InterviewerAvatar';
import { LiveCoachAlert } from './LiveCoachAlert';
import { submitAnswer, generateFinalReport } from '../services/api';
import { VisionMetrics, EmotionMetrics, AudioMetrics } from '../types/interview';

interface InterviewRoomProps {
  session: any;
  isDrill?: boolean;
  drillTitle?: string;
  onInterviewComplete: (finalReport: any) => void;
}

export const InterviewRoom: React.FC<InterviewRoomProps> = ({ session, isDrill = false, drillTitle, onInterviewComplete }) => {
  const [questions, setQuestions] = useState<any[]>(session.questions || []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [latestVision, setLatestVision] = useState<VisionMetrics | null>(null);
  const [latestEmotion, setLatestEmotion] = useState<EmotionMetrics | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [answersRecorded, setAnswersRecorded] = useState<any[]>([]);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [followUpBanner, setFollowUpBanner] = useState<string | null>(null);
  const [isSpeakingQuestion, setIsSpeakingQuestion] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  const currentQuestion = questions[currentIndex] || {
    id: 'q_1',
    text: 'Can you describe a challenging project you built recently?',
    type: 'behavioral',
    persona: 'Technical Lead',
  };

  // Text-To-Speech (TTS) Narrator
  const speakQuestion = (text: string) => {
    if (!ttsEnabled || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsSpeakingQuestion(true);
    utterance.onend = () => setIsSpeakingQuestion(false);
    utterance.onerror = () => setIsSpeakingQuestion(false);

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (currentQuestion && currentQuestion.text) {
      speakQuestion(currentQuestion.text);
    }
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentIndex, currentQuestion]);

  const getAvatarState = (): AvatarState => {
    if (isEvaluating) return 'thinking';
    if (isRecording) return 'listening';
    if (isSpeakingQuestion) return 'speaking';
    return 'encouraging';
  };

  useEffect(() => {
    const timer = setInterval(() => setElapsedTime((prev) => prev + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  const isAdaptive = session.duration_minutes === 'adaptive';
  const durationSec = isAdaptive ? 600 : (Number(session.duration_minutes || 10) * 60);
  const remainingSec = Math.max(0, durationSec - elapsedTime);

  useEffect(() => {
    if (!isAdaptive && remainingSec <= 0 && !isEvaluating) {
      handleFinishEarly();
    }
  }, [remainingSec, isAdaptive, isEvaluating]);

  const handleVisionAnalysis = (vision: VisionMetrics, emotion: EmotionMetrics) => {
    setLatestVision(vision);
    setLatestEmotion(emotion);
  };

  const handleAnswerSubmit = async (audioMetrics: AudioMetrics, answerText: string) => {
    if (isEvaluating) return;
    setIsEvaluating(true);
    setIsRecording(false);
    setFollowUpBanner(null);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    try {
      const res = await submitAnswer(
        session.session_id,
        currentQuestion.id,
        answerText,
        audioMetrics,
        latestVision,
        latestEmotion
      );

      const record = res.answer_record || {
        question: currentQuestion,
        answer: answerText,
        score: res.evaluation?.overall || 80.0,
        audio_metrics: audioMetrics,
        vision_metrics: latestVision,
        emotion_metrics: latestEmotion,
      };

      const updatedAnswers = [...answersRecorded, record];
      setAnswersRecorded(updatedAnswers);

      const nextAction = res.next_action || 'NEXT_TOPIC';
      const nextQuestion = res.next_question;

      if (nextAction === 'WRAP_UP') {
        const finalReport = await generateFinalReport(session.session_id, updatedAnswers, session.role_analysis);
        onInterviewComplete(finalReport);
      } else if (nextAction === 'FOLLOW_UP' && nextQuestion) {
        setFollowUpBanner(
          res.follow_up_decision?.follow_up_reason || 'Probing deeper into your previous answer...'
        );
        const updatedQuestions = [...questions, nextQuestion];
        setQuestions(updatedQuestions);
        setCurrentIndex(updatedQuestions.length - 1);
      } else {
        if (nextQuestion) {
          const updatedQuestions = [...questions, nextQuestion];
          setQuestions(updatedQuestions);
          setCurrentIndex(updatedQuestions.length - 1);
        } else if (currentIndex + 1 < questions.length) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          const finalReport = await generateFinalReport(session.session_id, updatedAnswers, session.role_analysis);
          onInterviewComplete(finalReport);
        }
      }
    } catch (err) {
      console.error('Answer submission error:', err);
      if (currentIndex + 1 < questions.length) {
        setCurrentIndex((prev) => prev + 1);
      } else {
        const finalReport = await generateFinalReport(session.session_id, answersRecorded, session.role_analysis);
        onInterviewComplete(finalReport);
      }
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleSkipQuestion = () => {
    if (isEvaluating) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      handleFinishEarly();
    }
  };

  const handleFinishEarly = async () => {
    if (isEvaluating) return;
    setIsEvaluating(true);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    try {
      const finalReport = await generateFinalReport(session.session_id, answersRecorded, session.role_analysis);
      onInterviewComplete(finalReport);
    } catch (e) {
      console.error('Finish early error:', e);
    } finally {
      setIsEvaluating(false);
    }
  };

  const getTrainingTips = () => {
    const title = (drillTitle || session.role_title || '').toLowerCase();
    if (title.includes('sql')) {
      return [
        'Explain join behavior (INNER vs LEFT) clearly.',
        'State indexing and schema assumptions before writing query logic.',
        'Discuss execution complexity (O(N) vs O(log N)).',
      ];
    } else if (title.includes('system design') || title.includes('architecture')) {
      return [
        'Lead with high-level component decoupling (queues, caches).',
        'State throughput metrics (RPS, latency SLA targets).',
        'Explicitly explain failover when primary nodes crash.',
      ];
    } else {
      return [
        'Use the STAR structure (Situation, Task, Action, Result).',
        'Quantify results with measurable business impact numbers.',
        'Focus on your personal individual contributions.',
      ];
    }
  };

  return (
    <div className="min-h-screen bg-[#05070A] text-slate-100 flex flex-col justify-between selection:bg-[#00F0FF] selection:text-black font-sans">
      {/* Top Header Bar */}
      <header className="border-b border-[#151D2A] bg-[#05070A]/90 backdrop-blur-xl px-6 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0066FF] to-[#7000FF] flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-display font-bold text-white tracking-wide">
                {isDrill ? `DRILL SIMULATION: ${drillTitle || session.role_title}` : session.role_title}
              </h3>
              <p className="text-xs text-[#00F0FF] font-mono">
                {isAdaptive ? 'ADAPTIVE SESSION' : `${session.duration_minutes || 10}-MINUTE TIMED ROUND`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:gap-6">
            <div className={`flex items-center gap-2 text-xs font-mono px-3.5 py-1.5 rounded-full border transition-colors ${
              remainingSec < 120 && !isAdaptive
                ? 'bg-rose-950/80 border-rose-600 text-rose-300 animate-pulse'
                : 'bg-[#0B0F17] border-[#151D2A] text-[#00F0FF]'
            }`}>
              <Clock className="w-4 h-4" />
              <span>
                {isAdaptive ? `ELAPSED ${formatTime(elapsedTime)}` : `REMAINING ${formatTime(remainingSec)}`}
              </span>
            </div>

            <div className="text-xs text-slate-400 font-mono hidden sm:block">
              QUESTION <span className="text-white font-bold">{currentIndex + 1}</span> / {questions.length}
            </div>

            <button
              onClick={handleFinishEarly}
              disabled={isEvaluating}
              className="px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> END INTERVIEW
            </button>
          </div>
        </div>

        {/* Sci-fi Progress bar */}
        <div className="w-full h-1 bg-[#151D2A] mt-4 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#0066FF] via-[#7000FF] to-[#00F0FF] transition-all duration-300"
            style={{ width: `${Math.min(100, Math.round(((elapsedTime) / (isAdaptive ? 600 : durationSec)) * 100))}%` }}
          />
        </div>
      </header>

      {/* Main Grid */}
      <main className="max-w-7xl mx-auto px-6 py-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full">
        {/* Left Column: AI Question & Audio Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Follow-up Banner */}
          {followUpBanner && (
            <div className="p-4 rounded-2xl bg-amber-950/60 border border-amber-500/50 text-amber-200 text-xs font-mono flex items-center gap-3 animate-fade-in shadow-xl">
              <CornerDownRight className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <span className="font-bold text-amber-300 uppercase tracking-wider block">ADAPTIVE FOLLOW-UP TRIGGERED</span>
                <span>{followUpBanner}</span>
              </div>
            </div>
          )}

          {/* AI Interviewer Persona & Avatar Card */}
          <div className="bg-[#0B0F17]/90 border border-[#151D2A] rounded-3xl p-6 shadow-2xl backdrop-blur-xl relative overflow-hidden flex flex-col sm:flex-row gap-6 items-center">
            <InterviewerAvatar
              state={getAvatarState()}
              personaName={currentQuestion.persona || 'Technical Lead'}
              className="shrink-0"
            />

            <div className="flex-1 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-[#00F0FF]/10 border border-[#00F0FF]/30 text-[#00F0FF]">
                  <Sparkles className="w-3.5 h-3.5" /> {currentQuestion.persona || 'AI Panel Lead'}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (isSpeakingQuestion) {
                        window.speechSynthesis.cancel();
                        setIsSpeakingQuestion(false);
                      } else {
                        speakQuestion(currentQuestion.text);
                      }
                    }}
                    className="p-1.5 rounded-lg bg-[#05070A] border border-[#151D2A] text-slate-300 hover:text-[#00F0FF] transition-colors"
                    title={isSpeakingQuestion ? 'Mute Voice' : 'Read Aloud'}
                  >
                    {isSpeakingQuestion ? <Volume2 className="w-4 h-4 text-[#00F0FF] animate-pulse" /> : <VolumeX className="w-4 h-4" />}
                  </button>

                  <span className="text-xs font-mono uppercase text-slate-400">
                    {currentQuestion.type} • {currentQuestion.difficulty || 'medium'}
                  </span>
                </div>
              </div>

              <h2 className="text-xl font-display font-bold text-white leading-relaxed">
                "{currentQuestion.text}"
              </h2>

              {currentQuestion.expected_concepts && currentQuestion.expected_concepts.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="text-xs font-mono text-slate-500">TARGET CONCEPTS:</span>
                  {currentQuestion.expected_concepts.map((concept: string, idx: number) => (
                    <span key={idx} className="text-xs font-mono text-cyan-300 bg-[#05070A] px-2.5 py-0.5 rounded-md border border-[#151D2A]">
                      {concept}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Audio & Answer Recorder */}
          <CameraRecorder
            onRecordingComplete={handleAnswerSubmit}
            disabled={isEvaluating}
          />

          <div className="flex items-center justify-between pt-1 font-mono text-xs">
            <button
              onClick={handleSkipQuestion}
              disabled={isEvaluating}
              className="text-slate-400 hover:text-white flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#151D2A] bg-[#0B0F17]"
            >
              <SkipForward className="w-3.5 h-3.5" /> SKIP QUESTION
            </button>

            {isEvaluating && (
              <span className="text-[#00F0FF] font-mono flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> ANALYZING ANSWER SEMANTICS & TELEMETRY...
              </span>
            )}
          </div>
        </div>

        {/* Right Column: Live Telemetry OR Contextual Training Tips Panel (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Real-Time Training Tips Panel for Drills */}
          {isDrill ? (
            <div className="bg-[#0B0F17]/90 border border-[#00F0FF]/30 rounded-3xl p-6 shadow-2xl backdrop-blur-xl space-y-4">
              <div className="flex items-center gap-2 text-[#00F0FF] border-b border-[#151D2A] pb-3">
                <Lightbulb className="w-5 h-5 text-amber-400" />
                <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                  LIVE CONTEXTUAL TIPS
                </h4>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed font-sans">
                Real-time technical anchors to structure your answer effectively.
              </p>

              <div className="space-y-3">
                {getTrainingTips().map((tip, idx) => (
                  <div key={idx} className="flex items-start gap-3 bg-[#05070A] p-3.5 rounded-2xl border border-[#151D2A] text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-slate-200">{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* MediaPipe Camera Vision Component */
            <div>
              <div className="flex items-center justify-between mb-2 font-mono text-xs">
                <span className="text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Video className="w-4 h-4 text-[#00F0FF]" /> VISION TELEMETRY FEED
                </span>
                <span className="text-emerald-400">MEDIASTREAM ACTIVE</span>
              </div>

              <VisionAnalyzer
                active={true}
                onAnalysis={handleVisionAnalysis}
              />
            </div>
          )}

          {/* Live Behavioral Telemetry */}
          <div className="bg-[#0B0F17]/90 border border-[#151D2A] rounded-2xl p-5 shadow-2xl backdrop-blur-xl space-y-4">
            <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider border-b border-[#151D2A] pb-2">
              LIVE BEHAVIORAL TELEMETRY
            </h4>

            <div className="grid grid-cols-2 gap-4 font-mono">
              <div className="bg-[#05070A] p-3.5 rounded-xl border border-[#151D2A]">
                <p className="text-[11px] text-slate-500 mb-1">EYE CONTACT</p>
                <p className="text-xl font-bold text-[#00F0FF]">
                  {latestVision ? `${latestVision.eye_contact_percentage}%` : '85%'}
                </p>
              </div>

              <div className="bg-[#05070A] p-3.5 rounded-xl border border-[#151D2A]">
                <p className="text-[11px] text-slate-500 mb-1">LOOK AWAY COUNT</p>
                <p className="text-xl font-bold text-cyan-400">
                  {latestVision ? `${Math.round(latestVision.look_away_percentage / 10)}` : '1'}
                </p>
              </div>

              <div className="bg-[#05070A] p-3.5 rounded-xl border border-[#151D2A]">
                <p className="text-[11px] text-slate-500 mb-1">BLINKS DETECTED</p>
                <p className="text-xl font-bold text-violet-400">
                  {latestVision ? latestVision.blink_count : '6'}
                </p>
              </div>

              <div className="bg-[#05070A] p-3.5 rounded-xl border border-[#151D2A]">
                <p className="text-[11px] text-slate-500 mb-1">EXPRESSION</p>
                <p className="text-xl font-bold text-emerald-400">
                  {latestEmotion ? latestEmotion.dominant_expression : 'POSITIVE'}
                </p>
              </div>
            </div>

            <LiveCoachAlert
              visionMetrics={latestVision}
              isRecording={isRecording}
            />
          </div>
        </div>
      </main>
    </div>
  );
};
