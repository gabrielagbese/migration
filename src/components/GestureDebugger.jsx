import React, { useState } from 'react';
import { useHandTrackingStore } from '../store/handTrackingStore';

/**
 * Gesture Debugger Component
 * Shows current gesture state and provides manual testing controls
 */
const GestureDebugger = () => {
  const [isVisible, setIsVisible] = useState(false);
  const { 
    currentGesture, 
    isGestureControlLocked, 
    currentScene,
    playAllMode,
    playAllIndex,
    triggerGestureAction,
    isVideoPlaying,
    currentVideo,
    isPersonDetected,
    isUIVisible
  } = useHandTrackingStore();

  const gestureInfo = {
    thumbs_up: { emoji: '👍', name: 'Thumbs Up', action: 'Whales Migration' },
    peace_sign: { emoji: '✌️', name: 'Victory', action: 'Birds Migration' },
    open_hand: { emoji: '👋', name: 'Open Palm', action: 'Humans Migration' },
    closed_fist: { emoji: '✊', name: 'Closed Fist', action: 'Play All Sequences' },
    pinch: { emoji: '☝', name: 'Pointing Up', action: 'Skip Video' },
    none: { emoji: '❌', name: 'No Gesture', action: '' }
  };

  const testGesture = (gestureName) => {
    console.log(`🧪 Testing gesture: ${gestureName}`);
    triggerGestureAction(gestureName);
  };

  if (!isVisible || !isUIVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed top-4 left-4 bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-lg text-sm font-medium z-50 transition-colors"
        style={{ display: isUIVisible ? 'block' : 'none' }}
      >
        🧪 Debug Gestures
      </button>
    );
  }

  return (
    <div className="fixed top-4 left-4 bg-black bg-opacity-90 text-white p-4 rounded-lg shadow-lg z-50 max-w-sm">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-lg font-bold">Gesture Debugger</h3>
        <button
          onClick={() => setIsVisible(false)}
          className="text-gray-400 hover:text-white"
        >
          ✕
        </button>
      </div>

      {/* Current State */}
      <div className="space-y-2 mb-4">
        <div className="flex justify-between">
          <span className="text-gray-300">Current Gesture:</span>
          <span className="text-blue-300">
            {currentGesture ? gestureInfo[currentGesture]?.emoji + ' ' + gestureInfo[currentGesture]?.name : 'None'}
          </span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-gray-300">Control Locked:</span>
          <span className={isGestureControlLocked ? 'text-red-300' : 'text-green-300'}>
            {isGestureControlLocked ? '🔒 Yes' : '🔓 No'}
          </span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-300">Current Scene:</span>
          <span className="text-blue-300">{currentScene}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-300">Play All Mode:</span>
          <span className={playAllMode ? 'text-yellow-300' : 'text-gray-400'}>
            {playAllMode ? `🎬 Active (${playAllIndex + 1}/3)` : '⏹️ Inactive'}
          </span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-300">Person Detection:</span>
          <span className={isPersonDetected ? 'text-green-300' : 'text-red-300'}>
            {isPersonDetected ? '👤 Detected' : '👻 None'}
          </span>
        </div>

        {isVideoPlaying && (
          <div className="flex justify-between">
            <span className="text-gray-300">Playing Video:</span>
            <span className="text-orange-300">{currentVideo}</span>
          </div>
        )}
      </div>

      {/* Manual Gesture Testing */}
      <div className="border-t border-gray-700 pt-3">
        <div className="text-sm font-semibold mb-2 text-gray-200">Test Gestures:</div>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(gestureInfo).map(([key, info]) => {
            if (key === 'none') return null;
            return (
              <button
                key={key}
                onClick={() => testGesture(key)}
                disabled={isGestureControlLocked}
                className="bg-gray-800 hover:bg-gray-700 disabled:bg-gray-900 disabled:text-gray-500 text-white px-2 py-1 rounded text-xs transition-colors"
                title={info.action}
              >
                {info.emoji} {info.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Performance Info */}
      <div className="border-t border-gray-700 pt-3 mt-3">
        <div className="text-xs text-gray-400">
          <div>💡 Use this panel to test gestures manually</div>
          <div>🎯 Check gesture recognition accuracy</div>
          <div>🔧 Debug state transitions</div>
        </div>
      </div>
    </div>
  );
};

export default GestureDebugger;
