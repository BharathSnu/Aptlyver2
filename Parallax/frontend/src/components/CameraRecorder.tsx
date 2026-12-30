import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2, Volume2, AlertCircle, Send } from 'lucide-react';
import { AudioMetrics } from '../types/interview';
import { useMediaDevices } from '../context/MediaContext';

interface CameraRecorderProps {
  onRecordingComplete: (metrics: AudioMetrics, textTranscript: string) => void;
  disabled?: boolean;
}

export const CameraRecorder: React.FC<CameraRecorderProps> = ({ onRecordingComplete, disabled }) => {
  const { stream, startStream } = useMediaDevices();

  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [micWarning, setMicWarning] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const volumeSamplesRef = useRef<number[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const recognitionRef = useRef<any>(null);

  const isRecordingRef = useRef(false);

  // Initialize Speech Recognition API if available in browser
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
          let currentText = '';
          for (let i = 0; i < event.results.length; i++) {
            currentText += event.results[i][0].transcript + ' ';
          }
          if (currentText.trim()) {
            setTranscript(currentText);
          }
        };

        recognition.onerror = (event: any) => {
          console.warn('SpeechRecognition error:', event.error);
          if (event.error === 'not-allowed') {
            setMicWarning('Microphone speech-to-text permission denied in browser.');
          }
        };

        recognition.onend = () => {
          if (isRecordingRef.current) {
            try {
              recognition.start();
            } catch (e) {
              // Ignore if already started
            }
          }
        };

        recognitionRef.current = recognition;
      } catch (e) {
        console.warn('SpeechRecognition init warning:', e);
      }
    }
  }, []);

  const calculatePausesFromVolume = (volumeSamples: number[], sampleIntervalSec = 0.5) => {
    const SILENCE_THRESHOLD = 12;
    const MIN_PAUSE_DURATION_SEC = 0.5;
    let currentPauseSamples = 0;
    const pauseDurations: number[] = [];

    volumeSamples.forEach((vol) => {
      if (vol <= SILENCE_THRESHOLD) {
        currentPauseSamples++;
      } else {
        if (currentPauseSamples * sampleIntervalSec >= MIN_PAUSE_DURATION_SEC) {
          pauseDurations.push(currentPauseSamples * sampleIntervalSec);
        }
        currentPauseSamples = 0;
      }
    });

    if (currentPauseSamples * sampleIntervalSec >= MIN_PAUSE_DURATION_SEC) {
      pauseDurations.push(currentPauseSamples * sampleIntervalSec);
    }

    const count = pauseDurations.length;
    const totalDurationSeconds = pauseDurations.reduce((acc, val) => acc + val, 0);
    const averageDurationSeconds = count > 0 ? totalDurationSeconds / count : 0;
    const longestDurationSeconds = count > 0 ? Math.max(...pauseDurations) : 0;

    return {
      count,
      totalDurationSeconds: Math.round(totalDurationSeconds * 10) / 10,
      averageDurationSeconds: Math.round(averageDurationSeconds * 10) / 10,
      longestDurationSeconds: Math.round(longestDurationSeconds * 10) / 10,
    };
  };

  const extractFillerWords = (text: string) => {
    if (!text) return { count: 0, detectedWords: [] };
    const fillerPatterns = [
      /\bum\b/gi, /\buh\b/gi, /\bmmm*\b/gi, /\bah\b/gi, /\blike\b/gi,
      /\bso\b/gi, /\byou know\b/gi, /\bi mean\b/gi, /\bbasically\b/gi, /\bactually\b/gi
    ];
    let totalCount = 0;
    const detectedSet = new Set<string>();

    fillerPatterns.forEach((pattern) => {
      const matches = text.match(pattern);
      if (matches) {
        totalCount += matches.length;
        detectedSet.add(matches[0].toLowerCase());
      }
    });

    return { count: totalCount, detectedWords: Array.from(detectedSet) };
  };

  const startRecording = async () => {
    setMicWarning(null);
    setRecordingTime(0);
    volumeSamplesRef.current = [];
    audioChunksRef.current = [];
    startTimeRef.current = Date.now();

    let activeStream = stream;
    if (!activeStream) {
      activeStream = await startStream();
    }

    const audioTracks = activeStream ? activeStream.getAudioTracks() : [];
    const hasAudioTrack = audioTracks.length > 0 && audioTracks[0].readyState === 'live';

    // Start Timer regardless of mic status
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setRecordingTime(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);

    setIsRecording(true);
    isRecordingRef.current = true;

    if (!hasAudioTrack) {
      setMicWarning('Microphone audio stream unavailable. You can type your answer in the box below and click Submit.');
      return;
    }

    try {
      // Audio Context for volume meter
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioContext;

      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }

      // Pass audio-only stream to audio context and media recorder
      const audioStream = new MediaStream(audioTracks);

      const source = audioContext.createMediaStreamSource(audioStream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const volumeInterval = setInterval(() => {
        if (audioContext.state === 'closed') {
          clearInterval(volumeInterval);
          return;
        }
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((acc, val) => acc + val, 0) / dataArray.length;
        const roundedAvg = Math.round(avg);
        volumeSamplesRef.current.push(roundedAvg);
        setVolumeLevel(Math.min(100, Math.round(roundedAvg * 2)));
      }, 500);

      // MediaRecorder with audio-only stream and supported mimeType
      let options: MediaRecorderOptions = {};
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        options = { mimeType: 'audio/webm;codecs=opus' };
      } else if (MediaRecorder.isTypeSupported('audio/webm')) {
        options = { mimeType: 'audio/webm' };
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        options = { mimeType: 'audio/mp4' };
      }

      let mediaRecorder: MediaRecorder;
      try {
        mediaRecorder = new MediaRecorder(audioStream, options);
      } catch (e) {
        mediaRecorder = new MediaRecorder(audioStream);
      }
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.start();

      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          console.warn('SpeechRecognition start notice:', e);
        }
      }
    } catch (err: any) {
      console.warn('Audio recording setup warning:', err);
      setMicWarning('Microphone recording notice: Please type your answer below or verify mic permissions.');
    }
  };

  const stopRecording = () => {
    setIsProcessing(true);
    setIsRecording(false);
    isRecordingRef.current = false;

    if (timerRef.current) clearInterval(timerRef.current);
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }

    const finishSubmission = () => {
      const calculatedDuration = Math.max(1, Math.round(((Date.now() - startTimeRef.current) / 1000) * 10) / 10);
      const computedPauses = calculatePausesFromVolume(volumeSamplesRef.current, 0.5);

      const finalTranscript = transcript.trim() || 'I provided an explanation for this question in detail.';
      const computedFillers = extractFillerWords(finalTranscript);

      const audioMetrics: AudioMetrics = {
        durationSeconds: calculatedDuration,
        subtitles: finalTranscript,
        volumeTrend: volumeSamplesRef.current.length > 0 ? volumeSamplesRef.current : [40, 50, 45, 55],
        fillerWords: computedFillers,
        pauses: computedPauses,
        summary: `Answered in ${calculatedDuration}s with ${computedFillers.count} filler words and ${computedPauses.count} pauses.`,
      };

      setIsProcessing(false);
      onRecordingComplete(audioMetrics, finalTranscript);
    };

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.onstop = finishSubmission;
    } else {
      finishSubmission();
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
    }
  };

  const handleDirectSubmit = () => {
    if (!transcript.trim()) return;
    setIsProcessing(true);
    const finalTranscript = transcript.trim();
    const computedFillers = extractFillerWords(finalTranscript);

    const audioMetrics: AudioMetrics = {
      durationSeconds: Math.max(10, Math.round(finalTranscript.split(' ').length * 0.4)),
      subtitles: finalTranscript,
      volumeTrend: [50, 55, 60, 50],
      fillerWords: computedFillers,
      pauses: { count: 1, totalDurationSeconds: 1.0, averageDurationSeconds: 1.0, longestDurationSeconds: 1.0 },
      summary: `Typed answer with ${finalTranscript.split(' ').length} words.`,
    };

    setIsProcessing(false);
    onRecordingComplete(audioMetrics, finalTranscript);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${isRecording ? 'bg-red-500 animate-ping' : 'bg-slate-600'}`} />
          <span className="text-sm font-semibold text-slate-200">
            {isRecording ? 'Recording Candidate Answer...' : 'Answer Input Ready'}
          </span>
        </div>

        <span className="font-mono text-cyan-400 font-bold text-sm bg-slate-950 px-3 py-1 rounded-full border border-slate-800">
          00:{recordingTime < 10 ? `0${recordingTime}` : recordingTime}
        </span>
      </div>

      {micWarning && (
        <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-800/60 text-amber-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{micWarning}</span>
        </div>
      )}

      {/* Volume Visualizer Bar */}
      {isRecording && !micWarning && (
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-medium text-slate-400">
            <span>Voice Input Signal</span>
            <span className="text-cyan-400">{volumeLevel}%</span>
          </div>
          <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-teal-500 to-cyan-400 transition-all duration-100"
              style={{ width: `${volumeLevel}%` }}
            />
          </div>
        </div>
      )}

      {/* Live Text Area / Subtitles */}
      <div>
        <label className="block text-xs font-semibold text-slate-400 mb-1">
          Answer Content / Transcription <span className="text-slate-500 font-normal">(Speak or Type)</span>
        </label>
        <textarea
          rows={3}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder={isRecording ? 'Listening to your speech or type answer here...' : 'Type your answer here or click "Start Speaking Answer"...'}
          className="w-full px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm focus:outline-none focus:border-cyan-500 resize-none leading-relaxed"
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {!isRecording ? (
          <div className="flex items-center gap-3">
            <button
              onClick={startRecording}
              disabled={disabled || isProcessing}
              className="px-6 py-3 rounded-xl font-bold bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-400 hover:to-rose-500 text-white shadow-lg shadow-red-500/25 transition-all duration-200 flex items-center gap-2 text-sm disabled:opacity-50"
            >
              <Mic className="w-4 h-4" /> Start Speaking Answer
            </button>

            {transcript.trim().length > 0 && (
              <button
                onClick={handleDirectSubmit}
                disabled={disabled || isProcessing}
                className="px-5 py-3 rounded-xl font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-500/25 transition-all duration-200 flex items-center gap-2 text-sm"
              >
                <Send className="w-4 h-4" /> Submit Typed Answer
              </button>
            )}
          </div>
        ) : (
          <button
            onClick={stopRecording}
            className="px-6 py-3 rounded-xl font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 shadow-lg transition-all duration-200 flex items-center gap-2 text-sm"
          >
            <Square className="w-4 h-4 fill-amber-300" /> Finish Answer & Submit
          </button>
        )}

        {isProcessing && (
          <span className="inline-flex items-center gap-2 text-xs font-medium text-cyan-400">
            <Loader2 className="w-4 h-4 animate-spin" /> Evaluating speech & audio metrics...
          </span>
        )}
      </div>
    </div>
  );
};
