import React, { useRef, useEffect, useState } from 'react';
import { useHandTrackingStore } from '../store/handTrackingStore';

const VideoPlayer = () => {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const { isVideoPlaying, currentVideo, setVideoPlaying, isUIVisible } = useHandTrackingStore();
  const [currentSequenceIndex, setCurrentSequenceIndex] = useState(0);

  // Video file mapping - humans now has a sequence of videos
  const videoFiles = {
    whales: ['/videos/whales.mp4'],
    birds: ['/videos/birds.mp4'],
    humans: ['/videos/desert.mp4', '/videos/train.mp4', '/videos/boat.mp4'] // Sequence for human migration
  };

  // Audio file mapping - corresponding audio for each video
  const audioFiles = {
    whales: ['/audio/whales.mp3'],
    birds: ['/audio/birds.mp3'],
    humans: ['/audio/desert.mp3', '/audio/train.mp3', '/audio/boat.mp3'] // Sequence for human migration audio
  };

  // Get display names for videos
  const getVideoDisplayName = (videoType, index) => {
    if (videoType === 'humans') {
      const names = ['🏜️ Desert Journey', '🚂 Train Journey', '⛵ Boat Journey'];
      return names[index] || '🚶 Human Migration';
    }
    if (videoType === 'whales') return '🐋 Whale Migration';
    if (videoType === 'birds') return '🦅 Bird Migration';
    return 'Migration';
  };

  // Reset sequence index when starting a new video type
  useEffect(() => {
    if (isVideoPlaying && currentVideo) {
      setCurrentSequenceIndex(0);
    }
  }, [currentVideo, isVideoPlaying]);

  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio) return;

    if (isVideoPlaying && currentVideo) {
      const videoSequence = videoFiles[currentVideo];
      const audioSequence = audioFiles[currentVideo];
      if (!videoSequence || currentSequenceIndex >= videoSequence.length) return;

      // Start playing current video and audio in sequence
      const videoSrc = videoSequence[currentSequenceIndex];
      const audioSrc = audioSequence[currentSequenceIndex];
      
      video.src = videoSrc;
      audio.src = audioSrc;
      
      video.currentTime = 0;
      audio.currentTime = 0;
      
      // Synchronize playback
      const playBoth = async () => {
        try {
          await Promise.all([
            video.play(),
            audio.play()
          ]);
        } catch (error) {
          console.error('Error playing video/audio:', error);
        }
      };
      
      playBoth();
      
      console.log(`🎬 Playing video ${currentSequenceIndex + 1}/${videoSequence.length}: ${videoSrc}`);
      console.log(`🎵 Playing audio ${currentSequenceIndex + 1}/${audioSequence.length}: ${audioSrc}`);
    } else {
      // Stop video and audio
      video.pause();
      audio.pause();
      video.src = '';
      audio.src = '';
    }
  }, [isVideoPlaying, currentVideo, currentSequenceIndex]);

  // Handle video end - play next in sequence or finish
  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio) return;

    const handleVideoEnd = () => {
      const videoSequence = videoFiles[currentVideo];
      const nextIndex = currentSequenceIndex + 1;
      
      if (nextIndex < videoSequence.length) {
        // Play next video in sequence
        console.log(`🎬 Video ${currentSequenceIndex + 1} ended, playing next in sequence...`);
        setCurrentSequenceIndex(nextIndex);
      } else {
        // Sequence complete
        console.log(`🎬 Video sequence complete: ${currentVideo}`);
        setVideoPlaying(false, null);
        setCurrentSequenceIndex(0);
      }
    };

    const handleAudioEnd = () => {
      // Audio ended - this is mainly for debugging, video should control the sequence
      console.log(`🎵 Audio ${currentSequenceIndex + 1} ended`);
    };

    video.addEventListener('ended', handleVideoEnd);
    audio.addEventListener('ended', handleAudioEnd);
    
    return () => {
      video.removeEventListener('ended', handleVideoEnd);
      audio.removeEventListener('ended', handleAudioEnd);
    };
  }, [currentVideo, currentSequenceIndex, setVideoPlaying]);

  if (!isVideoPlaying || !currentVideo) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
      <video
        ref={videoRef}
        className="w-full h-full object-cover"
        controls={false}
        muted={false}
        playsInline
      />
      
      {/* Video overlay info - Conditionally visible */}
      <div className={`absolute top-6 left-6 text-white bg-black bg-opacity-70 px-4 py-3 rounded-lg transition-opacity duration-300 ${
        isUIVisible ? 'opacity-100' : 'opacity-0'
      }`}>
        <div className="text-lg font-semibold">
          {getVideoDisplayName(currentVideo, currentSequenceIndex)}
        </div>
        {/* Show progress for sequences */}
        {videoFiles[currentVideo]?.length > 1 && (
          <div className="mt-2">
            <div className="text-sm text-gray-300 mb-2">
              Part {currentSequenceIndex + 1} of {videoFiles[currentVideo].length}
            </div>
            {/* Progress dots */}
            <div className="flex space-x-2">
              {videoFiles[currentVideo].map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full transition-all ${
                    index === currentSequenceIndex
                      ? 'bg-blue-500 w-8'
                      : index < currentSequenceIndex
                      ? 'bg-green-500'
                      : 'bg-gray-500'
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Skip button - Conditionally visible */}
      <button
        onClick={() => {
          setVideoPlaying(false, null);
          setCurrentSequenceIndex(0);
        }}
        className={`absolute top-6 right-6 bg-gray-800 hover:bg-gray-700 text-white px-4 py-3 rounded-lg text-base font-medium transition-all duration-300 shadow-lg ${
          isUIVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        Skip All ⏭️
      </button>

      {/* Gesture skip indicator - Always visible during video playback */}
      <div className="absolute bottom-6 right-6 bg-black bg-opacity-80 text-white px-4 py-3 rounded-lg text-sm font-medium shadow-lg border border-gray-600">
        <div className="flex items-center space-x-2">
          <span className="text-lg">☝</span>
          <span>Point up to skip</span>
        </div>
      </div>

      {/* Hidden audio element for synchronized playback */}
      <audio
        ref={audioRef}
        preload="auto"
        style={{ display: 'none' }}
      />
    </div>
  );
};

export default VideoPlayer;
