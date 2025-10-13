import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { latLngToVector3, generateElevatedArc } from '../utils/globeCoordinates';
import { Model as OneBird } from '../../Onebird';
import { Model as Whale } from './Whale';
import { Model as Male } from './Male';
import { useHandTrackingStore } from '../store/handTrackingStore';

// Bird migration configuration - fixed scaling and better organization
const BIRD_CONFIG = {
  // First migration path (Europe to Africa)
  path1: {
    baseScale: 0.0075, // Reduced by half from 0.015
    speed: 1.6 // Increased for faster bird movement
  },
  // Second migration path (Africa to Cape Town)
  path2: {
    baseScale: 0.00625, // Reduced by half from 0.0125
    speed: 1.6
  }
};

const GlobeMarkers = ({ showMigration = true }) => {
  const migrationGroupRef = useRef();

  // Bird migration data: Europe to Africa
  const migrationPath = useMemo(() => {
    if (!showMigration) return null;

    // Migration route coordinates
    const europeCoords = { lat: 52.5200, lng: 13.4050 }; // Berlin, Germany
    const africaCoords = { lat: -1.2921, lng: 36.8219 }; // Nairobi, Kenya
    
    const arcPoints = generateElevatedArc(
      europeCoords.lat, europeCoords.lng,
      africaCoords.lat, africaCoords.lng,
      100, // More segments for smoother bird flight
      1.0, // base radius
      0.25 // Higher arc for long-distance migration
    );

    return {
      from: 'Europe',
      to: 'Africa',
      fromCoords: europeCoords,
      toCoords: africaCoords,
      points: arcPoints,
      color: '#4a90e2'
    };
  }, [showMigration]);

  // Birds segment 2: Africa (B) to Cape Town (C)
  const migrationPath2 = useMemo(() => {
    if (!showMigration) return null;

    const africaB = { lat: -1.2921, lng: 36.8219 }; // Nairobi, Kenya (B)
    const capeTownC = { lat: -33.9249, lng: 18.4241 }; // Cape Town, South Africa (C)

    const arcPoints = generateElevatedArc(
      africaB.lat, africaB.lng,
      capeTownC.lat, capeTownC.lng,
      100,
      1.0,
      0.18
    );

    return {
      from: 'Africa',
      to: 'Cape Town',
      fromCoords: africaB,
      toCoords: capeTownC,
      points: arcPoints,
      color: '#4a90e2'
    };
  }, [showMigration]);

  // Whale migration across the Pacific (lower, near-surface arc)
  const whalePath = useMemo(() => {
    if (!showMigration) return null;

    // Central Pacific route: from North Pacific to South/Eastern Pacific
    const start = { lat: 35.0, lng: -160.0 }; // North Pacific Ocean
    const end = { lat: -15.0, lng: -120.0 };  // South/Eastern Pacific Ocean

    const arcPoints = generateElevatedArc(
      start.lat, start.lng,
      end.lat, end.lng,
      120,     // smooth path
      1.000,  // slightly closer to surface
      0.0025     // slightly lower arc height
    );

    return {
      from: 'North Pacific',
      to: 'South Pacific',
      fromCoords: start,
      toCoords: end,
      points: arcPoints,
      color: '#1ca3ec'
    };
  }, [showMigration]);

  // Whale segment 2: continue further south-east across the Pacific (B -> C)
  const whalePath2 = useMemo(() => {
    if (!showMigration) return null;

    const startB = { lat: -15.0, lng: -120.0 }; // prior end (B)
    const endC = { lat: -35.0, lng: -90.0 };   // deeper south-east Pacific (C)

    const arcPoints = generateElevatedArc(
      startB.lat, startB.lng,
      endC.lat, endC.lng,
      120,
      1.000,
      0.0025
    );

    return {
      from: 'South Pacific',
      to: 'South-East Pacific',
      fromCoords: startB,
      toCoords: endC,
      points: arcPoints,
      color: '#1ca3ec'
    };
  }, [showMigration]);

  // Foot path across Asia (low, near-surface arc)
  const asiaFootPath = useMemo(() => {
    if (!showMigration) return null;

    // Across Asia: Istanbul (Türkiye) to Tokyo (Japan)
    const start = { lat: 41.0082, lng: 28.9784 }; // Istanbul
    const end = { lat: 35.6762, lng: 139.6503 };  // Tokyo

    const arcPoints = generateElevatedArc(
      start.lat, start.lng,
      end.lat, end.lng,
      140,     // smooth path
      1.0,     // base radius
      0.003    // very low arc height (near the surface)
    );

    return {
      from: 'Istanbul',
      to: 'Tokyo',
      fromCoords: start,
      toCoords: end,
      points: arcPoints,
      color: '#f39c12'
    };
  }, [showMigration]);

  // Foot segment 2: Tokyo (B) to South China (C)
  const asiaFootPath2 = useMemo(() => {
    if (!showMigration) return null;

    const startB = { lat: 35.6762, lng: 139.6503 };  // Tokyo (B)
    const endC = { lat: 23.1291, lng: 113.2644 };    // Guangzhou, South China (C)

    const arcPoints = generateElevatedArc(
      startB.lat, startB.lng,
      endC.lat, endC.lng,
      140,
      1.0,
      0.003
    );

    return {
      from: 'Tokyo',
      to: 'South China',
      fromCoords: startB,
      toCoords: endC,
      points: arcPoints,
      color: '#f39c12'
    };
  }, [showMigration]);

  if (!showMigration || !migrationPath) return null;

  return (
    <group ref={migrationGroupRef}>
      {/* Migration start marker (Europe) */}
      <group position={latLngToVector3(migrationPath.fromCoords.lat, migrationPath.fromCoords.lng, 1.02)}>
        <mesh>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshBasicMaterial color="#2ecc71" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshBasicMaterial color="#27ae60" transparent opacity={0.3} />
        </mesh>
      </group>

      {/* Migration end marker (Africa) */}
      <group position={latLngToVector3(migrationPath.toCoords.lat, migrationPath.toCoords.lng, 1.02)}>
        <mesh>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshBasicMaterial color="#2ecc71" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshBasicMaterial color="#27ae60" transparent opacity={0.3} />
        </mesh>
      </group>

      {/* Additional markers for other endpoints */}
      {/* Birds C: Cape Town */}
      {migrationPath2 && (
        <Marker lat={migrationPath2.toCoords.lat} lng={migrationPath2.toCoords.lng} color="#2ecc71" outer="#27ae60" />
      )}

      {/* Whale A, B, C */}
      {whalePath && (
        <>
          <Marker lat={whalePath.fromCoords.lat} lng={whalePath.fromCoords.lng} color="#1ca3ec" outer="#6cc6fb" />
          <Marker lat={whalePath.toCoords.lat} lng={whalePath.toCoords.lng} color="#1ca3ec" outer="#6cc6fb" />
        </>
      )}
      {whalePath2 && (
        <Marker lat={whalePath2.toCoords.lat} lng={whalePath2.toCoords.lng} color="#1ca3ec" outer="#6cc6fb" />
      )}

      {/* Foot A, B, C */}
      {asiaFootPath && (
        <>
          <Marker lat={asiaFootPath.fromCoords.lat} lng={asiaFootPath.fromCoords.lng} color="#f39c12" outer="#f5b041" />
          <Marker lat={asiaFootPath.toCoords.lat} lng={asiaFootPath.toCoords.lng} color="#f39c12" outer="#f5b041" />
        </>
      )}
      {asiaFootPath2 && (
        <Marker lat={asiaFootPath2.toCoords.lat} lng={asiaFootPath2.toCoords.lng} color="#f39c12" outer="#f5b041" />
      )}

      {/* Migration path line */}
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            array={new Float32Array(migrationPath.points.flatMap(p => [p.x, p.y, p.z]))}
            count={migrationPath.points.length}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color={migrationPath.color} transparent opacity={0.4} />
      </line>
      
      {/* Multiple migrating birds - organized like humans */}
      <MigratingBird points={migrationPath.points} speed={BIRD_CONFIG.path1.speed} scale={BIRD_CONFIG.path1.baseScale} />
      <MigratingBird points={migrationPath.points} delay={3} speed={BIRD_CONFIG.path1.speed} scale={BIRD_CONFIG.path1.baseScale * 0.9} lateralOffset={0.015} />
      <MigratingBird points={migrationPath.points} delay={6} speed={BIRD_CONFIG.path1.speed} scale={BIRD_CONFIG.path1.baseScale * 1.1} lateralOffset={-0.015} />
      <MigratingBird points={migrationPath.points} delay={9} speed={BIRD_CONFIG.path1.speed} scale={BIRD_CONFIG.path1.baseScale * 0.95} lateralOffset={0.025} />

      {/* Birds segment 2: Africa -> Cape Town */}
      {migrationPath2 && (
        <group>
          <line>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                array={new Float32Array(migrationPath2.points.flatMap(p => [p.x, p.y, p.z]))}
                count={migrationPath2.points.length}
                itemSize={3}
              />
            </bufferGeometry>
            <lineBasicMaterial color={migrationPath2.color} transparent opacity={0.35} />
          </line>
          <MigratingBird points={migrationPath2.points} speed={BIRD_CONFIG.path2.speed} scale={BIRD_CONFIG.path2.baseScale} />
          <MigratingBird points={migrationPath2.points} delay={4} speed={BIRD_CONFIG.path2.speed} scale={BIRD_CONFIG.path2.baseScale * 0.9} lateralOffset={0.02} />
          <MigratingBird points={migrationPath2.points} delay={8} speed={BIRD_CONFIG.path2.speed} scale={BIRD_CONFIG.path2.baseScale * 1.05} lateralOffset={-0.015} />
        </group>
      )}

      {/* Whale migration path (near-surface, low arc) */}
      {whalePath && (
        <group>
          {/* Optional: render a subtle path line for the whale */}
          <line>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                array={new Float32Array(whalePath.points.flatMap(p => [p.x, p.y, p.z]))}
                count={whalePath.points.length}
                itemSize={3}
              />
            </bufferGeometry>
            <lineBasicMaterial color={whalePath.color} transparent opacity={0.2} />
          </line>
          {/* Pulsing trail traveling along the whale path */}
          <PulsingTrail 
            points={whalePath.points} 
            color={whalePath.color} 
            speed={0.06} 
            width={0.08}
            opacity={0.6}
          />
          {/* Pod of seven whales with wider spacing and staggered timing */}
          <MigratingWhale points={whalePath.points} speed={1.2} scale={0.0001} />
          <MigratingWhale points={whalePath.points} delay={4} speed={1.2} scale={0.00011} lateralOffset={0.03} />
          <MigratingWhale points={whalePath.points} delay={8} speed={1.2} scale={0.00012} lateralOffset={-0.04} />
          <MigratingWhale points={whalePath.points} delay={12} speed={1.2} scale={0.00009} lateralOffset={0.05} />
          <MigratingWhale points={whalePath.points} delay={16} speed={1.2} scale={0.00013} lateralOffset={-0.06} />
          <MigratingWhale points={whalePath.points} delay={20} speed={1.2} scale={0.00008} lateralOffset={0.07} />
          <MigratingWhale points={whalePath.points} delay={24} speed={1.2} scale={0.0001} lateralOffset={-0.08} />
        </group>
      )}

      {/* Whale segment 2 */}
      {whalePath2 && (
        <group>
          <line>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                array={new Float32Array(whalePath2.points.flatMap(p => [p.x, p.y, p.z]))}
                count={whalePath2.points.length}
                itemSize={3}
              />
            </bufferGeometry>
            <lineBasicMaterial color={whalePath2.color} transparent opacity={0.15} />
          </line>
          <PulsingTrail 
            points={whalePath2.points} 
            color={whalePath2.color} 
            speed={0.06} 
            width={0.08}
            opacity={0.6}
          />
          <MigratingWhale points={whalePath2.points} speed={1.2} scale={0.0001} />
          <MigratingWhale points={whalePath2.points} delay={4} speed={1.2} scale={0.00011} lateralOffset={0.03} />
          <MigratingWhale points={whalePath2.points} delay={8} speed={1.2} scale={0.00012} lateralOffset={-0.04} />
          <MigratingWhale points={whalePath2.points} delay={12} speed={1.2} scale={0.00009} lateralOffset={0.05} />
          <MigratingWhale points={whalePath2.points} delay={16} speed={1.2} scale={0.00013} lateralOffset={-0.06} />
          <MigratingWhale points={whalePath2.points} delay={20} speed={1.2} scale={0.00008} lateralOffset={0.07} />
          <MigratingWhale points={whalePath2.points} delay={24} speed={1.2} scale={0.0001} lateralOffset={-0.08} />
        </group>
      )}

      {/* Foot path across Asia (single foot) */}
      {asiaFootPath && (
        <group>
          {/* Thicker trail using TubeGeometry for better visibility */}
          <mesh>
            <tubeGeometry args={[
              new THREE.CatmullRomCurve3(asiaFootPath.points),
              Math.max(asiaFootPath.points.length * 3, 100),
              0.008, // radius (thickness)
              8,
              false
            ]} />
            <meshBasicMaterial color={asiaFootPath.color} transparent opacity={0.5} />
          </mesh>
          {/* Multiple migrating males with more instances and varied offsets - MAIN EURASIA ARC */}
          <MigratingMale points={asiaFootPath.points} speed={1.2} scale={0.025} isMainPath={true} />
          <MigratingMale points={asiaFootPath.points} delay={2} speed={1.2} scale={0.023} lateralOffset={0.015} isMainPath={true} />
          <MigratingMale points={asiaFootPath.points} delay={4} speed={1.2} scale={0.027} lateralOffset={-0.02} isMainPath={true} />
          <MigratingMale points={asiaFootPath.points} delay={6} speed={1.2} scale={0.024} lateralOffset={0.03} isMainPath={true} />
          <MigratingMale points={asiaFootPath.points} delay={8} speed={1.2} scale={0.026} lateralOffset={-0.035} isMainPath={true} />
          <MigratingMale points={asiaFootPath.points} delay={10} speed={1.2} scale={0.022} lateralOffset={0.045} isMainPath={true} />
          <MigratingMale points={asiaFootPath.points} delay={12} speed={1.2} scale={0.028} lateralOffset={-0.05} isMainPath={true} />
          <MigratingMale points={asiaFootPath.points} delay={14} speed={1.2} scale={0.024} lateralOffset={0.06} isMainPath={true} />
        </group>
      )}

      {/* Foot segment 2: Tokyo -> Seoul */}
      {asiaFootPath2 && (
        <group>
          <mesh>
            <tubeGeometry args={[
              new THREE.CatmullRomCurve3(asiaFootPath2.points),
              Math.max(asiaFootPath2.points.length * 3, 100),
              0.008,
              8,
              false
            ]} />
            <meshBasicMaterial color={asiaFootPath2.color} transparent opacity={0.5} />
          </mesh>
          <MigratingMale points={asiaFootPath2.points} speed={1.2} scale={0.025} isMainPath={false} />
          <MigratingMale points={asiaFootPath2.points} delay={2} speed={1.2} scale={0.023} lateralOffset={0.015} isMainPath={false} />
          <MigratingMale points={asiaFootPath2.points} delay={4} speed={1.2} scale={0.027} lateralOffset={-0.02} isMainPath={false} />
          <MigratingMale points={asiaFootPath2.points} delay={6} speed={1.2} scale={0.024} lateralOffset={0.03} isMainPath={false} />
          <MigratingMale points={asiaFootPath2.points} delay={8} speed={1.2} scale={0.026} lateralOffset={-0.035} isMainPath={false} />
          <MigratingMale points={asiaFootPath2.points} delay={10} speed={1.2} scale={0.022} lateralOffset={0.045} isMainPath={false} />
        </group>
      )}
    </group>
  );
};

// Reusable spherical marker (inner solid + outer translucent halo)
const Marker = ({ lat, lng, color = '#ffffff', outer = '#ffffff', radius = 1.02 }) => {
  const pos = latLngToVector3(lat, lng, radius);
  return (
    <group position={pos}>
      <mesh>
        <sphereGeometry args={[0.02, 8, 8]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshBasicMaterial color={outer} transparent opacity={0.3} />
      </mesh>
    </group>
  );
};


// Single migrating bird component
const MigratingBird = ({ points, delay = 0, speed = 1, scale = 1, lateralOffset = 0 }) => {
  const birdRef = useRef();
  const { animationSpeed, registerModelRef } = useHandTrackingStore((s) => ({
    animationSpeed: s.animationSpeed,
    registerModelRef: s.registerModelRef
  }));
  

  // Register this bird model ref on mount
  useEffect(() => {
    if (birdRef.current) {
      registerModelRef('birds', birdRef.current);
    }
  }, [registerModelRef]);

  useFrame((state) => {
    if (animationSpeed === 0) return; // Only stop during video
    if (birdRef.current && points.length > 1) {
      const cycleDuration = 30; // 30-second migration cycle
      const time = (state.clock.elapsedTime * speed * animationSpeed + delay) % cycleDuration; // Apply speed multiplier
      const progress = (time / cycleDuration) * (points.length - 1);
      const index = Math.floor(progress);
      const t = progress - index;

      if (index < points.length - 1) {
        const currentPoint = points[index];
        const nextPoint = points[index + 1];
        
        // Interpolate position between current and next point
        const position = new THREE.Vector3().lerpVectors(currentPoint, nextPoint, t);
        
        // Dynamic orientation: face along path tangent with surface-normal up
        const forward = new THREE.Vector3().subVectors(nextPoint, currentPoint).normalize();
        const up = position.clone().normalize();
        const right = new THREE.Vector3().crossVectors(up, forward).normalize();
        const correctedUp = new THREE.Vector3().crossVectors(forward, right).normalize();

        const basis = new THREE.Matrix4().makeBasis(right, correctedUp, forward);
        const baseQuat = new THREE.Quaternion().setFromRotationMatrix(basis);
        // Fix bird orientation - no additional rotation needed for Quetzal model
        birdRef.current.quaternion.copy(baseQuat);

        // Apply lateral offset to create formation flying
        const lateral = right.clone().multiplyScalar(lateralOffset);
        const offsetPosition = position.clone().add(lateral);
        birdRef.current.position.copy(offsetPosition);
      }
    }
  });

  return (
    <group ref={birdRef} scale={[scale, scale, scale]}>
      <OneBird />
    </group>
  );
};

// Function to add custom markers (can be called from outside)
export const addMarker = (lat, lng, color = '#ff0000', radius = 1.02) => {
  const position = latLngToVector3(lat, lng, radius);
  return position;
};

// Function to create arc between two coordinates
export const createArc = (lat1, lng1, lat2, lng2, segments = 50, radius = 1.0, height = 0.15) => {
  return generateElevatedArc(lat1, lng1, lat2, lng2, segments, radius, height);
};

export default GlobeMarkers;

// Single migrating whale component
const MigratingWhale = ({ points, delay = 0, speed = 1, scale = 1, lateralOffset = 0 }) => {
  const whaleRef = useRef();
  const { animationSpeed, registerModelRef } = useHandTrackingStore((s) => ({
    animationSpeed: s.animationSpeed,
    registerModelRef: s.registerModelRef
  }));

  // Orientation fine-tune if needed
  const rotationX = 0;
  const rotationY = 0;
  const rotationZ = 0;

  // Register this whale model ref on mount
  useEffect(() => {
    if (whaleRef.current) {
      registerModelRef('whales', whaleRef.current);
    }
  }, [registerModelRef]);

  useFrame((state) => {
    if (animationSpeed === 0) return; // Only stop during video
    if (whaleRef.current && points && points.length > 1) {
      const cycleDuration = 45; // slower, longer migration
      const time = (state.clock.elapsedTime * speed * animationSpeed + delay) % cycleDuration; // Apply speed multiplier
      const progress = (time / cycleDuration) * (points.length - 1);
      const index = Math.floor(progress);
      const t = progress - index;

      if (index < points.length - 1) {
        const currentPoint = points[index];
        const nextPoint = points[index + 1];

        const position = new THREE.Vector3().lerpVectors(currentPoint, nextPoint, t);

        // Align orientation along path with surface-normal up
        const forward = new THREE.Vector3().subVectors(nextPoint, currentPoint).normalize();
        const up = position.clone().normalize();
        const right = new THREE.Vector3().crossVectors(up, forward).normalize();
        const correctedUp = new THREE.Vector3().crossVectors(forward, right).normalize();

        const basis = new THREE.Matrix4().makeBasis(right, correctedUp, forward);
        const baseQuat = new THREE.Quaternion().setFromRotationMatrix(basis);
        // Invert facing compared to birds by NOT applying the 180° yaw flip
        const offsetQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotationX, rotationY, rotationZ, 'XYZ'));
        whaleRef.current.quaternion.copy(baseQuat).multiply(offsetQuat);

        // Apply lateral offset to create side-by-side formation near surface
        // Offset direction: to the right of travel, scaled slightly by altitude for near-surface consistency
        const lateral = right.clone().multiplyScalar(lateralOffset);
        const offsetPosition = position.clone().add(lateral);
        whaleRef.current.position.copy(offsetPosition);
      }
    }
  });

  return (
    <group ref={whaleRef} scale={[scale, scale, scale]}>
      <Whale />
    </group>
  );
};

// Single migrating male component (path follower)
const MigratingMale = ({ points, delay = 0, speed = 1, scale = 1, lateralOffset = 0, isMainPath = false }) => {
  const maleRef = useRef();
  const { animationSpeed, registerModelRef } = useHandTrackingStore((s) => ({
    animationSpeed: s.animationSpeed,
    registerModelRef: s.registerModelRef
  }));

  // Optional fine-tune orientation if needed later
  const rotationX = 0;
  const rotationY = 0;
  const rotationZ = 0;

  // Register this male model ref on mount (only if on main Eurasia path)
  useEffect(() => {
    if (maleRef.current && isMainPath) {
      registerModelRef('humans', maleRef.current);
      console.log('🚶 Registered human model from main Eurasia arc (Istanbul→Tokyo)');
    }
  }, [registerModelRef, isMainPath]);

  useFrame((state) => {
    if (animationSpeed === 0) return; // Only stop during video
    if (maleRef.current && points && points.length > 1) {
      const cycleDuration = 40; // seconds per trip
      const time = (state.clock.elapsedTime * speed * animationSpeed + delay) % cycleDuration; // Apply speed multiplier
      const progress = (time / cycleDuration) * (points.length - 1);
      const index = Math.floor(progress);
      const t = progress - index;

      if (index < points.length - 1) {
        const currentPoint = points[index];
        const nextPoint = points[index + 1];

        const position = new THREE.Vector3().lerpVectors(currentPoint, nextPoint, t);

        // Align orientation along path with surface-normal up
        const forward = new THREE.Vector3().subVectors(nextPoint, currentPoint).normalize();
        const up = position.clone().normalize();
        const right = new THREE.Vector3().crossVectors(up, forward).normalize();
        const correctedUp = new THREE.Vector3().crossVectors(forward, right).normalize();

        const basis = new THREE.Matrix4().makeBasis(right, correctedUp, forward);
        const baseQuat = new THREE.Quaternion().setFromRotationMatrix(basis);
        const offsetQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotationX, rotationY, rotationZ, 'XYZ'));

        maleRef.current.quaternion.copy(baseQuat).multiply(offsetQuat);

        // Apply lateral offset to separate instances side-by-side relative to the path
        const lateral = right.clone().multiplyScalar(lateralOffset);
        const offsetPosition = position.clone().add(lateral);
        maleRef.current.position.copy(offsetPosition);
      }
    }
  });

  return (
    <group ref={maleRef} scale={[scale, scale, scale]}>
      <Male />
    </group>
  );
};

// Pulsing trail along arc using a simple shader
const PulsingTrail = ({ points, color = '#1ca3ec', speed = 0.1, width = 0.1, opacity = 0.7 }) => {
  const materialRef = useRef();
  const positions = React.useMemo(() => new Float32Array(points.flatMap(p => [p.x, p.y, p.z])), [points]);
  const count = points.length;
  const animationSpeed = useHandTrackingStore((s) => s.animationSpeed);

  // Custom shader: fade a moving window along the line
  const uniforms = React.useMemo(() => ({
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(color) },
    uOpacity: { value: opacity },
    uCount: { value: count },
    uWidth: { value: width }
  }), [color, opacity, count, width]);

  useFrame((state, delta) => {
    if (animationSpeed === 0) return; // Only stop during video
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value += delta * speed * animationSpeed; // Apply speed multiplier
    }
  });

  const vertexShader = `
    uniform float uCount;
    attribute float aIndex;
    varying float vIndex;
    void main() {
      vIndex = aIndex;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    precision mediump float;
    uniform float uTime;
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uCount;
    uniform float uWidth;
    varying float vIndex;
    void main() {
      float head = mod(uTime * uCount, uCount);
      float dist = abs(vIndex - head);
      // wrap-around distance
      dist = min(dist, uCount - dist);
      float alpha = smoothstep(uWidth, 0.0, dist);
      gl_FragColor = vec4(uColor, alpha * uOpacity);
    }
  `;

  // Build an extra attribute to track index along the path
  const indexArray = React.useMemo(() => {
    const arr = new Float32Array(count);
    for (let i = 0; i < count; i++) arr[i] = i;
    return arr;
  }, [count]);

  return (
    <line>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={positions} count={count} itemSize={3} />
        <bufferAttribute attach="attributes-aIndex" array={indexArray} count={count} itemSize={1} />
      </bufferGeometry>
      <shaderMaterial ref={materialRef} 
        transparent depthWrite={false}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </line>
  );
};
