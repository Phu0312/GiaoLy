import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { LiturgicalSeasonId, SinaiStation } from '@/types/quiz';
import { ThreeCanvasContainer } from '@/features/three-scene/ThreeCanvasContainer';
import { LiturgicalEnvironment3D } from '@/features/three-scene/LiturgicalEnvironment3D';
import { LITURGICAL_3D_THEMES } from '@/features/three-scene/liturgical3DThemes';
import { createCanvasTexture } from '@/features/three-scene/webglUtils';
import { mapSinaiStationTo3D } from './mountSinaiEngine';

interface MountSinaiScene3DProps {
  stations: SinaiStation[];
  currentStationIndex: number;
  season: LiturgicalSeasonId;
  showLabels: boolean;
  journeyCompleted: boolean;
  reduceMotion?: boolean;
  onSelectStation: (index: number) => void;
  fallback: React.ReactNode;
}

const CELEBRATION_STAR_SPECS = Array.from({ length: 16 }, (_, i) => ({
  angle: (i / 16) * Math.PI * 2,
  speed: 1.4 + (i % 4) * 0.45,
  radius: 0.7 + (i % 3) * 0.35,
  color: ['#FACC15', '#38BDF8', '#F472B6', '#34D399'][i % 4],
}));

const BUTTERFLY_SPECS = [
  { center: [-3.4, 1.45, 2.2] as [number, number, number], color: '#F472B6', speed: 1.3 },
  { center: [2.8, 1.85, 2.0] as [number, number, number], color: '#60A5FA', speed: 1.6 },
  { center: [-1.2, 2.9, 1.6] as [number, number, number], color: '#FBBF24', speed: 1.15 },
];

const StorybookTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  leafColor?: string;
}> = ({ position, scale = 1, leafColor = '#22C55E' }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.22, 0]}>
      <cylinderGeometry args={[0.07, 0.11, 0.48, 8]} />
      <meshStandardMaterial color="#92400E" roughness={0.85} />
    </mesh>
    {/* Cute Fluffy Clay Canopy Spheres */}
    <mesh position={[0, 0.58, 0]}>
      <sphereGeometry args={[0.3, 14, 12]} />
      <meshStandardMaterial color={leafColor} roughness={0.7} />
    </mesh>
    <mesh position={[-0.18, 0.48, 0.08]}>
      <sphereGeometry args={[0.2, 12, 10]} />
      <meshStandardMaterial color={leafColor} roughness={0.7} />
    </mesh>
    <mesh position={[0.18, 0.48, -0.06]}>
      <sphereGeometry args={[0.21, 12, 10]} />
      <meshStandardMaterial color={leafColor} roughness={0.7} />
    </mesh>
  </group>
);

const RainbowLandmark3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => {
  const bands = ['#F43F5E', '#F59E0B', '#FACC15', '#34D399', '#38BDF8'];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {bands.map((col, idx) => (
        <mesh key={col}>
          <torusGeometry args={[0.92 - idx * 0.08, 0.042, 10, 28, Math.PI]} />
          <meshStandardMaterial color={col} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
};

const BridgeLandmark3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = -0.35 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {[-0.36, -0.18, 0, 0.18, 0.36].map((xOffset, idx) => (
      <mesh key={idx} position={[xOffset, 0.02, 0]}>
        <boxGeometry args={[0.13, 0.06, 0.62]} />
        <meshStandardMaterial color="#B45309" roughness={0.8} />
      </mesh>
    ))}
    {/* Side posts & rope rail */}
    <mesh position={[-0.36, 0.2, 0.31]}>
      <cylinderGeometry args={[0.03, 0.035, 0.35, 8]} />
      <meshStandardMaterial color="#78350F" />
    </mesh>
    <mesh position={[0.36, 0.2, 0.31]}>
      <cylinderGeometry args={[0.03, 0.035, 0.35, 8]} />
      <meshStandardMaterial color="#78350F" />
    </mesh>
    <mesh position={[0, 0.32, 0.31]}>
      <boxGeometry args={[0.78, 0.04, 0.04]} />
      <meshStandardMaterial color="#F59E0B" />
    </mesh>
  </group>
);

const ChapelLandmark3D: React.FC<{
  position: [number, number, number];
}> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.22, 0]}>
      <boxGeometry args={[0.56, 0.44, 0.48]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.58, 0]} rotation={[0, Math.PI / 4, 0]}>
      <coneGeometry args={[0.45, 0.36, 4]} />
      <meshStandardMaterial color="#F97316" roughness={0.6} />
    </mesh>
    {/* Cross atop chapel */}
    <mesh position={[0, 0.86, 0]}>
      <boxGeometry args={[0.05, 0.22, 0.05]} />
      <meshStandardMaterial color="#FACC15" />
    </mesh>
    <mesh position={[0, 0.9, 0]}>
      <boxGeometry args={[0.14, 0.05, 0.05]} />
      <meshStandardMaterial color="#FACC15" />
    </mesh>
  </group>
);

const FlutteringButterfly3D: React.FC<{
  center: [number, number, number];
  color: string;
  speed: number;
  reduceMotion: boolean;
}> = ({ center, color, speed, reduceMotion }) => {
  const groupRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Mesh>(null);
  const rightWingRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    if (reduceMotion) return;
    const t = clock.elapsedTime * speed;
    groupRef.current.position.set(
      center[0] + Math.sin(t) * 0.55,
      center[1] + Math.sin(t * 2.1) * 0.14,
      center[2] + Math.cos(t) * 0.45
    );
    groupRef.current.rotation.y = Math.atan2(Math.cos(t), -Math.sin(t));
    const flap = Math.sin(clock.elapsedTime * 11) * 0.55;
    if (leftWingRef.current && rightWingRef.current) {
      leftWingRef.current.rotation.z = flap;
      rightWingRef.current.rotation.z = -flap;
    }
  });

  return (
    <group ref={groupRef} position={center}>
      <mesh ref={leftWingRef} position={[-0.06, 0, 0]}>
        <boxGeometry args={[0.1, 0.015, 0.08]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh ref={rightWingRef} position={[0.06, 0, 0]}>
        <boxGeometry args={[0.1, 0.015, 0.08]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
};

interface StationPedestal3DProps {
  station: SinaiStation;
  position: [number, number, number];
  isCurrent: boolean;
  onHoverChange: (hovered: boolean) => void;
  onClick: () => void;
}

const StationPedestal3D: React.FC<StationPedestal3DProps> = ({
  station,
  position,
  isCurrent,
  onHoverChange,
  onClick,
}) => {
  const isCompleted = station.status === 'completed';

  const padColor = isCompleted
    ? '#10B981'
    : isCurrent
      ? '#F59E0B'
      : station.isSpecialMilestone
        ? '#EC4899'
        : '#E2E8F0';

  const numberTexture = useMemo(() => {
    return createCanvasTexture(
      (ctx, w, h) => {
        ctx.fillStyle = padColor;
        ctx.fillRect(0, 0, w, h);

        // White inner badge ring
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w * 0.42, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle =
          isCompleted || isCurrent || station.isSpecialMilestone
            ? '#FFFFFF'
            : '#0F172A';
        ctx.font = '900 72px "Be Vietnam Pro", Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(station.stationNumber), w / 2, h / 2 + 2);
      },
      128,
      128
    );
  }, [padColor, isCompleted, isCurrent, station.isSpecialMilestone, station.stationNumber]);

  useEffect(() => {
    return () => {
      numberTexture.dispose();
    };
  }, [numberTexture]);

  const radius = station.isSpecialMilestone ? 0.36 : 0.29;

  return (
    <group
      position={[position[0], position[1] + 0.06, position[2]]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHoverChange(true);
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        onHoverChange(false);
      }}
      onClick={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'auto';
        onClick();
      }}
    >
      {/* Active golden halo ring */}
      {isCurrent && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
          <torusGeometry args={[radius + 0.1, 0.045, 10, 28]} />
          <meshStandardMaterial
            color="#FDE047"
            emissive="#FBBF24"
            emissiveIntensity={0.65}
          />
        </mesh>
      )}

      {/* Cylinder Pedestal */}
      <mesh>
        <cylinderGeometry args={[radius, radius * 1.12, 0.13, 24]} />
        <meshStandardMaterial color={padColor} roughness={0.45} />
      </mesh>

      {/* Baked Crisp Station Number Disc on Top (Zero overlapping <Html>) */}
      <mesh position={[0, 0.068, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius * 0.94, 24]} />
        <meshStandardMaterial map={numberTexture} roughness={0.4} />
      </mesh>

      {/* Floating Miniature Golden Star for completed stations */}
      {isCompleted && !isCurrent && (
        <mesh position={[radius * 0.72, 0.26, -0.1]}>
          <octahedronGeometry args={[0.1, 0]} />
          <meshStandardMaterial
            color="#FACC15"
            emissive="#F59E0B"
            emissiveIntensity={0.35}
          />
        </mesh>
      )}
    </group>
  );
};

/**
 * Animated Chibi Pilgrim Child + Curve Travel + Footstep Sparkles + Arrival Fountain
 */
const AnimatedPilgrimExperience: React.FC<{
  stationCoords: [number, number, number][];
  currentStationIndex: number;
  currentStationIsSpecial: boolean;
  journeyCompleted: boolean;
  reduceMotion: boolean;
}> = ({
  stationCoords,
  currentStationIndex,
  currentStationIsSpecial,
  journeyCompleted,
  reduceMotion,
}) => {
  const pilgrimRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const staffRef = useRef<THREE.Group>(null);
  const burstGroupRef = useRef<THREE.Group>(null);
  const rippleRef = useRef<THREE.Mesh>(null);

  const prevStationIndexRef = useRef<number>(currentStationIndex);
  const isTravelingRef = useRef<boolean>(false);
  const travelProgressRef = useRef<number>(1);
  const activeCurveRef = useRef<THREE.Curve<THREE.Vector3> | null>(null);
  const celebrateTimerRef = useRef<number>(0);
  const celebrateOriginRef = useRef<THREE.Vector3>(
    new THREE.Vector3(...(stationCoords[currentStationIndex] || [0, 0.35, 2.7]))
  );

  // Trigger travel choreography whenever currentStationIndex changes
  useEffect(() => {
    const prevIdx = prevStationIndexRef.current;
    prevStationIndexRef.current = currentStationIndex;

    const toCoord = stationCoords[currentStationIndex] || stationCoords[0];
    if (!toCoord) return;

    if (reduceMotion || prevIdx === currentStationIndex) {
      isTravelingRef.current = false;
      travelProgressRef.current = 1;
      celebrateOriginRef.current.set(...toCoord);
      if (pilgrimRef.current) {
        pilgrimRef.current.position.set(toCoord[0], toCoord[1] + 0.16, toCoord[2]);
      }
      return;
    }

    const step = currentStationIndex > prevIdx ? 1 : -1;
    const subPts: THREE.Vector3[] = [];
    for (let i = prevIdx; ; i += step) {
      const c = stationCoords[i];
      if (c) subPts.push(new THREE.Vector3(c[0], c[1] + 0.16, c[2]));
      if (i === currentStationIndex) break;
    }

    if (subPts.length === 2) {
      const mid = new THREE.Vector3()
        .addVectors(subPts[0], subPts[1])
        .multiplyScalar(0.5);
      mid.y += 0.14;
      mid.z += 0.1;
      activeCurveRef.current = new THREE.CatmullRomCurve3([
        subPts[0],
        mid,
        subPts[1],
      ]);
    } else if (subPts.length > 2) {
      activeCurveRef.current = new THREE.CatmullRomCurve3(subPts);
    } else {
      activeCurveRef.current = null;
    }

    isTravelingRef.current = true;
    travelProgressRef.current = 0;
    celebrateOriginRef.current.set(...toCoord);
  }, [currentStationIndex, stationCoords, reduceMotion]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(0.05, delta);
    const tClock = clock.elapsedTime;
    const dest = stationCoords[currentStationIndex] || [0, 0.35, 2.7];

    if (pilgrimRef.current) {
      if (isTravelingRef.current && activeCurveRef.current) {
        travelProgressRef.current = Math.min(
          1,
          travelProgressRef.current + dt / 1.1
        );
        const u = travelProgressRef.current;
        // Smooth easeInOut cubic
        const easedU =
          u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

        const pt = activeCurveRef.current.getPointAt(easedU);
        const tangent = activeCurveRef.current.getTangentAt(easedU);
        const strideHop = Math.abs(Math.sin(u * Math.PI * 5)) * 0.24;

        pilgrimRef.current.position.set(pt.x, pt.y + strideHop, pt.z);

        // Smoothly face travel direction toward camera hemisphere
        const targetYaw = Math.atan2(tangent.x, Math.max(0.25, tangent.z));
        pilgrimRef.current.rotation.y = THREE.MathUtils.lerp(
          pilgrimRef.current.rotation.y,
          targetYaw,
          dt * 10
        );

        // Energetic leg & staff swing while walking
        const swing = Math.sin(u * Math.PI * 10) * 0.55;
        if (leftLegRef.current && rightLegRef.current) {
          leftLegRef.current.rotation.x = swing;
          rightLegRef.current.rotation.x = -swing;
        }
        if (staffRef.current) {
          staffRef.current.rotation.x = -swing * 0.45;
        }

        if (travelProgressRef.current >= 1) {
          isTravelingRef.current = false;
          celebrateTimerRef.current = 1.15;
        }
      } else {
        // Stationary / Arrival Celebration
        let hopY = 0;
        if (celebrateTimerRef.current > 0 && !reduceMotion) {
          celebrateTimerRef.current = Math.max(
            0,
            celebrateTimerRef.current - dt
          );
          const p = 1 - celebrateTimerRef.current / 1.15;
          hopY = Math.sin(p * Math.PI * 2) * 0.22;
          if (currentStationIsSpecial || journeyCompleted) {
            pilgrimRef.current.rotation.y = p * Math.PI * 2;
          }
        } else {
          const idleSway = reduceMotion ? 0 : Math.sin(tClock * 2.2) * 0.04;
          hopY = reduceMotion ? 0 : Math.abs(Math.sin(tClock * 2.6)) * 0.03;
          pilgrimRef.current.rotation.y = THREE.MathUtils.lerp(
            pilgrimRef.current.rotation.y,
            idleSway,
            dt * 5
          );
        }

        pilgrimRef.current.position.set(dest[0], dest[1] + 0.16 + hopY, dest[2]);

        if (leftLegRef.current && rightLegRef.current) {
          leftLegRef.current.rotation.x = THREE.MathUtils.lerp(
            leftLegRef.current.rotation.x,
            0,
            dt * 8
          );
          rightLegRef.current.rotation.x = THREE.MathUtils.lerp(
            rightLegRef.current.rotation.x,
            0,
            dt * 8
          );
        }
        if (staffRef.current) {
          staffRef.current.rotation.x = THREE.MathUtils.lerp(
            staffRef.current.rotation.x,
            0,
            dt * 8
          );
        }
      }
    }

    // Arrival Star Fountain & Golden Ripple Ring
    const burstActive = celebrateTimerRef.current > 0 && !reduceMotion;
    if (burstGroupRef.current) {
      burstGroupRef.current.visible = burstActive;
      if (burstActive) {
        const elapsedRatio = 1 - celebrateTimerRef.current / 1.15;
        burstGroupRef.current.position.copy(celebrateOriginRef.current);
        burstGroupRef.current.children.forEach((child, idx) => {
          const spec = CELEBRATION_STAR_SPECS[idx];
          if (!spec) return;
          const r = spec.radius * elapsedRatio * 1.4;
          const y =
            Math.sin(elapsedRatio * Math.PI) * spec.speed * 0.95 + 0.2;
          child.position.set(
            Math.cos(spec.angle) * r,
            y,
            Math.sin(spec.angle) * r
          );
          child.rotation.y = tClock * 4;
          child.scale.setScalar(Math.max(0.01, 1 - elapsedRatio * 0.65));
        });
      }
    }

    if (rippleRef.current) {
      rippleRef.current.visible = burstActive;
      if (burstActive) {
        const elapsedRatio = 1 - celebrateTimerRef.current / 1.15;
        rippleRef.current.position.set(
          celebrateOriginRef.current.x,
          celebrateOriginRef.current.y + 0.14,
          celebrateOriginRef.current.z
        );
        const s = 0.6 + elapsedRatio * 2.2;
        rippleRef.current.scale.set(s, s, 1);
      }
    }
  });

  const initialPos = stationCoords[currentStationIndex] || [0, 0.35, 2.7];

  return (
    <>
      {/* Animated Chibi Pilgrim Character */}
      <group
        ref={pilgrimRef}
        position={[initialPos[0], initialPos[1] + 0.16, initialPos[2]]}
      >
        {/* Floating Halo */}
        <mesh position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.2, 0.028, 10, 24]} />
          <meshStandardMaterial
            color="#FACC15"
            emissive="#F59E0B"
            emissiveIntensity={0.55}
            roughness={0.2}
          />
        </mesh>

        {/* Big Expressive Chibi Head */}
        <mesh position={[0, 0.8, 0]}>
          <sphereGeometry args={[0.24, 20, 16]} />
          <meshStandardMaterial color="#FFE4D6" roughness={0.6} />
        </mesh>

        {/* Hair Dome */}
        <mesh position={[0, 0.86, -0.02]}>
          <sphereGeometry
            args={[0.255, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56]}
          />
          <meshStandardMaterial color="#78350F" roughness={0.75} />
        </mesh>

        {/* Eyes + Highlights */}
        <mesh position={[-0.085, 0.81, 0.21]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshBasicMaterial color="#0F172A" />
        </mesh>
        <mesh position={[0.085, 0.81, 0.21]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshBasicMaterial color="#0F172A" />
        </mesh>
        <mesh position={[-0.075, 0.822, 0.236]}>
          <sphereGeometry args={[0.011, 6, 6]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[0.095, 0.822, 0.236]}>
          <sphereGeometry args={[0.011, 6, 6]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>

        {/* Rosy Cheeks */}
        <mesh position={[-0.15, 0.74, 0.18]}>
          <sphereGeometry args={[0.038, 8, 8]} />
          <meshStandardMaterial color="#FDA4AF" roughness={0.8} />
        </mesh>
        <mesh position={[0.15, 0.74, 0.18]}>
          <sphereGeometry args={[0.038, 8, 8]} />
          <meshStandardMaterial color="#FDA4AF" roughness={0.8} />
        </mesh>

        {/* Warm Amber Scarf Collar */}
        <mesh position={[0, 0.57, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.15, 0.045, 8, 16]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.5} />
        </mesh>

        {/* Blue Pilgrim Tunic Body */}
        <mesh position={[0, 0.36, 0]}>
          <coneGeometry args={[0.25, 0.5, 16]} />
          <meshStandardMaterial color="#2563EB" roughness={0.5} />
        </mesh>

        {/* Swinging Legs */}
        <mesh ref={leftLegRef} position={[-0.09, 0.09, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.18, 8]} />
          <meshStandardMaterial color="#1E293B" roughness={0.7} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.09, 0.09, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.18, 8]} />
          <meshStandardMaterial color="#1E293B" roughness={0.7} />
        </mesh>

        {/* Shepherd Staff with Top Star */}
        <group ref={staffRef} position={[0.26, 0.42, 0.06]}>
          <mesh rotation={[0, 0, -0.08]}>
            <cylinderGeometry args={[0.022, 0.025, 0.95, 8]} />
            <meshStandardMaterial color="#92400E" roughness={0.75} />
          </mesh>
          <mesh position={[0.04, 0.5, 0]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial
              color="#FBBF24"
              emissive="#F59E0B"
              emissiveIntensity={0.45}
            />
          </mesh>
        </group>
      </group>

      {/* Arrival Star Burst Pool */}
      <group ref={burstGroupRef} visible={false}>
        {CELEBRATION_STAR_SPECS.map((spec, idx) => (
          <mesh key={idx}>
            <octahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial
              color={spec.color}
              emissive={spec.color}
              emissiveIntensity={0.65}
            />
          </mesh>
        ))}
      </group>

      {/* Arrival Expanding Golden Ripple */}
      <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.32, 0.44, 32]} />
        <meshBasicMaterial color="#FACC15" transparent opacity={0.75} />
      </mesh>
    </>
  );
};

const CameraGentleRig: React.FC<{
  targetY: number;
  reduceMotion: boolean;
}> = ({ targetY, reduceMotion }) => {
  const { camera, size } = useThree();
  const lookTargetRef = useRef(new THREE.Vector3(0, 2.2, 0));

  useFrame((_, delta) => {
    const aspect = size.width / Math.max(1, size.height);
    const desiredCamZ =
      aspect < 1.35 ? 10.6 * Math.max(1, 1.35 / Math.max(0.75, aspect)) : 10.6;
    const desiredCamY = 4.65 + targetY * 0.35;
    const desiredLookY = 1.9 + targetY * 0.38;

    if (reduceMotion) {
      camera.position.set(0, desiredCamY, desiredCamZ);
      lookTargetRef.current.set(0, desiredLookY, 0.3);
    } else {
      camera.position.y = THREE.MathUtils.lerp(
        camera.position.y,
        desiredCamY,
        Math.min(1, delta * 2.5)
      );
      camera.position.z = THREE.MathUtils.lerp(
        camera.position.z,
        desiredCamZ,
        Math.min(1, delta * 3.0)
      );
      lookTargetRef.current.y = THREE.MathUtils.lerp(
        lookTargetRef.current.y,
        desiredLookY,
        Math.min(1, delta * 2.5)
      );
    }
    camera.lookAt(lookTargetRef.current);
  });

  return null;
};

const SinaiWorld: React.FC<Omit<MountSinaiScene3DProps, 'fallback'>> = ({
  stations,
  currentStationIndex,
  season,
  showLabels,
  journeyCompleted,
  reduceMotion = false,
  onSelectStation,
}) => {
  const theme = LITURGICAL_3D_THEMES[season] || LITURGICAL_3D_THEMES.default;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const stationCoords = useMemo(() => {
    const count = Math.max(1, stations.length);
    return stations.map((_, idx) => mapSinaiStationTo3D(idx, count));
  }, [stations]);

  const pathGeometry = useMemo(() => {
    if (stationCoords.length < 2) return null;
    const pts = stationCoords.map(([x, y, z]) => new THREE.Vector3(x, y + 0.03, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35);
    return new THREE.TubeGeometry(curve, Math.max(28, stations.length * 6), 0.14, 10, false);
  }, [stationCoords, stations.length]);

  const conqueredPathGeometry = useMemo(() => {
    if (currentStationIndex < 1 || stationCoords.length < 2) return null;
    const pts = stationCoords
      .slice(0, currentStationIndex + 1)
      .map(([x, y, z]) => new THREE.Vector3(x, y + 0.045, z));
    if (pts.length < 2) return null;
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35);
    return new THREE.TubeGeometry(
      curve,
      Math.max(16, pts.length * 6),
      0.165,
      10,
      false
    );
  }, [stationCoords, currentStationIndex]);

  useEffect(() => {
    return () => {
      pathGeometry?.dispose();
    };
  }, [pathGeometry]);

  useEffect(() => {
    return () => {
      conqueredPathGeometry?.dispose();
    };
  }, [conqueredPathGeometry]);

  const activeCoord =
    stationCoords[currentStationIndex] || stationCoords[0] || [0, 0.35, 2.7];
  const currentStation = stations[currentStationIndex] || stations[0];

  // Locate milestone stations cleanly for landmark placements
  const rainbowIdx = Math.round((Math.max(1, stations.length) - 1) * 0.25);
  const bridgeIdx = Math.round((Math.max(1, stations.length) - 1) * 0.5);
  const chapelIdx = Math.round((Math.max(1, stations.length) - 1) * 0.75);

  const rainbowPos = stationCoords[rainbowIdx] || [0.6, 1.15, 2.35];
  const bridgePos = stationCoords[bridgeIdx] || [1.3, 2.15, 1.55];
  const chapelPos = stationCoords[chapelIdx] || [-0.8, 3.55, 0.55];

  const tooltipIdx = hoveredIdx !== null ? hoveredIdx : currentStationIndex;
  const tooltipStation = stations[tooltipIdx];
  const tooltipCoord = stationCoords[tooltipIdx];

  return (
    <>
      <LiturgicalEnvironment3D
        season={season}
        reduceMotion={reduceMotion}
        variant="outdoor"
      />
      <CameraGentleRig targetY={activeCoord[1]} reduceMotion={reduceMotion} />

      {/* Cheerful Glowing Sun */}
      <group position={[-4.5, 5.2, -3.5]}>
        <mesh>
          <sphereGeometry args={[0.68, 20, 16]} />
          <meshStandardMaterial
            color="#FDE047"
            emissive="#FBBF24"
            emissiveIntensity={0.65}
          />
        </mesh>
      </group>

      {/* Orbiting Pastel Butterflies */}
      {!theme.gentleMotion &&
        BUTTERFLY_SPECS.map((b, i) => (
          <FlutteringButterfly3D
            key={i}
            center={b.center}
            color={b.color}
            speed={b.speed}
            reduceMotion={reduceMotion}
          />
        ))}

      {/* Storybook Valley Floating Island Base */}
      <group position={[0, -0.32, 0]}>
        <mesh>
          <cylinderGeometry args={[6.6, 6.9, 0.52, 36]} />
          <meshStandardMaterial color={theme.groundColor} roughness={0.82} />
        </mesh>
        {/* Warm Earth Skirt Below Meadow */}
        <mesh position={[0, -0.45, 0]}>
          <cylinderGeometry args={[6.7, 5.4, 0.45, 28]} />
          <meshStandardMaterial color="#B45309" roughness={0.9} />
        </mesh>
        {/* Sparkling Meadow Pond */}
        <mesh position={[-3.9, 0.27, 2.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.05, 24]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.25} />
        </mesh>
      </group>

      {/* Main Sculpted Storybook Multi-Tier Mount Sinai */}
      <group position={[0, 0, -0.9]}>
        <mesh position={[0, 1.45, 0]}>
          <coneGeometry args={[4.5, 3.0, 10]} />
          <meshStandardMaterial
            color={theme.mountainBaseColor}
            roughness={0.85}
            flatShading
          />
        </mesh>
        <mesh position={[0, 2.85, 0.15]}>
          <coneGeometry args={[2.95, 2.55, 10]} />
          <meshStandardMaterial
            color={theme.mountainMidColor}
            roughness={0.78}
            flatShading
          />
        </mesh>
        <mesh position={[0, 4.18, 0.35]}>
          <coneGeometry args={[1.55, 1.7, 10]} />
          <meshStandardMaterial
            color={theme.mountainPeakColor}
            roughness={0.62}
            flatShading
          />
        </mesh>

        {/* Golden Ten Commandments Summit Shrine & Fluttering Pennant */}
        <group position={[0, 5.18, 0.45]}>
          <mesh position={[-0.15, 0, 0]} rotation={[0, 0, 0.05]}>
            <boxGeometry args={[0.26, 0.38, 0.09]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
          </mesh>
          <mesh position={[0.15, 0, 0]} rotation={[0, 0, -0.05]}>
            <boxGeometry args={[0.26, 0.38, 0.09]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <octahedronGeometry args={[0.2, 0]} />
            <meshStandardMaterial
              color="#FBBF24"
              emissive="#F59E0B"
              emissiveIntensity={0.65}
            />
          </mesh>
          {/* Celebration Flag Pole */}
          <mesh position={[0.42, 0.18, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.65, 8]} />
            <meshStandardMaterial color="#92400E" />
          </mesh>
          <mesh position={[0.58, 0.42, 0]}>
            <boxGeometry args={[0.3, 0.18, 0.03]} />
            <meshStandardMaterial color="#F43F5E" />
          </mesh>
        </group>
      </group>

      {/* Storybook Trees (Lush Green + Pastel Pink Blossoms near Garden) */}
      <StorybookTree position={[-4.5, -0.04, 1.4]} scale={1.15} leafColor="#F472B6" />
      <StorybookTree position={[-3.7, -0.04, 3.2]} scale={0.9} leafColor="#22C55E" />
      <StorybookTree position={[4.5, -0.04, 1.9]} scale={1.1} leafColor="#10B981" />
      <StorybookTree position={[3.6, -0.04, 3.0]} scale={0.85} leafColor="#34D399" />
      <StorybookTree position={[2.4, 0.5, 2.3]} scale={0.7} leafColor="#4ADE80" />

      {/* Smooth Clay Rocks */}
      <mesh position={[-2.4, 0.12, 1.5]} rotation={[0.2, 0.5, 0.1]}>
        <dodecahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[3.1, 0.12, 1.1]} rotation={[0.4, 0.1, 0.3]}>
        <dodecahedronGeometry args={[0.34, 0]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.85} flatShading />
      </mesh>

      {/* Distinct 3D Milestone Landmarks */}
      {stations.length > 5 && (
        <>
          <RainbowLandmark3D
            position={[rainbowPos[0], rainbowPos[1] + 0.05, rainbowPos[2] - 0.35]}
          />
          <BridgeLandmark3D
            position={[bridgePos[0], bridgePos[1], bridgePos[2]]}
          />
          <ChapelLandmark3D
            position={[chapelPos[0] - 0.65, chapelPos[1], chapelPos[2] - 0.25]}
          />
        </>
      )}

      {/* Winding Base Path & Illuminated Conquered Progress Path */}
      {pathGeometry && (
        <mesh geometry={pathGeometry}>
          <meshStandardMaterial color={theme.pathColor} roughness={0.7} />
        </mesh>
      )}
      {conqueredPathGeometry && (
        <mesh geometry={conqueredPathGeometry}>
          <meshStandardMaterial
            color="#10B981"
            emissive="#059669"
            emissiveIntensity={0.25}
            roughness={0.45}
          />
        </mesh>
      )}

      {/* Interactive 3D Station Pedestals with Baked Crisp Numbers */}
      {stations.map((st, idx) => (
        <StationPedestal3D
          key={st.id}
          station={st}
          position={stationCoords[idx] || [0, 0.35, 2]}
          isCurrent={idx === currentStationIndex}
          onHoverChange={(h) => setHoveredIdx(h ? idx : null)}
          onClick={() => onSelectStation(idx)}
        />
      ))}

      {/* Animated Chibi Pilgrim Character + Travel & Arrival Celebration */}
      <AnimatedPilgrimExperience
        stationCoords={stationCoords}
        currentStationIndex={currentStationIndex}
        currentStationIsSpecial={Boolean(currentStation?.isSpecialMilestone)}
        journeyCompleted={journeyCompleted}
        reduceMotion={reduceMotion}
      />

      {/* AT MOST ONE Single Non-Overlapping Floating Tooltip */}
      {showLabels && tooltipStation && tooltipCoord && (
        <Html
          position={[
            tooltipCoord[0],
            tooltipCoord[1] + (tooltipIdx === currentStationIndex ? 1.65 : 0.72),
            tooltipCoord[2],
          ]}
          center
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="pointer-events-none whitespace-nowrap rounded-full bg-slate-900/90 backdrop-blur px-3 py-1 text-xs font-bold text-white shadow-md border border-white/20">
            Trạm {tooltipStation.stationNumber}: {tooltipStation.title}
          </div>
        </Html>
      )}
    </>
  );
};

export const MountSinaiScene3D: React.FC<MountSinaiScene3DProps> = ({
  fallback,
  ...props
}) => {
  return (
    <ThreeCanvasContainer
      cameraPosition={[0, 4.9, 10.6]}
      fov={40}
      glAlpha={false}
      reduceMotion={props.reduceMotion}
      fallback={fallback}
      className="w-full h-full"
    >
      <SinaiWorld {...props} />
    </ThreeCanvasContainer>
  );
};

export default MountSinaiScene3D;
