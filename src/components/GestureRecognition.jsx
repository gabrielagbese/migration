import React, { useRef, useEffect, useState } from 'react';
import { GestureRecognizer, FilesetResolver } from '@mediapipe/tasks-vision';
import { useHandTrackingStore } from '../store/handTrackingStore';

/**
 * Gesture Recognition Component using MediaPipe GestureRecognizer
 * 
 * Standard MediaPipe Gesture Mappings:
 * - 👍 Thumbs_Up: Whales migration
 * - ✌️ Victory: Birds migration  
 * - 👋 Open_Palm: Humans migration
 * - ✊ Closed_Fist: Play all sequences in order
 * - ☝ Pointing_Up: Return to overview
 */

const GestureRecognition = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const gestureRecognizerRef = useRef(null);
  const streamRef = useRef(null);
  const animationFrameRef = useRef(null);

  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastGesture, setLastGesture] = useState(null);
  const [gestureConfidence, setGestureConfidence] = useState(0);
  const [availableCameras, setAvailableCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState(null);
  const [showCameraSelector, setShowCameraSelector] = useState(false);
  const [showDebug, setShowDebug] = useState(true);

  // Gesture detection state
  const lastGestureTime = useRef(0);
  const gestureBuffer = useRef([]);
  const GESTURE_COOLDOWN = 2000; // 2 seconds between gestures
  const BUFFER_SIZE = 5; // Reduced buffer for official recognizer

  const {
    triggerGestureAction,
    isGestureControlLocked,
    isWebcamVisible,
    isUIVisible,
    setIsPersonDetected,
    isPersonDetected
  } = useHandTrackingStore();

  // Get available cameras on mount
  useEffect(() => {
    const getCameras = async () => {
      try {
        const tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
        tempStream.getTracks().forEach(track => track.stop());

        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');
        setAvailableCameras(videoDevices);

        if (videoDevices.length > 0) {
          const externalCamera = videoDevices.find(device =>
            device.label.toLowerCase().includes('usb') ||
            device.label.toLowerCase().includes('external') ||
            device.label.toLowerCase().includes('webcam')
          );
          setSelectedCameraId(externalCamera ? externalCamera.deviceId : videoDevices[0].deviceId);
        }
      } catch (err) {
        console.error('Error enumerating cameras:', err);
      }
    };

    getCameras();
  }, []);

  // Cleanup function
  const cleanup = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (gestureRecognizerRef.current) {
      gestureRecognizerRef.current.close();
      gestureRecognizerRef.current = null;
    }
    setIsActive(false);
  };

  // Map MediaPipe gesture names to our action names
  const mapGestureToAction = (gestureName) => {
    const gestureMap = {
      'Thumbs_Up': 'thumbs_up',
      'Thumb_Up': 'thumbs_up', // Alternative name
      'Victory': 'peace_sign',
      'Open_Palm': 'open_hand',
      'Closed_Fist': 'closed_fist',
      'Pointing_Up': 'pinch',
      'ILoveYou': 'pinch' // Alternative gesture for return to overview
    };
    return gestureMap[gestureName] || null;
  };

  // Process MediaPipe gesture results
  const processGestureResults = (results) => {
    if (!results.gestures || results.gestures.length === 0) {
      processGesture({ name: 'none', confidence: 0 });
      return;
    }

    // Flatten gestures across both hands and pick the highest-confidence one
    const gestureLists = results.gestures; // array per hand
    const allGesturesFlat = gestureLists.flat();
    console.log(
      '🤲 MediaPipe gestures (all hands):',
      allGesturesFlat.map(g => `${g.categoryName}: ${(g.score * 100).toFixed(1)}%`).join(', ')
    );

    const topGesture = allGesturesFlat.sort((a, b) => b.score - a.score)[0];
    const gestureName = mapGestureToAction(topGesture.categoryName);

    if (gestureName && topGesture.score > 0.5) {
      console.log(`✅ MediaPipe accepted: ${topGesture.categoryName} → ${gestureName} (${(topGesture.score * 100).toFixed(1)}%)`);
      processGesture({ name: gestureName, confidence: topGesture.score });
    } else {
      if (gestureName) {
        console.log(`❌ MediaPipe rejected: ${topGesture.categoryName} → ${gestureName} (${(topGesture.score * 100).toFixed(1)}%) - below 50% threshold`);
      } else {
        console.log(`❓ MediaPipe unknown: ${topGesture.categoryName} (${(topGesture.score * 100).toFixed(1)}%) - not mapped`);
      }
      processGesture({ name: 'none', confidence: 0 });
    }
  };

  // Process gesture detection with buffering for stability
  const processGesture = (gesture) => {
    // Add to buffer
    gestureBuffer.current.push(gesture);
    if (gestureBuffer.current.length > BUFFER_SIZE) {
      gestureBuffer.current.shift();
    }

    // Count occurrences of each gesture in buffer
    const gestureCounts = {};
    gestureBuffer.current.forEach(g => {
      gestureCounts[g.name] = (gestureCounts[g.name] || 0) + 1;
    });

    // Find most common gesture
    const mostCommon = Object.entries(gestureCounts).reduce((a, b) =>
      gestureCounts[a[0]] > gestureCounts[b[0]] ? a : b
    );

    const [gestureName, count] = mostCommon;
    const confidence = count / gestureBuffer.current.length;

    // Only trigger if gesture is stable and confident enough
    if (confidence > 0.6 && gestureName !== 'none') { // Reduced threshold for better sensitivity
      const now = Date.now();

      // Allow pointing up (pinch) gesture even when locked, block all others when locked
      const isSkipGesture = gestureName === 'pinch';
      const shouldAllowGesture = !isGestureControlLocked || isSkipGesture;

      if (now - lastGestureTime.current > GESTURE_COOLDOWN && shouldAllowGesture) {
        triggerGestureAction(gestureName);
        lastGestureTime.current = now;
        setLastGesture(gestureName);
        setGestureConfidence(confidence);

        // Clear buffer after successful detection
        gestureBuffer.current = [];

        console.log(`🤲 Gesture detected: ${gestureName} (confidence: ${(confidence * 100).toFixed(1)}%)`);
      } else if (isGestureControlLocked && !isSkipGesture) {
        console.log(`🚫 Gesture control locked - ignoring non-skip gesture: ${gestureName}`);
      }
    }

    // Update UI with current gesture even if not triggering action
    if (gestureName !== 'none' && confidence > 0.5) {
      setLastGesture(gestureName);
      setGestureConfidence(confidence);
    }
  };

  // Calculate image variance for person detection
  // Person detection state (based on real detections, not image variance)
  const lastPositiveDetectionRef = useRef(0);
  const DETECTION_TIMEOUT_MS = 1000;

  // Initialize MediaPipe GestureRecognizer
  const initializeGestureRecognition = async () => {
    if (!selectedCameraId) {
      setError('Please select a camera first');
      return;
    }

    cleanup();
    setIsLoading(true);
    setError(null);

    try {
      // Initialize MediaPipe FilesetResolver and GestureRecognizer
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/wasm"
      );

      gestureRecognizerRef.current = await GestureRecognizer.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 2, // <-- Allow two hands
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.4,
        minTrackingConfidence: 0.4
      });

      // Initialize camera
      const constraints = {
        video: {
          deviceId: { exact: selectedCameraId },
          width: 640,
          height: 480
        }
      };

      streamRef.current = await navigator.mediaDevices.getUserMedia(constraints);
      videoRef.current.srcObject = streamRef.current;

      await new Promise((resolve) => {
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          resolve();
        };
      });

      // Start frame processing
      let lastVideoTime = -1;
      const processFrame = async () => {
        if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
          const video = videoRef.current;
          const currentTime = video.currentTime;

          if (currentTime !== lastVideoTime) {
            lastVideoTime = currentTime;

            // Run gesture recognition
            const results = await gestureRecognizerRef.current.recognizeForVideo(video, performance.now());

            // Draw video frame to canvas
            const canvas = canvasRef.current;
            if (canvas) {
              const ctx = canvas.getContext('2d');
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

              // Person detection: consider person present if a hand is detected
              const hasHand = !!(results?.landmarks && results.landmarks.length > 0);
              if (hasHand) {
                lastPositiveDetectionRef.current = Date.now();
                setIsPersonDetected(true);
              } else {
                const since = Date.now() - lastPositiveDetectionRef.current;
                if (since > DETECTION_TIMEOUT_MS) {
                  setIsPersonDetected(false);
                }
              }

              // Draw hand landmarks if debug mode is on
              if (showDebug && results.landmarks && results.landmarks.length > 0) {
                for (const landmarks of results.landmarks) {
                  drawHandLandmarks(ctx, landmarks, canvas.width, canvas.height);
                }
              }
            }

            // Process gesture results
            processGestureResults(results);
          }
        }
        animationFrameRef.current = requestAnimationFrame(processFrame);
      };

      processFrame();
      setIsLoading(false);
      setIsActive(true);
      console.log('✅ MediaPipe GestureRecognizer initialized');

    } catch (err) {
      console.error('❌ Error initializing gesture recognition:', err);
      setError(err.message);
      setIsLoading(false);
      cleanup();
    }
  };

  // Draw hand landmarks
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

  // Cleanup on unmount
  useEffect(() => {
    return cleanup;
  }, []);

  // Get gesture display info
  const getGestureInfo = (gestureName) => {
    const gestureMap = {
      thumbs_up: { emoji: '👍', name: 'Thumbs Up', action: 'Whales Migration' },
      peace_sign: { emoji: '✌️', name: 'Victory', action: 'Birds Migration' },
      open_hand: { emoji: '👋', name: 'Open Palm', action: 'Humans Migration' },
      closed_fist: { emoji: '✊', name: 'Closed Fist', action: 'Play All Sequences' },
      pinch: { emoji: '☝', name: 'Pointing Up', action: 'Skip Video' },
      none: { emoji: '❌', name: 'No Gesture', action: '' }
    };
    return gestureMap[gestureName] || gestureMap.none;
  };

  if (error) {
    return (
      <div className="fixed top-4 right-4 z-50 p-4 text-white bg-red-500 rounded-lg shadow-lg">
        <h3 className="font-bold">Gesture Recognition Error</h3>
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
              <div className="text-sm text-white">Loading gesture recognition...</div>
            </div>
          )}

          {/* Status indicator */}
          <div className="flex absolute top-2 left-2 flex-col space-y-1">
            <div className="flex items-center px-2 py-1 space-x-2 bg-black bg-opacity-50 rounded">
              <div className={`w-3 h-3 rounded-full ${isActive ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <span className="text-xs text-white">
                {isActive ? 'Gesture Active' : 'Inactive'}
              </span>
            </div>

            {/* Current gesture display */}
            {isActive && lastGesture && lastGesture !== 'none' && (
              <div className="px-2 py-1 bg-blue-900 bg-opacity-75 rounded">
                <span className="text-xs text-blue-200">
                  {getGestureInfo(lastGesture).emoji} {getGestureInfo(lastGesture).name}
                </span>
                {gestureConfidence > 0 && (
                  <div className="mt-1 text-xs text-blue-300">
                    {(gestureConfidence * 100).toFixed(0)}%
                  </div>
                )}
              </div>
            )}

            {/* Gesture control locked indicator */}
            {isActive && isGestureControlLocked && (
              <div className="px-2 py-1 bg-red-900 bg-opacity-75 rounded">
                <span className="text-xs text-red-200">🔒 Locked</span>
              </div>
            )}

            {/* Person detection indicator */}
            {isActive && (
              <div className={`px-2 py-1 rounded transition-all ${isPersonDetected
                  ? 'bg-green-900 bg-opacity-75'
                  : 'bg-gray-900 bg-opacity-75'
                }`}>
                <span className={`text-xs ${isPersonDetected ? 'text-green-200' : 'text-gray-400'
                  }`}>
                  {isPersonDetected ? '👤 Person Detected' : '👻 No Person'}
                </span>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="flex absolute top-2 right-2 space-x-1">
            {isActive && (
              <button
                onClick={() => setShowDebug(!showDebug)}
                className={`p-1.5 rounded transition-all ${showDebug
                    ? 'bg-green-600 bg-opacity-75 hover:bg-opacity-100'
                    : 'bg-gray-800 bg-opacity-75 hover:bg-opacity-100'
                  } text-white`}
                title={showDebug ? 'Hide Debug' : 'Show Debug'}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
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

        {/* Gesture Guide */}
        <div className="p-3 bg-gray-900">
          <div className="mb-2 text-xs font-semibold text-white">MediaPipe Gestures:</div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">👍 Thumbs Up</span>
              <span className="text-blue-300">Whales</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">✌️ Victory</span>
              <span className="text-green-300">Birds</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">👋 Open Palm</span>
              <span className="text-yellow-300">Humans</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">✊ Closed Fist</span>
              <span className="text-purple-300">Play All</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-300">☝ Pointing Up</span>
              <span className="text-orange-300">Skip Video</span>
            </div>
          </div>
        </div>

        {/* Start/Stop Controls */}
        <div className="flex p-2 space-x-2 bg-gray-900">
          {!isActive ? (
            <button
              onClick={initializeGestureRecognition}
              disabled={!selectedCameraId || isLoading}
              className="flex-1 px-3 py-2 text-sm font-medium text-white bg-green-600 rounded transition-colors hover:bg-green-700 disabled:bg-gray-700 disabled:cursor-not-allowed"
            >
              {isLoading ? '⏳ Starting...' : '🤲 Start Gestures'}
            </button>
          ) : (
            <button
              onClick={cleanup}
              className="flex-1 px-3 py-2 text-sm font-medium text-white bg-red-600 rounded transition-colors hover:bg-red-700"
            >
              ⏹️ Stop Gestures
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default GestureRecognition;
