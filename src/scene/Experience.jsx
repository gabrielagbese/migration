import { OrbitControls } from "@react-three/drei";
import { Perf } from "r3f-perf";
import MigrationGlobe from "../components/HandControlledGlobe";
import PulsingStars from "../components/PulsingStars";
import CameraAnimator from "../components/CameraAnimator";
import { useHandTrackingStore } from "../store/handTrackingStore";

export const Experience = () => {
  const { isOrbitControlsEnabled, isUIVisible } = useHandTrackingStore();
  
  return (
    <>
      {/* OrbitControls conditionally enabled */}
      {isOrbitControlsEnabled && (
        <OrbitControls 
          enablePan={true} 
          enableZoom={true} 
          enableRotate={true}
          autoRotate={false}
        />
      )}
      
      {/* Enhanced lighting for bright, visible globe */}
      <ambientLight intensity={0.6} />
      <directionalLight 
        position={[10, 5, 5]} 
        intensity={1.6} 
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.1}
        shadow-camera-far={50}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
      <directionalLight 
        position={[-10, -5, -5]} 
        intensity={0.8}
        color="#8888ff"
      />
      <pointLight position={[5, 10, 5]} intensity={0.6} color="#ffffff" />
      <pointLight position={[-5, -10, -5]} intensity={0.4} color="#88ccff" />
      
      {/* Pulsing starfield background */}
      <PulsingStars count={3000} />
      
      {/* Migration globe with wave detection */}
      <MigrationGlobe />
      
      {/* Wave-triggered camera animations */}
      <CameraAnimator />
      
      {/* Performance Monitor - enabled for gesture control testing */}
      {isUIVisible && <Perf position="top-left" />}
    </>
  );
};
