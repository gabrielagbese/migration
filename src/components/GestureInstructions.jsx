import React, { useState, useEffect } from 'react';

/**
 * Gesture Instructions Overlay
 * Shows gesture controls when the app first loads
 */
const GestureInstructions = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [hasShown, setHasShown] = useState(false);

  useEffect(() => {
    // Show instructions after a short delay on first load
    const timer = setTimeout(() => {
      if (!hasShown) {
        setIsVisible(true);
        setHasShown(true);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [hasShown]);

  const hideInstructions = () => {
    setIsVisible(false);
  };

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed bottom-4 left-4 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-medium z-40 transition-colors"
      >
        🤲 Show Gestures
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md mx-4 shadow-2xl">
        <div className="text-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            🌍 Migration Globe Controls
          </h2>
          <p className="text-gray-600">
            Use hand gestures to explore different migration patterns
          </p>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
            <span className="text-2xl">👍</span>
            <div>
              <div className="font-semibold text-gray-800">Thumbs Up</div>
              <div className="text-sm text-gray-600">Watch whale migration</div>
            </div>
          </div>

          <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
            <span className="text-2xl">✌️</span>
            <div>
              <div className="font-semibold text-gray-800">Peace Sign</div>
              <div className="text-sm text-gray-600">Watch bird migration</div>
            </div>
          </div>

          <div className="flex items-center space-x-3 p-3 bg-yellow-50 rounded-lg">
            <span className="text-2xl">👋</span>
            <div>
              <div className="font-semibold text-gray-800">Open Hand</div>
              <div className="text-sm text-gray-600">Watch human migration</div>
            </div>
          </div>

          <div className="flex items-center space-x-3 p-3 bg-purple-50 rounded-lg">
            <span className="text-2xl">👊</span>
            <div>
              <div className="font-semibold text-gray-800">Closed Fist</div>
              <div className="text-sm text-gray-600">Play all sequences</div>
            </div>
          </div>

          <div className="flex items-center space-x-3 p-3 bg-orange-50 rounded-lg">
            <span className="text-2xl">🤏</span>
            <div>
              <div className="font-semibold text-gray-800">Pinch</div>
              <div className="text-sm text-gray-600">Return to overview</div>
            </div>
          </div>
        </div>

        <div className="bg-gray-100 p-3 rounded-lg mb-4">
          <div className="text-sm text-gray-700">
            <div className="font-semibold mb-1">💡 Tips:</div>
            <ul className="space-y-1 text-xs">
              <li>• Make clear, distinct gestures</li>
              <li>• Hold gesture for 1-2 seconds</li>
              <li>• Start gesture recognition in bottom-right</li>
              <li>• Use debug panel (top-left) for testing</li>
            </ul>
          </div>
        </div>

        <button
          onClick={hideInstructions}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg font-medium transition-colors"
        >
          Start Exploring 🚀
        </button>
      </div>
    </div>
  );
};

export default GestureInstructions;
