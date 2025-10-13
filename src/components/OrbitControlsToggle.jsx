import React from 'react';
import { useHandTrackingStore } from '../store/handTrackingStore';

const OrbitControlsToggle = () => {
  const { isOrbitControlsEnabled, toggleOrbitControls, isUIVisible } = useHandTrackingStore();

  if (!isUIVisible) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 z-50">
      <button
        onClick={toggleOrbitControls}
        className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 ${
          isOrbitControlsEnabled
            ? 'bg-green-500 hover:bg-green-600 text-white shadow-lg'
            : 'bg-gray-700 hover:bg-gray-600 text-gray-300 border border-gray-600'
        }`}
      >
        {isOrbitControlsEnabled ? '🎮 Orbit ON' : '🎮 Orbit OFF'}
      </button>
      {isOrbitControlsEnabled && (
        <div className="mt-2 text-xs text-green-400 bg-black bg-opacity-50 px-2 py-1 rounded">
          Camera animations paused
        </div>
      )}
    </div>
  );
};

export default OrbitControlsToggle;
