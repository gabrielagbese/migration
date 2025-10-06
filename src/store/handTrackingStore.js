import { create } from 'zustand';

export const useHandTrackingStore = create((set, get) => ({
    // Person detection state (for visual feedback only)
    isPersonDetected: false,

    // UI state
    isWebcamVisible: true,
    isUIVisible: true, // Controls visibility of all UI elements except the toggle button
    isPaused: false,
    animationSpeed: 1.0, // 1.0 = normal, 0.2 = slow (for animal viewing), 0 = paused

    // Wave counting
    waveCount: 0,
    isWaveCountingLocked: false, // Prevents multiple waves during animation/video
    
    // Camera animation state
    isCameraAnimating: false,

    // Video playback state
    isVideoPlaying: false,
    currentVideo: null, // 'whales', 'birds', 'people', or null

    // Model tracking for camera targeting
    modelRefs: {
        whales: [], // Array of whale model refs
        birds: [], // Array of bird model refs
        humans: [] // Array of human model refs
    },

    // Actions
    setIsPersonDetected: (detected) => set({ isPersonDetected: detected }),

    // Wave counter actions
    incrementWaveCount: () => {
        const state = get();
        if (state.isWaveCountingLocked) {
            console.log('🚫 Wave counting locked - ignoring additional waves');
            return;
        }
        console.log('👋 Wave counted, locking further waves until sequence complete');
        set({ waveCount: state.waveCount + 1, isWaveCountingLocked: true });
    },
    resetWaveCount: () => set({ waveCount: 0, isWaveCountingLocked: false }),
    unlockWaveCounting: () => {
        console.log('🔓 Wave counting unlocked - ready for next wave');
        set({ isWaveCountingLocked: false });
    },

    // Camera animation actions
    setCameraAnimating: (animating) => set({ isCameraAnimating: animating }),

    // Video playback actions
    setVideoPlaying: (playing, videoType = null) => {
        set({ isVideoPlaying: playing, currentVideo: videoType });
        // Unlock wave counting when video ends (playing = false)
        if (!playing) {
            const unlockWaveCounting = get().unlockWaveCounting;
            unlockWaveCounting();
        }
    },

    // Model reference actions
    registerModelRef: (type, ref) => set((state) => ({
        modelRefs: {
            ...state.modelRefs,
            [type]: [...state.modelRefs[type], ref]
        }
    })),
    clearModelRefs: (type) => set((state) => ({
        modelRefs: {
            ...state.modelRefs,
            [type]: []
        }
    })),
    getTargetModel: (type) => {
        const refs = get().modelRefs[type];
        if (refs.length === 0) return null;
        // Return the middle model (or first if only one)
        const middleIndex = Math.floor(refs.length / 2);
        return refs[middleIndex];
    },

    // UI actions
    toggleWebcamVisibility: () => set((state) => ({ isWebcamVisible: !state.isWebcamVisible })),
    toggleUIVisibility: () => set((state) => ({ isUIVisible: !state.isUIVisible })),
    togglePause: () => set((state) => ({ isPaused: !state.isPaused })),
    setAnimationSpeed: (speed) => set({ animationSpeed: speed })
}));
