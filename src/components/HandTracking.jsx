import React, { useRef, useEffect, useState } from 'react';
import { Hands } from '@mediapipe/hands';
import { useHandTrackingStore } from '../store/handTrackingStore';
import { Pose } from '@mediapipe/pose';

const HandTracking = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isActive, setIsActive] = useState(false);
  const [availableCameras, setAvailableCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState(null);
  const [showCameraSelector, setShowCameraSelector] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [showDebugSkeleton, setShowDebugSkeleton] = useState(true);

  // Refs for MediaPipe instances
  const handsRef = useRef(null);
  const poseRef = useRef(null);
  const streamRef = useRef(null);
  const animationFrameRef = useRef(null);
  // Wave detection (Pose-based) thresholds - Tuned for gentle, natural waving
  const WAVE_CONFIDENCE = 0.6; // landmark visibility threshold (lowered for better detection)
  const AMP_MIN_FRAC = 0.025; // 2.5% of shoulder width (more sensitive to gentle waves)
  const AMP_STRONG_FRAC = 0.20; // 20% strong wave indicator (for classification)
  const FREQ_MIN_HZ = 0.2; // Allow slower waves (was 0.3)
  const FREQ_MAX_HZ = 3.0; // Allow faster waves (was 2.0)
  const MAX_WINDOW_MS = 4000; // Allow longer wave cycles (was 3000ms)
  const MIN_WAVE_INTERVAL_MS = 300; // Reduced debounce for more responsive detection (was 400ms)
  const HORIZ_RATIO = 1.2; // Relaxed horizontal dominance requirement (was 1.5)
  const DX_FRAME_THRESH = 0.0005; // More sensitive to gentle motion (was 0.001)

  // Per-hand detectors for left/right
  const detectorsRef = useRef({
    left: {
      lastX: null,
      lastY: null,
      lastDir: 0,
      lastExtremeX: null,
      lastExtremeY: null,
      lastChangeTime: 0,
      windowStart: 0,
      validDirChanges: 0,
      lastWaveTime: 0,
      // classification helpers
      maxAmpNorm: 0,
      maxElbowAmpNorm: 0,
      maxShoulderCenterAmpNorm: 0,
      lastElbowX: null,
      lastExtremeElbowX: null,
      lastShoulderCenterX: null,
      lastExtremeShoulderCenterX: null,
    },
    right: {
      lastX: null,
      lastY: null,
      lastDir: 0,
      lastExtremeX: null,
      lastExtremeY: null,
      lastChangeTime: 0,
      windowStart: 0,
      validDirChanges: 0,
      lastWaveTime: 0,
      // classification helpers
      maxAmpNorm: 0,
      maxElbowAmpNorm: 0,
      maxShoulderCenterAmpNorm: 0,
      lastElbowX: null,
      lastExtremeElbowX: null,
      lastShoulderCenterX: null,
      lastExtremeShoulderCenterX: null,
    }
  });

  const { setIsPersonDetected, isWebcamVisible, isUIVisible, incrementWaveCount } = useHandTrackingStore();

  // Enumerate available cameras on mount (don't auto-start)
  useEffect(() => {
    const getCameras = async () => {
      try {
        // Request permission first to get camera labels
        const tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
        tempStream.getTracks().forEach(track => track.stop());

        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');
        setAvailableCameras(videoDevices);

        // Set default camera (prefer external cameras if available)
        if (videoDevices.length > 0) {
          const externalCamera = videoDevices.find(device =>
            device.label.toLowerCase().includes('usb') ||
            device.label.toLowerCase().includes('external') ||
            device.label.toLowerCase().includes('webcam')
          );
          setSelectedCameraId(externalCamera ? externalCamera.deviceId : videoDevices[0].deviceId);
        }

        console.log('📹 Available cameras:', videoDevices.map(d => d.label));
      } catch (err) {
        console.error('Error enumerating cameras:', err);
      }
    };

    getCameras();
  }, []);

  // Cleanup function
  const cleanup = () => {
    console.log('🧹 Cleaning up MediaPipe instances...');

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop();
        console.log('📹 Stopped track:', track.label);
      });
      streamRef.current = null;
    }
    if (handsRef.current) {
      handsRef.current.close();
      handsRef.current = null;
    }
    if (poseRef.current) {
      poseRef.current.close();
      poseRef.current = null;
    }

    setIsActive(false);
  };

  // Initialize MediaPipe and camera
  const initializeHandTracking = async () => {
    if (!selectedCameraId) {
      setError('Please select a camera first');
      return;
    }

    // Cleanup any existing instances
    cleanup();

    setIsLoading(true);
    setError(null);

    try {
      console.log('🚀 Initializing MediaPipe Hands...');
      handsRef.current = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
      });

      handsRef.current.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      handsRef.current.onResults((results) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw video frame
        ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

        // Draw hand landmarks if debug mode is on
        if (showDebugSkeleton && results.multiHandLandmarks) {
          for (const landmarks of results.multiHandLandmarks) {
            drawHandLandmarks(ctx, landmarks, canvas.width, canvas.height);
          }
        }

        // Person detection handled via Pose results below
      });

      console.log('🚀 Initializing MediaPipe Pose...');
      poseRef.current = new Pose({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
      });

      poseRef.current.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      const lastPositiveDetectionRef = { current: 0 };
      const DETECTION_TIMEOUT_MS = 1000;
      poseRef.current.onResults((poseResults) => {
        processPoseForWaves(poseResults);

        // Person detection: consider person present if pose landmarks are detected
        const hasPose = !!poseResults.poseLandmarks && poseResults.poseLandmarks.length > 0;
        if (hasPose) {
          lastPositiveDetectionRef.current = Date.now();
          setIsPersonDetected(true);
        } else {
          const since = Date.now() - lastPositiveDetectionRef.current;
          if (since > DETECTION_TIMEOUT_MS) {
            setIsPersonDetected(false);
          }
        }

        // Draw pose landmarks if debug mode is on
        if (showDebugSkeleton && poseResults.poseLandmarks) {
          const canvas = canvasRef.current;
          if (canvas) {
            const ctx = canvas.getContext('2d');
            drawPoseLandmarks(ctx, poseResults.poseLandmarks, canvas.width, canvas.height);
          }
        }
      });

      console.log('📹 Initializing camera with device ID:', selectedCameraId);
      if (videoRef.current) {
        const constraints = {
          video: {
            deviceId: { exact: selectedCameraId },
            width: 640,
            height: 480
          }
        };

        console.log('📹 Requesting camera with constraints:', constraints);
        streamRef.current = await navigator.mediaDevices.getUserMedia(constraints);

        // Log which camera we actually got
        const videoTrack = streamRef.current.getVideoTracks()[0];
        console.log('✅ Got camera:', videoTrack.label, '(ID:', videoTrack.getSettings().deviceId, ')');

        videoRef.current.srcObject = streamRef.current;

        await new Promise((resolve) => {
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.play();
            resolve();
          };
        });

        // Manual frame loop instead of MediaPipe Camera wrapper
        const sendFrame = async () => {
          if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
            if (handsRef.current) {
              await handsRef.current.send({ image: videoRef.current });
            }
            if (poseRef.current) {
              await poseRef.current.send({ image: videoRef.current });
            }
          }
          animationFrameRef.current = requestAnimationFrame(sendFrame);
        };

        sendFrame();

        setIsLoading(false);
        setIsActive(true);
        setHasStarted(true);
        console.log('✅ Camera initialized and frame loop started');
      }
    } catch (err) {
      console.error('❌ Error initializing hand tracking:', err);
      setError(err.message);
      setIsLoading(false);
      cleanup();
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, []);

  // Draw hand landmarks helper
  const drawHandLandmarks = (ctx, landmarks, width, height) => {
    // Draw connections
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
      [0, 5], [5, 6], [6, 7], [7, 8], // Index
      [0, 9], [9, 10], [10, 11], [11, 12], // Middle
      [0, 13], [13, 14], [14, 15], [15, 16], // Ring
      [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
      [5, 9], [9, 13], [13, 17] // Palm
    ];

    ctx.strokeStyle = '#00FF00';
    ctx.lineWidth = 2;

    for (const [start, end] of connections) {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];

      ctx.beginPath();
      ctx.moveTo(startPoint.x * width, startPoint.y * height);
      ctx.lineTo(endPoint.x * width, endPoint.y * height);
      ctx.stroke();
    }

    // Draw landmarks
    ctx.fillStyle = '#FF0000';
    for (const landmark of landmarks) {
      ctx.beginPath();
      ctx.arc(landmark.x * width, landmark.y * height, 3, 0, 2 * Math.PI);
      ctx.fill();
    }
  };

  // Draw pose landmarks helper
  const drawPoseLandmarks = (ctx, landmarks, width, height) => {
    // Key pose connections for upper body
    const connections = [
      [11, 12], // Shoulders
      [11, 13], [13, 15], // Left arm
      [12, 14], [14, 16], // Right arm
      [11, 23], [12, 24], // Torso
      [23, 24] // Hips
    ];

    ctx.strokeStyle = '#00FFFF';
    ctx.lineWidth = 2;

    for (const [start, end] of connections) {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];

      if (startPoint && endPoint && startPoint.visibility > 0.5 && endPoint.visibility > 0.5) {
        ctx.beginPath();
        ctx.moveTo(startPoint.x * width, startPoint.y * height);
        ctx.lineTo(endPoint.x * width, endPoint.y * height);
        ctx.stroke();
      }
    }

    // Draw key landmarks (wrists, elbows, shoulders)
    ctx.fillStyle = '#FFFF00';
    const keyPoints = [11, 12, 13, 14, 15, 16]; // Shoulders, elbows, wrists
    for (const idx of keyPoints) {
      const landmark = landmarks[idx];
      if (landmark && landmark.visibility > 0.5) {
        ctx.beginPath();
        ctx.arc(landmark.x * width, landmark.y * height, 4, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  };

  // Process Pose landmarks for wave detection per-hand
  const processPoseForWaves = (poseResults) => {
    const lm = poseResults?.poseLandmarks;
    if (!lm || lm.length < 33) return;

    const now = performance.now();

    // Shoulder landmarks (required for shoulder-width normalization)
    const L_SHOULDER = 11, R_SHOULDER = 12;
    const L_ELBOW = 13, R_ELBOW = 14;
    const L_WRIST = 15, R_WRIST = 16;

    const ls = lm[L_SHOULDER];
    const rs = lm[R_SHOULDER];
    const lsVis = ls?.visibility ?? 0;
    const rsVis = rs?.visibility ?? 0;
    const shouldersOk = ls && rs && lsVis >= WAVE_CONFIDENCE && rsVis >= WAVE_CONFIDENCE;
    const shoulderWidth = shouldersOk ? Math.abs(rs.x - ls.x) : null; // normalized width
    const shoulderCenterX = shouldersOk ? (ls.x + rs.x) / 2 : null;

    const lw = lm[L_WRIST];
    const rw = lm[R_WRIST];
    const le = lm[L_ELBOW];
    const re = lm[R_ELBOW];

    // Helper to update a single hand detector
    const updateHand = (key, wrist, elbow) => {
      if (!wrist) return;
      const vis = wrist.visibility ?? 0;
      if (vis < WAVE_CONFIDENCE) return; // visibility gating

      const det = detectorsRef.current[key];
      const x = wrist.x; // normalized
      const y = wrist.y;

      // Initialize if first frame
      if (det.lastX === null) {
        det.lastX = x; det.lastY = y;
        det.lastExtremeX = x; det.lastExtremeY = y;
        det.windowStart = now;
        det.lastDir = 0;
        det.validDirChanges = 0;
        det.maxAmpNorm = 0; det.maxElbowAmpNorm = 0; det.maxShoulderCenterAmpNorm = 0;
        det.lastElbowX = elbow?.x ?? null; det.lastExtremeElbowX = elbow?.x ?? null;
        det.lastShoulderCenterX = shoulderCenterX; det.lastExtremeShoulderCenterX = shoulderCenterX;
        return;
      }

      const dx = x - det.lastX;
      const dy = y - det.lastY;
      det.lastX = x; det.lastY = y;
      if (Math.abs(dx) < DX_FRAME_THRESH) return; // ignore tiny jitter

      const dir = dx > 0 ? 1 : -1;
      if (det.lastDir === dir) {
        // Update extremes while moving in same direction
        det.lastExtremeX = dir > 0 ? Math.max(det.lastExtremeX ?? x, x) : Math.min(det.lastExtremeX ?? x, x);
        det.lastExtremeY = dir > 0 ? Math.max(det.lastExtremeY ?? y, y) : Math.min(det.lastExtremeY ?? y, y);
        if (elbow?.x != null) {
          det.lastExtremeElbowX = dir > 0 ? Math.max(det.lastExtremeElbowX ?? elbow.x, elbow.x) : Math.min(det.lastExtremeElbowX ?? elbow.x, elbow.x);
        }
        if (shoulderCenterX != null) {
          det.lastExtremeShoulderCenterX = dir > 0 ? Math.max(det.lastExtremeShoulderCenterX ?? shoulderCenterX, shoulderCenterX) : Math.min(det.lastExtremeShoulderCenterX ?? shoulderCenterX, shoulderCenterX);
        }
        return;
      }

      // Direction change: evaluate half-swing
      const windowAge = now - (det.windowStart || now);
      if (windowAge > MAX_WINDOW_MS) {
        // stale window, reset
        det.validDirChanges = 0;
        det.windowStart = now;
        det.maxAmpNorm = 0; det.maxElbowAmpNorm = 0; det.maxShoulderCenterAmpNorm = 0;
      }

      const ampX = Math.abs(x - (det.lastExtremeX ?? x));
      const ampY = Math.abs(y - (det.lastExtremeY ?? y));
      const horizDominant = ampX >= HORIZ_RATIO * (ampY || 1e-6);

      let ampNorm = ampX; // fallback: absolute if shoulder width unknown
      if (shoulderWidth && shoulderWidth > 1e-3) ampNorm = ampX / shoulderWidth;

      // Track classification helpers
      det.maxAmpNorm = Math.max(det.maxAmpNorm, ampNorm);
      if (elbow?.x != null) {
        const elbowAmpX = Math.abs((elbow.x) - (det.lastExtremeElbowX ?? elbow.x));
        const elbowAmpNorm = shoulderWidth && shoulderWidth > 1e-3 ? elbowAmpX / shoulderWidth : elbowAmpX;
        det.maxElbowAmpNorm = Math.max(det.maxElbowAmpNorm, elbowAmpNorm);
      }
      if (shoulderCenterX != null && det.lastExtremeShoulderCenterX != null) {
        const shoulderCenterAmpX = Math.abs(shoulderCenterX - det.lastExtremeShoulderCenterX);
        const shoulderCenterAmpNorm = shoulderWidth && shoulderWidth > 1e-3 ? shoulderCenterAmpX / shoulderWidth : shoulderCenterAmpX;
        det.maxShoulderCenterAmpNorm = Math.max(det.maxShoulderCenterAmpNorm, shoulderCenterAmpNorm);
      }

      if (horizDominant && ampNorm >= AMP_MIN_FRAC) {
        det.validDirChanges += 1;
      }
      det.lastChangeTime = now;
      det.lastDir = dir;
      // Reset extremes for new direction
      det.lastExtremeX = x; det.lastExtremeY = y;
      det.lastExtremeElbowX = elbow?.x ?? det.lastExtremeElbowX;
      det.lastExtremeShoulderCenterX = shoulderCenterX ?? det.lastExtremeShoulderCenterX;

      // Count a wave on every 2 valid direction changes
      if (det.validDirChanges >= 2) {
        const cycleMs = now - (det.windowStart || now);
        const freqHz = cycleMs > 0 ? 1000 / cycleMs : 0;
        const sinceLastWave = now - (det.lastWaveTime || 0);
        const freqOk = freqHz >= FREQ_MIN_HZ && freqHz <= FREQ_MAX_HZ;
        if (sinceLastWave >= MIN_WAVE_INTERVAL_MS && cycleMs <= MAX_WINDOW_MS && freqOk) {
          incrementWaveCount();
          det.lastWaveTime = now;

          // Optional: classification logging
          const isStrong = (det.maxAmpNorm >= AMP_STRONG_FRAC) || (det.maxElbowAmpNorm >= 0.15) || (det.maxShoulderCenterAmpNorm >= 0.15);
          const label = isStrong ? 'Strong/Arm Wave' : 'Gentle/Casual Wave';
          // console.log(`[${key}] Wave counted: ${label}`, { freqHz: freqHz.toFixed(2), ampNorm: det.maxAmpNorm.toFixed(2) });
        }
        // Reset window for next wave
        det.validDirChanges = 0;
        det.windowStart = now;
        det.maxAmpNorm = 0; det.maxElbowAmpNorm = 0; det.maxShoulderCenterAmpNorm = 0;
      }
    };

    // Update left and right hands
    updateHand('left', lw, le);
    updateHand('right', rw, re);
  };

  const calculateImageVariance = (imageData) => {
    const data = imageData.data;
    let sum = 0;
    let count = 0;

    // Sample every 16th pixel for performance
    for (let i = 0; i < data.length; i += 64) {
      sum += data[i]; // Red channel
      count++;
    }

    const mean = sum / count;
    let variance = 0;

    for (let i = 0; i < data.length; i += 64) {
      variance += Math.pow(data[i] - mean, 2);
    }

    return variance / count;
  };

  // Removed hand landmark drawing functions - only wave detection needed

  if (error) {
    return (
      <div className="fixed top-4 right-4 z-50 p-4 text-white bg-red-500 rounded-lg shadow-lg">
        <h3 className="font-bold">Hand Tracking Error</h3>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 transition-opacity duration-300 ${isWebcamVisible && isUIVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
    >
      <div className="overflow-hidden bg-black rounded-lg shadow-lg">
        <div className="relative">
          <video
            ref={videoRef}
            className="hidden"
            autoPlay
            playsInline
            muted
          />
          <canvas
            ref={canvasRef}
            width={320}
            height={240}
            className="block"
          />

          {isLoading && (
            <div className="flex absolute inset-0 justify-center items-center bg-black bg-opacity-75">
              <div className="text-sm text-white">Loading camera...</div>
            </div>
          )}

          <div className="flex absolute top-2 left-2 flex-col space-y-1">
            <div className="flex items-center px-2 py-1 space-x-2 bg-black bg-opacity-50 rounded">
              <div className={`w-3 h-3 rounded-full ${isActive ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <span className="text-xs text-white">
                {isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            {showDebugSkeleton && isActive && (
              <div className="px-2 py-1 bg-green-900 bg-opacity-75 rounded">
                <span className="text-xs text-green-200">💀 Debug ON</span>
              </div>
            )}
          </div>

          {/* Top-right controls */}
          <div className="flex absolute top-2 right-2 space-x-1">
            {/* Skeleton debug toggle */}
            {isActive && (
              <button
                onClick={() => setShowDebugSkeleton(!showDebugSkeleton)}
                className={`p-1.5 rounded transition-all ${showDebugSkeleton
                    ? 'bg-green-600 bg-opacity-75 hover:bg-opacity-100'
                    : 'bg-gray-800 bg-opacity-75 hover:bg-opacity-100'
                  } text-white`}
                title={showDebugSkeleton ? 'Hide Skeleton' : 'Show Skeleton'}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
              </button>
            )}

            {/* Camera selector button */}
            {availableCameras.length > 1 && (
              <button
                onClick={() => setShowCameraSelector(!showCameraSelector)}
                className="p-1.5 text-white bg-gray-800 bg-opacity-75 rounded transition-all hover:bg-opacity-100"
                title="Select Camera"
                disabled={isActive}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Camera selector dropdown */}
        {showCameraSelector && availableCameras.length > 1 && !isActive && (
          <div className="p-2 space-y-1 bg-gray-900">
            <div className="px-2 mb-2 text-xs font-semibold text-white">Select Camera:</div>
            {availableCameras.map((camera, index) => (
              <button
                key={camera.deviceId}
                onClick={() => {
                  setSelectedCameraId(camera.deviceId);
                  setShowCameraSelector(false);
                  console.log('📹 Selected camera:', camera.label);
                }}
                className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors ${selectedCameraId === camera.deviceId
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
              >
                <div className="flex items-center space-x-2">
                  {selectedCameraId === camera.deviceId && (
                    <span className="text-green-400">✓</span>
                  )}
                  <span className="truncate">
                    {camera.label || `Camera ${index + 1}`}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Start/Stop/Restart Controls */}
        <div className="flex p-2 space-x-2 bg-gray-900">
          {!hasStarted ? (
            <button
              onClick={initializeHandTracking}
              disabled={!selectedCameraId || isLoading}
              className="flex-1 px-3 py-2 text-sm font-medium text-white bg-green-600 rounded transition-colors hover:bg-green-700 disabled:bg-gray-700 disabled:cursor-not-allowed"
            >
              {isLoading ? '⏳ Starting...' : '▶️ Start Tracking'}
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  cleanup();
                  setHasStarted(false);
                }}
                className="flex-1 px-3 py-2 text-sm font-medium text-white bg-red-600 rounded transition-colors hover:bg-red-700"
              >
                ⏹️ Stop
              </button>
              <button
                onClick={initializeHandTracking}
                disabled={isLoading}
                className="flex-1 px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded transition-colors hover:bg-blue-700 disabled:bg-gray-700"
                title="Restart with current camera"
              >
                {isLoading ? '⏳ Restarting...' : '🔄 Restart'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default HandTracking;
