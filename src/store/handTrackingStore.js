import { create } from 'zustand';

export const useHandTrackingStore = create((set, get) => ({
    // Person detection state (for visual feedback only)
    isPersonDetected: false,

    // UI state
    isWebcamVisible: true,
    isUIVisible: true,
    animationSpeed: 1.0, // 1.0 = normal, 0.2 = slow (for animal viewing)

    // Simplified gesture system
    currentGesture: null,
    isGestureControlLocked: false, // Prevents gestures during sequences
    currentScene: 'overview', // 'overview', 'whales', 'birds', 'humans'
    playAllMode: false, // True only when "closed_fist" triggers play-all sequence
    playAllIndex: 0, // Current index in play-all sequence

    // Camera animation state
    isCameraAnimating: false,

    // OrbitControls state
    isOrbitControlsEnabled: false,

    // Video playback state
    isVideoPlaying: false,
    currentVideo: null,

    // Model tracking for camera targeting
    modelRefs: {
        whales: [],
        birds: [],
        humans: []
    },

    // Actions
    setIsPersonDetected: (detected) => set({ isPersonDetected: detected }),

    // Simplified gesture control
    triggerGestureAction: (gestureName) => {
        const state = get();
        
        // Allow skip gesture even when locked, ignore others when locked
        const isSkipGesture = gestureName === 'pinch';
        if (state.isGestureControlLocked && !isSkipGesture) {
            console.log('🚫 Gesture control locked - ignoring non-skip gesture:', gestureName);
            return;
        }

        console.log('🤲 Processing gesture:', gestureName);
        set({ currentGesture: gestureName });

        switch (gestureName) {
            case 'thumbs_up':
                console.log('🐋 Starting whales sequence');
                get().startSequence('whales');
                break;
            case 'peace_sign':
                console.log('🦅 Starting birds sequence');
                get().startSequence('birds');
                break;
            case 'open_hand':
                console.log('🚶 Starting humans sequence');
                get().startSequence('humans');
                break;
            case 'closed_fist':
                console.log('🎬 Starting play-all sequence');
                get().startPlayAllSequence();
                break;
            case 'pinch':
                console.log('⏭️ Skipping video');
                get().skipVideo();
                break;
            default:
                console.log('❓ Unknown gesture:', gestureName);
        }
    },

    // Start individual sequence
    startSequence: (sceneType) => {
        console.log(`🎯 Starting ${sceneType} sequence`);
        set({ 
            isGestureControlLocked: true,
            currentScene: sceneType,
            playAllMode: false
        });
    },

    // Start play-all sequence
    startPlayAllSequence: () => {
        console.log('🎬 Starting play-all sequence');
        set({ 
            isGestureControlLocked: true,
            playAllMode: true,
            playAllIndex: 0,
            currentScene: 'whales' // Start with whales
        });
    },

    // Skip video functionality
    skipVideo: () => {
        const state = get();
        
        if (state.isVideoPlaying) {
            console.log('⏭️ Skipping current video');
            // Stop current video and complete the sequence
            set({ isVideoPlaying: false, currentVideo: null });
            get().completeSequence();
        } else {
            console.log('⏭️ No video playing, returning to overview');
            get().returnToOverview();
        }
    },

    // Return to overview
    returnToOverview: () => {
        console.log('🏠 Returning to overview');
        set({ 
            currentScene: 'overview',
            playAllMode: false,
            playAllIndex: 0,
            isGestureControlLocked: false
        });
    },

    // Complete current sequence (called when video ends)
    completeSequence: () => {
        const state = get();
        
        if (state.playAllMode) {
            // In play-all mode, advance to next sequence
            const sequences = ['whales', 'birds', 'humans'];
            const nextIndex = state.playAllIndex + 1;
            
            if (nextIndex < sequences.length) {
                console.log(`🎬 Play-all: advancing to ${sequences[nextIndex]} (${nextIndex + 1}/${sequences.length})`);
                set({ 
                    playAllIndex: nextIndex,
                    currentScene: sequences[nextIndex]
                });
            } else {
                console.log('🎬 Play-all complete, returning to overview');
                get().returnToOverview();
            }
        } else {
            // Individual sequence complete, return to overview
            console.log('🎯 Individual sequence complete, returning to overview');
            get().returnToOverview();
        }
    },


    // Camera animation actions
    setCameraAnimating: (animating) => set({ isCameraAnimating: animating }),

    // Video playback actions
    setVideoPlaying: (playing, videoType = null) => {
        set({ isVideoPlaying: playing, currentVideo: videoType });
        
        // When video ends, complete the sequence
        if (!playing) {
            console.log('📹 Video ended, completing sequence');
            get().completeSequence();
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
    setAnimationSpeed: (speed) => set({ animationSpeed: speed }),
    toggleOrbitControls: () => set((state) => ({ isOrbitControlsEnabled: !state.isOrbitControlsEnabled }))
}));
