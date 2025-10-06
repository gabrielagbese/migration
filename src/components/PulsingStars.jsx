import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useHandTrackingStore } from '../store/handTrackingStore';

const PulsingStars = ({ count = 2000 }) => {
  const starsRef = useRef();
  const timeRef = useRef(0);

  // Generate star positions and initial properties
  const { positions, colors, sizes } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Random positions in a large sphere around the scene
      const radius = 100 + Math.random() * 400;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      // Random star colors (mostly white with some blue/yellow tints)
      const colorVariation = Math.random();
      if (colorVariation < 0.8) {
        // White stars
        colors[i * 3] = 1;
        colors[i * 3 + 1] = 1;
        colors[i * 3 + 2] = 1;
      } else if (colorVariation < 0.9) {
        // Blue-ish stars
        colors[i * 3] = 0.8;
        colors[i * 3 + 1] = 0.9;
        colors[i * 3 + 2] = 1;
      } else {
        // Yellow-ish stars
        colors[i * 3] = 1;
        colors[i * 3 + 1] = 1;
        colors[i * 3 + 2] = 0.8;
      }

      // Random sizes for visual variety
      sizes[i] = Math.random() * 2 + 0.5;
    }

    return { positions, colors, sizes };
  }, [count]);

  // Create material with custom shader for pulsing effect
  const starMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        pixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
      },
      vertexShader: `
        uniform float time;
        uniform float pixelRatio;
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        varying float vOpacity;

        void main() {
          vColor = color;
          
          // Individual pulsing based on position for variety
          float pulse = sin(time * 2.0 + position.x * 0.01 + position.y * 0.01) * 0.3 + 0.7;
          vOpacity = pulse;
          
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * pulse * pixelRatio * (300.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vOpacity;

        void main() {
          // Create circular star shape
          vec2 center = gl_PointCoord - 0.5;
          float distance = length(center);
          
          if (distance > 0.5) discard;
          
          // Soft glow effect
          float alpha = 1.0 - (distance / 0.5);
          alpha = pow(alpha, 2.0);
          
          gl_FragColor = vec4(vColor, alpha * vOpacity);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
  }, []);

  const animationSpeed = useHandTrackingStore((s) => s.animationSpeed);

  useFrame((state, delta) => {
    if (animationSpeed === 0) return; // Only stop during video
    if (starsRef.current && starMaterial) {
      timeRef.current += delta * animationSpeed; // Apply speed multiplier
      starMaterial.uniforms.time.value = timeRef.current;
    }
  });

  return (
    <points ref={starsRef} material={starMaterial}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={count}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          array={colors}
          count={count}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-size"
          array={sizes}
          count={count}
          itemSize={1}
        />
      </bufferGeometry>
    </points>
  );
};

export default PulsingStars;
