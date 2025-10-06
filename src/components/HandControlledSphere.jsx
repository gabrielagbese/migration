import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useHandTrackingStore } from '../store/handTrackingStore';
import * as THREE from 'three';

const HandControlledSphere = () => {
  const meshRef = useRef();
  const sphereRotation = useRef(new THREE.Euler(0, 0, 0));
  
  const { handMovementDelta, isHandDetected, isPinching } = useHandTrackingStore((state) => ({
    handMovementDelta: state.handMovementDelta,
    isHandDetected: state.isHandDetected,
    isPinching: state.isPinching()
  }));

  useFrame((state, delta) => {
    if (meshRef.current) {
      // Keep sphere at center position
      meshRef.current.position.set(0, 0, 0);
      
      // Apply orbit-style rotation based on hand movement deltas
      if (isHandDetected && (handMovementDelta.x !== 0 || handMovementDelta.y !== 0)) {
        // Apply rotation changes like mouse drag in orbit controls
        // Moving hand right = rotate around Y-axis (like dragging mouse right)
        // Moving hand down = rotate around X-axis (like dragging mouse down)
        sphereRotation.current.y += handMovementDelta.x; // Horizontal movement
        sphereRotation.current.x += handMovementDelta.y; // Vertical movement
        
        // Apply the accumulated rotation
        meshRef.current.rotation.copy(sphereRotation.current);
      } else if (!isHandDetected) {
        // Gentle auto-rotation when no hand detected
        sphereRotation.current.x += delta * 0.1;
        sphereRotation.current.y += delta * 0.15;
        meshRef.current.rotation.copy(sphereRotation.current);
      }
      
      // Visual feedback for hand detection and gestures
      if (isHandDetected) {
        // Scale based on pinching gesture
        const scale = isPinching ? 1.3 : 1.0;
        meshRef.current.scale.lerp(new THREE.Vector3(scale, scale, scale), delta * 8);
        
        // Change material properties when pinching
        if (meshRef.current.material) {
          meshRef.current.material.emissive.setRGB(
            isPinching ? 0.2 : 0,
            isPinching ? 0.4 : 0,
            isPinching ? 0.8 : 0
          );
          meshRef.current.material.emissiveIntensity = isPinching ? 0.5 : 0;
        }
      } else {
        // Return to default scale when no hand detected
        meshRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), delta * 5);
        if (meshRef.current.material) {
          meshRef.current.material.emissive.setRGB(0, 0, 0);
          meshRef.current.material.emissiveIntensity = 0;
        }
      }
    }
  });

  return (
    <group ref={meshRef}>
      {/* Main sphere with grid pattern */}
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[1, 32, 32]} />
        <meshPhysicalMaterial
          color={isHandDetected ? "#3b82f6" : "#6b7280"}
          metalness={0.2}
          roughness={0.3}
          wireframe={false}
        />
      </mesh>
      
      {/* Grid lines for rotation visibility */}
      <mesh>
        <sphereGeometry args={[1.01, 16, 16]} />
        <meshBasicMaterial 
          color="#ffffff" 
          wireframe={true}
          transparent={true}
          opacity={0.4}
        />
      </mesh>
      
      {/* Coordinate indicators */}
      {/* Red dot for "north pole" */}
      <mesh position={[0, 1, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshBasicMaterial color="#ff0000" />
      </mesh>
      
      {/* Green dot for reference point */}
      <mesh position={[1, 0, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshBasicMaterial color="#00ff00" />
      </mesh>
      
      {/* Blue dot for another reference */}
      <mesh position={[0, 0, 1]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshBasicMaterial color="#0000ff" />
      </mesh>
    </group>
  );
};

export default HandControlledSphere;
