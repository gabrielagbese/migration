import React, { useRef, useEffect, useCallback } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useHandTrackingStore } from '../store/handTrackingStore';
import * as THREE from 'three';

// Direct model targeting - no longer using fixed coordinates
// Models are tracked dynamically and targeted directly

// Camera configuration for each scene - moderate zoom with overhead perspective
const CAMERA_CONFIGS = {
  overview: {
    distance: 4.5, // Zoomed out view
    fov: 55,
    name: 'Overview 🌍'
  },
  whales: {
    distance: 1.5, // Reduced zoom for better context (was 1.4)
    fov: 42,
    name: 'Whales 🐋'
  },
  birds: {
    distance: 1.8, // Reduced zoom for better flight path view (was 1.7)
    fov: 38,
    name: 'Birds 🦅'
  },
  humans: {
    distance: 1.6, // Reduced zoom for better migration group view (was 1.5)
    fov: 35,
    name: 'Humans 🚶'
  }
};

const CameraAnimator = () => {
  const { camera, scene } = useThree();
  const { waveCount, setCameraAnimating, isPaused, togglePause, isVideoPlaying, setVideoPlaying, getTargetModel, setAnimationSpeed, unlockWaveCounting } = useHandTrackingStore();
  const previousWaveCount = useRef(0);
  const isAnimating = useRef(false);
  const animationProgress = useRef(0);
  const currentScene = useRef('overview');
  const targetDistance = useRef(4.5);
  const targetFov = useRef(55);
  const startDistance = useRef(4.5);
  const startFov = useRef(55);
  const startPosition = useRef(null);
  const startLookAt = useRef(null);
  const globeRef = useRef(null);
  const initialized = useRef(false);
  
  // Video sequence state
  const waitingForVideo = useRef(false);
  const waitStartTime = useRef(0);
  const WAIT_DURATION = 1000; // 1 second wait before video

  // Scene cycle order (4 states only) - starts with whales since camera initializes in overview
  const sceneOrder = ['whales', 'birds', 'humans', 'overview'];

  // Map scene names to video names
  const getVideoName = (sceneName) => {
    const videoMap = {
      'whales': 'whales',
      'birds': 'birds', 
      'humans': 'people' // Note: video file is people.mp4
    };
    return videoMap[sceneName] || null;
  };

  // Smooth easing function
  const easeInOutCubic = (t) => {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };

  // Find the globe mesh in the scene
  const findGlobe = () => {
    if (globeRef.current) return globeRef.current;
    
    scene.traverse((child) => {
      if (child.isMesh && child.geometry && child.geometry.type === 'SphereGeometry') {
        globeRef.current = child;
      }
    });
    return globeRef.current;
  };

  // Get target model position directly from the 3D model
  const getTargetModelPosition = (sceneName) => {
    if (sceneName === 'overview') return new THREE.Vector3(0, 0, 0);
    
    const targetModel = getTargetModel(sceneName);
    if (!targetModel) {
      console.warn(`No target model found for scene: ${sceneName}`);
      return new THREE.Vector3(0, 0, 0);
    }
    
    // Get the world position of the target model
    const worldPosition = new THREE.Vector3();
    targetModel.getWorldPosition(worldPosition);
    return worldPosition;
  };

  // Calculate camera position based on scene and current globe rotation
  const calculateCameraPosition = (sceneName) => {
    const config = CAMERA_CONFIGS[sceneName];
    if (!config) return new THREE.Vector3(3, 3, 3);

    if (sceneName === 'overview') {
      // Overview: position camera at distance looking at globe center
      return new THREE.Vector3(config.distance, config.distance * 0.7, config.distance);
    }

    // For migration scenes: position camera for optimal top-down view
    const modelPosition = getTargetModelPosition(sceneName);
    
    // Calculate the normal vector from globe center (0,0,0) through the model
    // This gives us the "up" direction from the globe's surface at the model's location
    const surfaceNormal = modelPosition.clone().normalize();
    
    // Position camera along this normal vector at the specified distance
    // This ensures camera is always directly above the model from globe's perspective
    const cameraPosition = surfaceNormal.multiplyScalar(config.distance);
    
    return cameraPosition;
  };

  // Automatically control animation speed based on scene (slow for animals, normal for overview)
  const updateAnimationSpeed = useCallback((sceneName) => {
    if (sceneName === 'overview') {
      setAnimationSpeed(1.0); // Normal speed
      // Unlock wave counting when returning to overview (no video to unlock it)
      unlockWaveCounting();
      console.log(`🎮 Animation speed: NORMAL (1.0x) for scene: ${sceneName}, waves UNLOCKED`);
    } else {
      setAnimationSpeed(0.15); // Slow speed for animal viewing (was full pause)
      console.log(`🎮 Animation speed: SLOW (0.15x) for scene: ${sceneName}`);
    }
  }, [setAnimationSpeed, unlockWaveCounting]);

  // Start camera transition to new scene
  const startTransition = (sceneName) => {
    const config = CAMERA_CONFIGS[sceneName];
    if (!config) return;

    // Store starting values (current camera state)
    startPosition.current = camera.position.clone();
    startLookAt.current = new THREE.Vector3(0, 0, 0);
    if (currentScene.current !== 'overview') {
      startLookAt.current = getTargetModelPosition(currentScene.current);
    }
    startFov.current = camera.fov;

    // Set target values
    targetFov.current = config.fov;

    // Start animation
    isAnimating.current = true;
    animationProgress.current = 0;
    currentScene.current = sceneName;
    setCameraAnimating(true);

    // Update animation speed based on new scene
    updateAnimationSpeed(sceneName);

    console.log(`🎬 Starting transition: ${sceneName} (${config.name})`);
    console.log(`📍 From position:`, startPosition.current);
    console.log(`📍 To position:`, calculateCameraPosition(sceneName));
  };

  // Initialize animation speed on mount
  useEffect(() => {
    // Ensure animations start at normal speed for overview scene
    setAnimationSpeed(1.0);
    console.log('🎮 Initialized: Animation speed set to normal (1.0x) for overview scene');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only on mount

  // Handle wave count changes
  useEffect(() => {
    if (waveCount > previousWaveCount.current && waveCount > 0) {
      // Determine next scene based on wave count (0-indexed)
      const sceneIndex = (waveCount - 1) % sceneOrder.length;
      const nextScene = sceneOrder[sceneIndex];
      
      console.log(`👋 Wave ${waveCount} detected! Scene index: ${sceneIndex}, Switching to: ${nextScene}`);
      
      // Force animation to complete if one is running
      if (isAnimating.current) {
        console.log('⚠️ Interrupting current animation for new wave');
        isAnimating.current = false;
        setCameraAnimating(false);
      }
      
      startTransition(nextScene);
    }
    previousWaveCount.current = waveCount;
  }, [waveCount]);

  // Handle video end - restore slow animation speed
  useEffect(() => {
    if (!isVideoPlaying && waitingForVideo.current === false && currentScene.current !== 'overview') {
      // Video just ended for an animal scene, restore slow animation speed
      setAnimationSpeed(0.15); // Restore slow speed (was paused at 0 during video)
      console.log(`🎬 Video ended for ${currentScene.current}, restored slow animation (0.15x)`);
    }
  }, [isVideoPlaying, setAnimationSpeed]);

  // Animation loop - runs every frame
  useFrame((state, delta) => {
    // Initialize camera position on first frame
    if (!initialized.current) {
      const initialPosition = calculateCameraPosition('overview');
      camera.position.copy(initialPosition);
      camera.lookAt(0, 0, 0);
      camera.fov = 55;
      camera.updateProjectionMatrix();
      initialized.current = true;
      console.log('🎬 Camera initialized at overview position:', camera.position);
    }

    if (isAnimating.current) {
      // During animation: interpolate between start and target positions
      animationProgress.current += delta * 0.6; // Slower animation (1.67 seconds)

      if (animationProgress.current >= 1) {
        // Animation complete
        animationProgress.current = 1;
        isAnimating.current = false;
        setCameraAnimating(false);
        
        // Start video sequence for animal scenes
        const videoName = getVideoName(currentScene.current);
        if (videoName && !waitingForVideo.current) {
          waitingForVideo.current = true;
          waitStartTime.current = performance.now();
          console.log(`✅ Animation completed for scene: ${currentScene.current}. Starting 1s wait before video.`);
        } else {
          console.log('✅ Animation completed for scene:', currentScene.current);
          if (currentScene.current === 'overview') {
            console.log('🔄 Overview scene ready - wave counting unlocked, ready for next cycle');
          }
        }
      }

      // Apply easing for smooth transition
      const easedProgress = easeInOutCubic(animationProgress.current);

      // Calculate target position for current frame
      const targetCameraPosition = calculateCameraPosition(currentScene.current);
      const targetLookAt = currentScene.current === 'overview' 
        ? new THREE.Vector3(0, 0, 0) 
        : getTargetModelPosition(currentScene.current);

      // Start position should already be set by startTransition

      // Interpolate camera position
      const currentPos = new THREE.Vector3().lerpVectors(
        startPosition.current,
        targetCameraPosition,
        easedProgress
      );
      camera.position.copy(currentPos);

      // Interpolate look-at target
      const currentLookAt = new THREE.Vector3().lerpVectors(
        startLookAt.current,
        targetLookAt,
        easedProgress
      );
      
      // For animal scenes, ensure camera looks directly at the model (not just near it)
      if (currentScene.current !== 'overview') {
        camera.lookAt(targetLookAt);
      } else {
        camera.lookAt(currentLookAt);
      }

      // Interpolate FOV
      camera.fov = THREE.MathUtils.lerp(
        startFov.current,
        targetFov.current,
        easedProgress
      );
      camera.updateProjectionMatrix();

      if (animationProgress.current < 0.1 || animationProgress.current > 0.9) {
        console.log(`🎬 Animating to ${currentScene.current}: progress=${(easedProgress*100).toFixed(1)}%, pos:`, camera.position);
      }
    } else if (waitingForVideo.current) {
      // Handle video sequence timing
      const now = performance.now();
      const waitElapsed = now - waitStartTime.current;
      
      if (waitElapsed >= WAIT_DURATION) {
        // Start video playback and pause animations
        const videoName = getVideoName(currentScene.current);
        if (videoName) {
          setVideoPlaying(true, videoName);
          setAnimationSpeed(0); // Fully pause animations during video
          waitingForVideo.current = false;
          console.log(`🎬 Starting video: ${videoName}, animations PAUSED`);
        }
      }
    } else {
      // Not animating: follow the models smoothly (they move with globe rotation)
      const currentCameraPosition = calculateCameraPosition(currentScene.current);
      const lookAtTarget = currentScene.current === 'overview' 
        ? new THREE.Vector3(0, 0, 0) 
        : getTargetModelPosition(currentScene.current);

      // Smooth follow (not instant jump) - models move with globe rotation
      camera.position.lerp(currentCameraPosition, delta * 2);
      
      // Always look directly at the target for centered view
      camera.lookAt(lookAtTarget);
    }
  });

  return null; // This component doesn't render anything
};

export default CameraAnimator;
