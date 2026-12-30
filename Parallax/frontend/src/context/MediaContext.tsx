import React, { createContext, useContext, useState, useRef, useCallback } from 'react';

export type DeviceErrorType =
  | 'NotAllowedError'
  | 'NotFoundError'
  | 'NotReadableError'
  | 'OverconstrainedError'
  | 'AbortError'
  | 'UnknownError'
  | null;

interface MediaContextType {
  stream: MediaStream | null;
  hasCamera: boolean | null;
  hasMic: boolean | null;
  error: string | null;
  errorType: DeviceErrorType;
  isLoading: boolean;
  selectedVideoDeviceId: string | null;
  selectedAudioDeviceId: string | null;
  startStream: (videoDeviceId?: string, audioDeviceId?: string) => Promise<MediaStream | null>;
  stopStream: () => void;
  switchVideoDevice: (deviceId: string) => Promise<void>;
  switchAudioDevice: (deviceId: string) => Promise<void>;
  testAudioOutput: () => void;
}

const MediaContext = createContext<MediaContextType | undefined>(undefined);

export const MediaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [hasCamera, setHasCamera] = useState<boolean | null>(null);
  const [hasMic, setHasMic] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorType, setErrorType] = useState<DeviceErrorType>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState<string | null>(null);
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
    setHasCamera(null);
    setHasMic(null);
  }, []);

  const startStream = useCallback(async (videoDeviceId?: string, audioDeviceId?: string): Promise<MediaStream | null> => {
    stopStream();
    setIsLoading(true);
    setError(null);
    setErrorType(null);

    const videoConstraints: any = {
      width: { ideal: 640 },
      height: { ideal: 480 },
      facingMode: 'user',
    };
    if (videoDeviceId) {
      videoConstraints.deviceId = { exact: videoDeviceId };
    }

    const audioConstraints: any = audioDeviceId ? { deviceId: { exact: audioDeviceId } } : true;

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: audioConstraints,
      });

      streamRef.current = mediaStream;
      setStream(mediaStream);
      setHasCamera(mediaStream.getVideoTracks().length > 0);
      setHasMic(mediaStream.getAudioTracks().length > 0);
      setIsLoading(false);

      if (videoDeviceId) setSelectedVideoDeviceId(videoDeviceId);
      if (audioDeviceId) setSelectedAudioDeviceId(audioDeviceId);

      return mediaStream;
    } catch (err: any) {
      setIsLoading(false);
      setHasCamera(false);
      setHasMic(false);

      const errName = err.name || 'UnknownError';
      let message = 'Unable to access camera or microphone.';

      switch (errName) {
        case 'NotAllowedError':
        case 'PermissionDeniedError':
          setErrorType('NotAllowedError');
          message = 'Camera or microphone permission was denied. Please allow access in your browser settings.';
          break;
        case 'NotFoundError':
        case 'DevicesNotFoundError':
          setErrorType('NotFoundError');
          message = 'No camera or microphone detected on your system.';
          break;
        case 'NotReadableError':
        case 'TrackStartError':
          setErrorType('NotReadableError');
          message = 'Camera or microphone is hardware-locked by another application. Please close other camera apps and retry.';
          break;
        default:
          setErrorType('UnknownError');
          message = err.message || 'An unexpected error occurred while accessing media devices.';
          break;
      }

      console.error(`MediaDevices error [${errName}]:`, err);
      setError(message);
      return null;
    }
  }, [stopStream]);

  const switchVideoDevice = async (deviceId: string) => {
    setSelectedVideoDeviceId(deviceId);
    await startStream(deviceId, selectedAudioDeviceId || undefined);
  };

  const switchAudioDevice = async (deviceId: string) => {
    setSelectedAudioDeviceId(deviceId);
    await startStream(selectedVideoDeviceId || undefined, deviceId);
  };

  const testAudioOutput = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 chime
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch (e) {
      console.warn('Audio test warning:', e);
    }
  };

  return (
    <MediaContext.Provider
      value={{
        stream,
        hasCamera,
        hasMic,
        error,
        errorType,
        isLoading,
        selectedVideoDeviceId,
        selectedAudioDeviceId,
        startStream,
        stopStream,
        switchVideoDevice,
        switchAudioDevice,
        testAudioOutput,
      }}
    >
      {children}
    </MediaContext.Provider>
  );
};

export const useMediaDevices = () => {
  const context = useContext(MediaContext);
  if (!context) {
    throw new Error('useMediaDevices must be used within a MediaProvider');
  }
  return context;
};
