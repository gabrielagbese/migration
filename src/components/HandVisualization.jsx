import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useHandTrackingStore } from '../store/handTrackingStore';
import * as THREE from 'three';

const HandVisualization = () => {
  const fingerSphereRefs = useRef({});
  const { fingerPositions, isHandDetected } = useHandTrackingStore((state) => ({
    fingerPositions: state.fingerPositions,
    isHandDetected: state.isHandDetected
  }));

  // Create materials for different fingers
  const fingerColors = useMemo(() => ({
    thumb: '#ff6b6b',
    index: '#4ecdc4',
    middle: '#45b7d1',
    ring: '#96ceb4',
    pinky: '#ffeaa7'
  }), []);

  const convertToScenePosition = (landmark) => {
    if (!landmark) return [0, 0, 0];
    return [
      (landmark.x - 0.5) * 8,
      -(landmark.y - 0.5) * 6,
      landmark.z * 2
    ];
  };

  useFrame(() => {
    if (isHandDetected && fingerPositions) {
      Object.entries(fingerPositions).forEach(([fingerName, position]) => {
        const sphereRef = fingerSphereRefs.current[fingerName];
        if (sphereRef && position) {
          const [x, y, z] = convertToScenePosition(position);
          sphereRef.position.set(x, y, z);
          sphereRef.visible = true;
        }
      });
    } else {
      // Hide all finger spheres when no hand detected
      Object.values(fingerSphereRefs.current).forEach(sphere => {
        if (sphere) sphere.visible = false;
      });
    }
  });

  return (
    <group>
      {Object.entries(fingerColors).map(([fingerName, color]) => (
        <mesh
          key={fingerName}
          ref={(ref) => {
            if (ref) fingerSphereRefs.current[fingerName] = ref;
          }}
          visible={false}
        >
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
};

export default HandVisualization;
