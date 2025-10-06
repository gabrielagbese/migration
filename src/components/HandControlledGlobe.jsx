import React, { useRef, useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useHandTrackingStore } from '../store/handTrackingStore';
import GlobeMarkers from './GlobeMarkers';
import * as THREE from 'three';

const MigrationGlobe = () => {
  const meshRef = useRef();
  const cloudsRef = useRef();
  const globeRotation = useRef(new THREE.Euler(0, 0, 0));
  const autoRotationRef = useRef(0);
  const cloudTimeRef = useRef(0);
  
  const { isPersonDetected } = useHandTrackingStore((state) => ({
    isPersonDetected: state.isPersonDetected
  }));

  // Load Earth textures including displacement map for 3D topography
  const earthTexture = useLoader(THREE.TextureLoader, 'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg');
  const bumpTexture = useLoader(THREE.TextureLoader, 'https://unpkg.com/three-globe/example/img/earth-topology.png');
  const displacementTexture = useLoader(THREE.TextureLoader, 'https://unpkg.com/three-globe/example/img/earth-topology.png');
  
  // Create high-resolution sphere geometry for detailed displacement
  const sphereGeometry = useMemo(() => {
    return new THREE.SphereGeometry(1, 256, 256); // High segment count for detailed topography
  }, []);

  // Create adaptive Earth material with displacement mapping
  const earthMaterial = useMemo(() => {
    // Create a clone of the earth texture for color manipulation
    const processedTexture = earthTexture.clone();
    processedTexture.needsUpdate = true;
    
    return new THREE.MeshStandardMaterial({
      map: processedTexture,
      bumpMap: bumpTexture,
      bumpScale: 0.02,
      displacementMap: displacementTexture,
      displacementScale: 0.05, // Adjust this for mountain height
      roughness: 0.7,
      metalness: 0.1
    });
  }, [earthTexture, bumpTexture, displacementTexture]);

  // Color intensity shader material for grayscale transitions
  const adaptiveShaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        earthTexture: { value: earthTexture },
        bumpTexture: { value: bumpTexture },
        displacementTexture: { value: displacementTexture },
        colorIntensity: { value: 0.0 }, // 0 = grayscale, 1 = full color
        blueBoost: { value: 1.5 }, // Boost for ocean blues
        displacementScale: { value: 0.05 }
      },
      vertexShader: `
        uniform sampler2D displacementTexture;
        uniform float displacementScale;
        varying vec2 vUv;
        varying vec3 vNormal;
        
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          
          // Sample displacement map for vertex displacement
          float displacement = texture2D(displacementTexture, uv).r;
          vec3 newPosition = position + normal * displacement * displacementScale;
          
          gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D earthTexture;
        uniform sampler2D bumpTexture;
        uniform float colorIntensity;
        uniform float blueBoost;
        
        varying vec2 vUv;
        varying vec3 vNormal;
        
        void main() {
          // Sample the earth texture
          vec4 earthColor = texture2D(earthTexture, vUv);
          
          // Enhance blue colors (oceans)
          earthColor.b *= blueBoost;
          earthColor.rgb = clamp(earthColor.rgb, 0.0, 1.0);
          
          // Calculate grayscale version
          float gray = dot(earthColor.rgb, vec3(0.299, 0.587, 0.114));
          vec3 grayscaleColor = vec3(gray);
          
          // Interpolate between grayscale and color based on colorIntensity
          vec3 finalColor = mix(grayscaleColor, earthColor.rgb, colorIntensity);
          
          // Brightness boost
          finalColor *= 1.4;
          
          gl_FragColor = vec4(finalColor, 1.0);
        }
      `,
      side: THREE.DoubleSide
    });
  }, [earthTexture, bumpTexture, displacementTexture]);

  // Create wispy clouds layer
  const cloudGeometry = useMemo(() => new THREE.SphereGeometry(1.05, 64, 64), []);
  const cloudMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        cloudOpacity: { value: 0.3 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform float cloudOpacity;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        // Simple noise function for cloud generation
        float noise(vec2 p) {
          return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
        }
        
        float fbm(vec2 p) {
          float value = 0.0;
          float amplitude = 0.5;
          float frequency = 1.0;
          
          for(int i = 0; i < 4; i++) {
            value += amplitude * noise(p * frequency);
            amplitude *= 0.5;
            frequency *= 2.0;
          }
          return value;
        }
        
        void main() {
          // Create animated cloud patterns
          vec2 cloudUv = vUv * 8.0 + time * 0.02;
          float cloudPattern = fbm(cloudUv);
          cloudPattern += fbm(cloudUv * 2.0 + time * 0.01) * 0.5;
          cloudPattern += fbm(cloudUv * 4.0 - time * 0.015) * 0.25;
          
          // Make clouds more sparse and wispy
          cloudPattern = smoothstep(0.4, 0.8, cloudPattern);
          cloudPattern *= smoothstep(0.0, 0.3, cloudPattern);
          
          // Fade clouds at poles for more realistic distribution
          float polesFade = smoothstep(0.1, 0.5, abs(vUv.y - 0.5));
          cloudPattern *= polesFade;
          
          // Soft alpha based on viewing angle
          float fresnel = 1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0)));
          float alpha = cloudPattern * cloudOpacity * fresnel;
          
          gl_FragColor = vec4(1.0, 1.0, 1.0, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide
    });
  }, []);

  // Create atmosphere geometry
  const atmosphereGeometry = useMemo(() => new THREE.SphereGeometry(1.1, 64, 64), []);
  const atmosphereMaterial = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      uniform vec3 atmosphereColor;
      void main() {
        float intensity = pow(0.7 - dot(vNormal, vec3(0, 0, 1.0)), 2.0);
        gl_FragColor = vec4(atmosphereColor, 1.0) * intensity;
      }
    `,
    uniforms: {
      atmosphereColor: { value: new THREE.Color(0x69b7d3) }
    },
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true
  }), []);

  const animationSpeed = useHandTrackingStore((s) => s.animationSpeed);

  useFrame((state, delta) => {
    const adjustedDelta = delta * animationSpeed; // Apply speed multiplier
    if (animationSpeed === 0) return; // Only fully stop if speed is 0 (during video)
    if (meshRef.current) {
      // Update cloud animation time
      cloudTimeRef.current += adjustedDelta;
      if (cloudMaterial.uniforms) {
        cloudMaterial.uniforms.time.value = cloudTimeRef.current;
      }
      
      // Animate clouds independently (slower rotation)
      if (cloudsRef.current) {
        cloudsRef.current.rotation.y += adjustedDelta * 0.02; // Slow cloud movement
        cloudsRef.current.rotation.x += adjustedDelta * 0.005; // Slight vertical drift
      }
      
      // Keep globe at center position
      meshRef.current.position.set(0, 0, 0);
      
      // Consistent auto-rotation for camera tracking (no hand interference)
      autoRotationRef.current += adjustedDelta * 0.04; // Steady rotation speed
      globeRotation.current.y = autoRotationRef.current;
      meshRef.current.rotation.copy(globeRotation.current);

      // Visual feedback based on person detection only
      if (isPersonDetected) {
        // Person detected - full color and normal size
        adaptiveShaderMaterial.uniforms.colorIntensity.value = THREE.MathUtils.lerp(
          adaptiveShaderMaterial.uniforms.colorIntensity.value, 1.0, adjustedDelta * 3
        );
        meshRef.current.scale.lerp(new THREE.Vector3(1.0, 1.0, 1.0), adjustedDelta * 4);
        atmosphereMaterial.uniforms.atmosphereColor.value.setHex(0x69b7d3);
        
      } else {
        // No person - grayscale, small
        adaptiveShaderMaterial.uniforms.colorIntensity.value = THREE.MathUtils.lerp(
          adaptiveShaderMaterial.uniforms.colorIntensity.value, 0.0, adjustedDelta * 2
        );
        meshRef.current.scale.lerp(new THREE.Vector3(0.7, 0.7, 0.7), adjustedDelta * 3);
        atmosphereMaterial.uniforms.atmosphereColor.value.setHex(0x888888);
      }
    }
  });

  return (
    <group ref={meshRef}>
      {/* Main Earth sphere with topographical displacement */}
      <mesh castShadow receiveShadow geometry={sphereGeometry}>
        <primitive object={adaptiveShaderMaterial} />
      </mesh>
      
      {/* Wispy cloud layer */}
      <mesh ref={cloudsRef} geometry={cloudGeometry} material={cloudMaterial} />
      
      {/* Globe markers and bird migration */}
      <GlobeMarkers showMigration={true} />
      
      {/* Atmosphere */}
      <mesh geometry={atmosphereGeometry} material={atmosphereMaterial} />
    </group>
  );
};

export default MigrationGlobe;
