import React, { useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { VisionMetrics, EmotionMetrics } from '../types/interview';
import { useMediaDevices } from '../context/MediaContext';

interface VisionAnalyzerProps {
  active: boolean;
  onAnalysis: (vision: VisionMetrics, emotion: EmotionMetrics) => void;
}

export const VisionAnalyzer: React.FC<VisionAnalyzerProps> = ({ active, onAnalysis }) => {
  const { stream, startStream } = useMediaDevices();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null);
  const animationRef = useRef<number | null>(null);

  const previousNoseRef = useRef<{ x: number; y: number } | null>(null);
  const eyeContactFramesRef = useRef(0);
  const lookAwayFramesRef = useRef(0);
  const totalFramesRef = useRef(0);
  const blinkCountRef = useRef(0);
  const lastBlinkRef = useRef(false);
  const headMovementValuesRef = useRef<number[]>([]);

  const [ready, setReady] = useState(false);
  const [currentEyeContact, setCurrentEyeContact] = useState<number>(0);
  const [currentExpression, setCurrentExpression] = useState<string>('NEUTRAL');

  // Initialize MediaPipe FaceLandmarker
  useEffect(() => {
    let cancelled = false;

    const initMediaPipe = async () => {
      try {
        const visionWasm = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm'
        );

        const landmarker = await FaceLandmarker.createFromOptions(visionWasm, {
          baseOptions: {
            modelAssetPath: '/models/face_landmarker.task',
          },
          runningMode: 'VIDEO',
          numFaces: 1,
          minFaceDetectionConfidence: 0.5,
          minFacePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
          outputFaceBlendshapes: true,
        });

        if (cancelled) {
          landmarker.close();
          return;
        }

        faceLandmarkerRef.current = landmarker;
        setReady(true);
      } catch (err) {
        console.error('MediaPipe Init Error:', err);
      }
    };

    initMediaPipe();

    return () => {
      cancelled = true;
      faceLandmarkerRef.current?.close();
    };
  }, []);

  // Bind Shared Camera Stream
  useEffect(() => {
    if (!active) return;

    let isSubscribed = true;

    const attachStream = async () => {
      let activeStream = stream;
      if (!activeStream) {
        activeStream = await startStream();
      }

      if (!isSubscribed || !activeStream) return;

      if (videoRef.current && videoRef.current.srcObject !== activeStream) {
        videoRef.current.srcObject = activeStream;
        await videoRef.current.play().catch((e) => console.warn('Vision video play warning:', e));
      }

      if (ready) {
        analyzeFrame();
      }
    };

    attachStream();

    return () => {
      isSubscribed = false;
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [active, ready, stream, startStream]);

  const analyzeFrame = () => {
    if (!videoRef.current || !faceLandmarkerRef.current) {
      animationRef.current = requestAnimationFrame(analyzeFrame);
      return;
    }

    const video = videoRef.current;
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      animationRef.current = requestAnimationFrame(analyzeFrame);
      return;
    }

    const timestamp = performance.now();
    try {
      const result = faceLandmarkerRef.current.detectForVideo(video, timestamp);
      processResult(result);
    } catch (e) {
      console.warn('FaceLandmarker detect warning:', e);
    }

    animationRef.current = requestAnimationFrame(analyzeFrame);
  };

  const processResult = (result: any) => {
    totalFramesRef.current++;

    if (!result.faceLandmarks || result.faceLandmarks.length === 0) return;

    const landmarks = result.faceLandmarks[0];

    // Head Movement
    const nose = landmarks[1];
    if (nose) {
      if (previousNoseRef.current) {
        const dx = nose.x - previousNoseRef.current.x;
        const dy = nose.y - previousNoseRef.current.y;
        const movement = Math.sqrt(dx * dx + dy * dy) * 100;
        headMovementValuesRef.current.push(movement);
        if (headMovementValuesRef.current.length > 300) {
          headMovementValuesRef.current.shift();
        }
      }
      previousNoseRef.current = { x: nose.x, y: nose.y };
    }

    // Eye Contact Approximation
    const leftEyeOuter = landmarks[33];
    const leftEyeInner = landmarks[133];
    const rightEyeInner = landmarks[362];
    const rightEyeOuter = landmarks[263];
    const leftIris = landmarks[468];
    const rightIris = landmarks[473];

    let lookingAtCamera = false;

    if (leftEyeOuter && leftEyeInner && rightEyeInner && rightEyeOuter && leftIris && rightIris) {
      const leftEyeWidth = Math.abs(leftEyeInner.x - leftEyeOuter.x);
      const rightEyeWidth = Math.abs(rightEyeOuter.x - rightEyeInner.x);

      const leftIrisPos = (leftIris.x - Math.min(leftEyeOuter.x, leftEyeInner.x)) / (leftEyeWidth || 1);
      const rightIrisPos = (rightIris.x - Math.min(rightEyeInner.x, rightEyeOuter.x)) / (rightEyeWidth || 1);

      lookingAtCamera = leftIrisPos > 0.25 && leftIrisPos < 0.75 && rightIrisPos > 0.25 && rightIrisPos < 0.75;
    }

    if (lookingAtCamera) {
      eyeContactFramesRef.current++;
    } else {
      lookAwayFramesRef.current++;
    }

    // Blink Detection
    const leftEyeTop = landmarks[159];
    const leftEyeBottom = landmarks[145];
    const rightEyeTop = landmarks[386];
    const rightEyeBottom = landmarks[374];

    let eyeClosed = false;
    if (leftEyeTop && leftEyeBottom && rightEyeTop && rightEyeBottom) {
      const leftH = Math.abs(leftEyeTop.y - leftEyeBottom.y);
      const rightH = Math.abs(rightEyeTop.y - rightEyeBottom.y);
      eyeClosed = leftH < 0.012 && rightH < 0.012;
    }

    if (eyeClosed && !lastBlinkRef.current) {
      blinkCountRef.current++;
    }
    lastBlinkRef.current = eyeClosed;

    // Expression Detection
    let expression = 'NEUTRAL';
    let confidence = 75;

    if (result.faceBlendshapes && result.faceBlendshapes.length > 0) {
      const blendshapes = result.faceBlendshapes[0].categories || [];
      const getScore = (name: string) => {
        const item = blendshapes.find((b: any) => b.categoryName === name);
        return item ? item.score : 0;
      };

      const smile = (getScore('mouthSmileLeft') + getScore('mouthSmileRight')) / 2;
      const frown = (getScore('mouthFrownLeft') + getScore('mouthFrownRight')) / 2;
      const brow = (getScore('browDownLeft') + getScore('browDownRight')) / 2;

      if (smile > 0.35) {
        expression = 'POSITIVE';
        confidence = Math.round(smile * 100);
      } else if (frown > 0.35 || brow > 0.35) {
        expression = 'TENSION';
        confidence = Math.round(Math.max(frown, brow) * 100);
      } else {
        expression = 'NEUTRAL';
        confidence = 80;
      }
    }

    const total = totalFramesRef.current;
    const eyeContactPct = total > 0 ? Math.round((eyeContactFramesRef.current / total) * 100) : 0;
    const lookAwayPct = total > 0 ? Math.round((lookAwayFramesRef.current / total) * 100) : 0;
    const avgMovement =
      headMovementValuesRef.current.length > 0
        ? headMovementValuesRef.current.reduce((a, b) => a + b, 0) / headMovementValuesRef.current.length
        : 0;

    setCurrentEyeContact(eyeContactPct);
    setCurrentExpression(expression);

    onAnalysis(
      {
        eye_contact_percentage: eyeContactPct,
        look_away_percentage: lookAwayPct,
        blink_count: blinkCountRef.current,
        head_pose: {
          average_head_movement: Math.round(avgMovement * 10) / 10,
        },
      },
      {
        dominant_expression: expression,
        confidence: confidence,
      }
    );
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 aspect-video shadow-xl">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-full h-full object-cover transform scale-x-[-1]"
      />

      {/* Live Overlay Metrics */}
      <div className="absolute top-3 left-3 flex flex-wrap gap-2">
        <span className="bg-slate-900/80 backdrop-blur-md border border-slate-700/60 px-2.5 py-1 rounded-full text-xs font-semibold text-cyan-400">
          Eye Contact: {currentEyeContact}%
        </span>
        <span className="bg-slate-900/80 backdrop-blur-md border border-slate-700/60 px-2.5 py-1 rounded-full text-xs font-semibold text-teal-400">
          Expression: {currentExpression}
        </span>
      </div>

      <div className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-mono text-slate-400 border border-slate-800">
        MediaPipe Task Vision 30fps
      </div>
    </div>
  );
};
