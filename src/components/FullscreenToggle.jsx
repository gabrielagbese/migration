import React, { useState, useEffect } from 'react';
import { useHandTrackingStore } from '../store/handTrackingStore';

const FullscreenToggle = () => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { isUIVisible } = useHandTrackingStore();

  // Check if we're currently in fullscreen mode
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        // Enter fullscreen
        await document.documentElement.requestFullscreen();
      } else {
        // Exit fullscreen
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error('Error toggling fullscreen:', error);
    }
  };

  if (!isUIVisible) {
    return null;
  }

  return (
    <button
      onClick={toggleFullscreen}
      className={`fixed top-16 right-4 z-50 px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 ${
        isFullscreen
          ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-lg'
          : 'bg-gray-700 hover:bg-gray-600 text-gray-300 border border-gray-600'
      }`}
      title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
    >
      {isFullscreen ? '🔲 Exit Fullscreen' : '⛶ Fullscreen'}
    </button>
  );
};

export default FullscreenToggle;