import React from "react";
import { useHandTrackingStore } from "../../store/handTrackingStore";

export default function Header() {
  const { isPersonDetected, isWebcamVisible, toggleWebcamVisibility, isUIVisible, toggleUIVisibility, isPaused, togglePause, waveCount, resetWaveCount, isCameraAnimating, isWaveCountingLocked, isVideoPlaying } = useHandTrackingStore((state) => ({
    isPersonDetected: state.isPersonDetected,
    isWebcamVisible: state.isWebcamVisible,
    toggleWebcamVisibility: state.toggleWebcamVisibility,
    isUIVisible: state.isUIVisible,
    toggleUIVisibility: state.toggleUIVisibility,
    isPaused: state.isPaused,
    togglePause: state.togglePause,
    waveCount: state.waveCount,
    resetWaveCount: state.resetWaveCount,
    isCameraAnimating: state.isCameraAnimating,
    isWaveCountingLocked: state.isWaveCountingLocked,
    isVideoPlaying: state.isVideoPlaying
  }));

  return (
    <>
      {/* UI Toggle Button - Always visible */}
      <button
        onClick={toggleUIVisibility}
        className="fixed top-4 right-4 z-[60] bg-gray-900 hover:bg-gray-800 text-white p-2 rounded-full shadow-lg transition-all duration-200"
        title={isUIVisible ? 'Hide UI' : 'Show UI'}
      >
        {isUIVisible ? (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        )}
      </button>

      {/* Main UI Elements - Conditionally visible */}
      <div className={`absolute top-0 left-0 p-4 w-full flex justify-between items-center flex-row transition-opacity duration-300 ${
        isUIVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}>
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold text-white">
            Wave-Controlled Migration Globe
          </h1>
        <div className="flex items-center space-x-4 mt-2">
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full ${
              isPersonDetected ? 'bg-green-500' : 'bg-red-500'
            }`}></div>
            <span className="text-sm text-gray-300">
              {isWaveCountingLocked 
                ? (isVideoPlaying ? 'Video Playing - Waves Disabled' : 'Camera Animating - Waves Disabled')
                : (isPersonDetected ? 'Person Detected - Wave to Control Camera' : 'Waiting for Person')
              }
            </span>
          </div>
          {/* Wave counter and camera scene */}
          <div className="flex items-center space-x-4">
            <div className={`flex items-center space-x-2 px-2 py-1 rounded-md ${
              isWaveCountingLocked ? 'bg-red-900' : 'bg-gray-800'
            }`}>
              <span className="text-sm text-gray-300">👋 Waves:</span>
              <span className="text-sm font-semibold text-white">{waveCount}</span>
              {isWaveCountingLocked && (
                <span className="text-xs text-red-300 ml-1">🔒</span>
              )}
            </div>
            <div className={`flex items-center space-x-2 px-2 py-1 rounded-md ${isCameraAnimating ? 'bg-orange-900 animate-pulse' : 'bg-blue-900'}`}>
              <span className="text-sm text-gray-300">
                {isCameraAnimating ? '🎬 Transitioning...' : '🎬 Scene:'}
              </span>
              <span className={`text-sm font-semibold ${isCameraAnimating ? 'text-orange-200' : 'text-blue-200'}`}>
                {(() => {
                  if (waveCount === 0) return 'Overview 🌍';
                  const sceneOrder = ['Whales 🐋', 'Birds 🦅', 'Humans 🚶', 'Overview 🌍'];
                  const sceneIndex = (waveCount - 1) % 4;
                  console.log(`UI: Wave ${waveCount}, Scene Index: ${sceneIndex}, Scene: ${sceneOrder[sceneIndex]}`);
                  return sceneOrder[sceneIndex];
                })()}
              </span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="text-right flex flex-col items-end space-y-2">
        <button
          onClick={toggleWebcamVisibility}
          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-md transition-colors duration-200 flex items-center space-x-2"
        >
          <span>{isWebcamVisible ? '👁️' : '🙈'}</span>
          <span>{isWebcamVisible ? 'Hide Camera' : 'Show Camera'}</span>
        </button>

        <button
          onClick={togglePause}
          className="px-3 py-1 bg-gray-700 hover:bg-gray-800 text-white text-sm rounded-md transition-colors duration-200 flex items-center space-x-2"
        >
          <span>{isPaused ? '▶️' : '⏸️'}</span>
          <span>{isPaused ? 'Resume' : 'Pause'}</span>
        </button>

        <button
          onClick={resetWaveCount}
          className="px-3 py-1 bg-purple-700 hover:bg-purple-800 text-white text-sm rounded-md transition-colors duration-200 flex items-center space-x-2"
        >
          <span>🔄</span>
          <span>Reset Waves</span>
        </button>
        
        <div className="text-sm text-gray-400">
          Step in view → Full color • Wave to cycle camera views
        </div>
        <div className="text-xs text-gray-600">
          🐋 Whales → 🦅 Birds → 🚶 Humans → 🌍 Overview
        </div>
        </div>
      </div>
    </>
  );
}
