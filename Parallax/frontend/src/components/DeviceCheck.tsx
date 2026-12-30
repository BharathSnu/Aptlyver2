import React, { useState, useEffect, useRef } from 'react';
import { Camera, Mic, CheckCircle2, AlertTriangle, ArrowRight, Video, RefreshCw, Volume2, Sparkles } from 'lucide-react';
import { useMediaDevices } from '../context/MediaContext';

interface DeviceCheckProps {
  onConfirm: () => void;
  onBack: () => void;
}

export const DeviceCheck: React.FC<DeviceCheckProps> = ({ onConfirm, onBack }) => {
  const {
    stream,
    hasCamera,
    hasMic,
    error,
    errorType,
    startStream,
    selectedVideoDeviceId,
    selectedAudioDeviceId,
    switchVideoDevice,
    switchAudioDevice,
    testAudioOutput,
  } = useMediaDevices();

  const [volumeLevel, setVolumeLevel] = useState(0);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animRef = useRef<number | null>(null);

  const initDevices = async () => {
    const activeStream = await startStream();
    if (activeStream && videoRef.current) {
      videoRef.current.srcObject = activeStream;
      videoRef.current.play().catch((e) => console.warn('Video play catch:', e));
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      setVideoDevices(devices.filter((d) => d.kind === 'videoinput'));
      setAudioDevices(devices.filter((d) => d.kind === 'audioinput'));
    } catch (e) {
      console.warn('Enumerate devices warning:', e);
    }
  };

  useEffect(() => {
    initDevices();
  }, []);

  useEffect(() => {
    if (!stream) return;

    if (videoRef.current && videoRef.current.srcObject !== stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch((e) => console.warn('Video play catch:', e));
    }

    if (stream.getAudioTracks().length > 0) {
      try {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        audioContextRef.current = audioContext;
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const checkVolume = () => {
          if (audioContext.state === 'closed') return;
          analyser.getByteFrequencyData(dataArray);
          const avg = dataArray.reduce((acc, val) => acc + val, 0) / dataArray.length;
          setVolumeLevel(Math.min(100, Math.round(avg * 2)));
          animRef.current = requestAnimationFrame(checkVolume);
        };

        checkVolume();
      } catch (e) {
        console.error('Audio analyzer setup error:', e);
      }
    }

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, [stream]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4 flex flex-col justify-center items-center selection:bg-cyan-500 selection:text-white">
      <div className="w-full max-w-2xl bg-slate-900/80 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-slate-800 pb-6 mb-6">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">Step 2 of 3</span>
            <h2 className="text-2xl font-extrabold text-white flex items-center gap-3 mt-1">
              <Camera className="w-6 h-6 text-cyan-400" /> Device & Permissions Check
            </h2>
          </div>
          <button onClick={onBack} className="text-slate-400 hover:text-white text-sm font-medium">
            Back to Setup
          </button>
        </div>

        {/* Video Preview Box */}
        <div className="relative aspect-video w-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 mb-6 flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover transform scale-x-[-1]"
          />

          {hasCamera === false && (
            <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center">
              <AlertTriangle className="w-12 h-12 text-amber-400 mb-3" />
              <p className="text-slate-200 font-semibold mb-1">
                {errorType === 'NotReadableError'
                  ? 'Hardware Conflict Detected'
                  : errorType === 'NotAllowedError'
                  ? 'Camera Permission Denied'
                  : 'Webcam Access Unavailable'}
              </p>
              <p className="text-slate-400 text-xs max-w-md">{error || 'Please check browser camera permissions.'}</p>
            </div>
          )}

          {hasCamera && (
            <div className="absolute bottom-4 left-4 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-700/50 flex items-center gap-2 text-xs font-medium text-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Camera Stream Active (640x480)
            </div>
          )}
        </div>

        {/* Device Selection Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5 text-cyan-400" /> Select Camera Device
            </label>
            <select
              value={selectedVideoDeviceId || ''}
              onChange={(e) => switchVideoDevice(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
            >
              {videoDevices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Camera ${i + 1}`}
                </option>
              ))}
              {videoDevices.length === 0 && <option value="">Default System Camera</option>}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5 text-teal-400" /> Select Microphone Device
            </label>
            <select
              value={selectedAudioDeviceId || ''}
              onChange={(e) => switchAudioDevice(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
            >
              {audioDevices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Microphone ${i + 1}`}
                </option>
              ))}
              {audioDevices.length === 0 && <option value="">Default System Microphone</option>}
            </select>
          </div>
        </div>

        {/* Volume Meter & Audio Test Button */}
        <div className="mb-8 p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex justify-between items-center text-xs font-medium text-slate-300">
            <span>Microphone Sound Level</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={testAudioOutput}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-cyan-950 hover:bg-cyan-900 border border-cyan-800 text-cyan-300 flex items-center gap-1.5 transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5" /> Test Speaker Chime
              </button>
              <span className="text-cyan-400 font-mono">{volumeLevel}%</span>
            </div>
          </div>
          <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-teal-500 to-cyan-400 transition-all duration-75"
              style={{ width: `${volumeLevel}%` }}
            />
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-800 pt-6">
          <button
            onClick={initDevices}
            className="px-4 py-2.5 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Re-test Devices
          </button>

          <button
            onClick={onConfirm}
            disabled={!hasCamera && !hasMic}
            className="px-8 py-3.5 rounded-xl font-bold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-500/25 transition-all duration-200 flex items-center gap-3 disabled:opacity-50"
          >
            Start Live AI Interview <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
