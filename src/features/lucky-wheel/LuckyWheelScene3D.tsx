import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LiturgicalSeasonId, WheelSegment } from '@/types/quiz';
import { ThreeCanvasContainer } from '@/features/three-scene/ThreeCanvasContainer';
import { LiturgicalEnvironment3D } from '@/features/three-scene/LiturgicalEnvironment3D';
import { createCanvasTexture } from '@/features/three-scene/webglUtils';
import {
  computeWheelAngleAtElapsed,
  cssDegToThreeZRad,
} from './luckyWheelEngine';

export interface ActiveWheelSpin {
  spinId: number;
  fromDeg: number;
  toDeg: number;
  startedAt: number;
  durationMs: number;
}

interface LuckyWheelScene3DProps {
  segments: WheelSegment[];
  activeSpin: ActiveWheelSpin | null;
  restingRotationDeg: number;
  highlightWin?: boolean;
  removeAfterSpin: boolean;
  season: LiturgicalSeasonId;
  reduceMotion?: boolean;
  onPegTick?: () => void;
  fallback: React.ReactNode;
}

const WheelCameraRig: React.FC = () => {
  const { camera, size } = useThree();

  useFrame(() => {
    const aspect = size.width / Math.max(1, size.height);
    const targetZ = aspect < 1.0 ? 8.4 / Math.max(0.62, aspect) : 8.4;
    if (Math.abs(camera.position.z - targetZ) > 0.05) {
      camera.position.set(0, 0, targetZ);
      camera.lookAt(0, 0, 0);
    }
  });

  return null;
};

const WheelWorld: React.FC<Omit<LuckyWheelScene3DProps, 'fallback'>> = ({
  segments,
  activeSpin,
  restingRotationDeg,
  highlightWin = false,
  removeAfterSpin,
  season,
  reduceMotion = false,
  onPegTick,
}) => {
  const wheelGroupRef = useRef<THREE.Group>(null);
  const pointerRef = useRef<THREE.Group>(null);
  const winHaloRef = useRef<THREE.Mesh>(null);
  const centerStarRef = useRef<THREE.Mesh>(null);

  const lastSpinIdRef = useRef<number | null>(null);
  const prevSegDividerRef = useRef<number>(-1);
  const lastTickSoundAtRef = useRef<number>(0);

  const wheelFaceTexture = useMemo(() => {
    const count = Math.max(1, segments.length);
    const sliceDeg = 360 / count;

    return createCanvasTexture(
      (ctx, w, h) => {
        const cx = w / 2;
        const cy = h / 2;
        const radius = w * 0.48;

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);

        segments.forEach((seg, idx) => {
          const startDeg = idx * sliceDeg - 90;
          const endDeg = (idx + 1) * sliceDeg - 90;
          const midDeg = (startDeg + endDeg) / 2;

          const isDone = removeAfterSpin && seg.completed;

          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(
            cx,
            cy,
            radius,
            (startDeg * Math.PI) / 180,
            (endDeg * Math.PI) / 180
          );
          ctx.closePath();
          ctx.fillStyle = isDone ? '#E2E8F0' : seg.color;
          ctx.fill();

          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 8;
          ctx.stroke();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(((midDeg + 90) * Math.PI) / 180);
          ctx.fillStyle = isDone ? '#94A3B8' : '#0F172A';
          ctx.font = `800 ${count > 10 ? 28 : 34}px "Be Vietnam Pro", Nunito, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const text =
            seg.label.length > 14 ? `${seg.label.slice(0, 13)}…` : seg.label;
          ctx.fillText(text, 0, -radius * 0.63);
          ctx.restore();
        });
      },
      1024,
      1024
    );
  }, [segments, removeAfterSpin]);

  useEffect(() => {
    return () => {
      wheelFaceTexture.dispose();
    };
  }, [wheelFaceTexture]);

  useFrame(({ clock }) => {
    if (!wheelGroupRef.current) return;

    const isActivelySpinning = activeSpin !== null;
    if (isActivelySpinning && lastSpinIdRef.current !== activeSpin.spinId) {
      lastSpinIdRef.current = activeSpin.spinId;
      prevSegDividerRef.current = -1;
    }

    let currentDeg = restingRotationDeg;
    if (isActivelySpinning) {
      const elapsed = performance.now() - activeSpin.startedAt;
      const effectiveDuration = reduceMotion ? 40 : activeSpin.durationMs;
      currentDeg = computeWheelAngleAtElapsed(
        activeSpin.fromDeg,
        activeSpin.toDeg,
        elapsed,
        effectiveDuration
      );
    }

    wheelGroupRef.current.rotation.z = cssDegToThreeZRad(currentDeg);

    // Pointer clacker bounce & throttled peg audio as pegs pass 12 o'clock
    const sliceCount = Math.max(1, segments.length);
    const sliceDeg = 360 / sliceCount;

    if (pointerRef.current) {
      if (isActivelySpinning && !reduceMotion && sliceCount > 0) {
        const dividerIndex = Math.floor(currentDeg / sliceDeg);
        if (dividerIndex !== prevSegDividerRef.current) {
          prevSegDividerRef.current = dividerIndex;
          const now = performance.now();
          if (now - lastTickSoundAtRef.current >= 85) {
            lastTickSoundAtRef.current = now;
            onPegTick?.();
          }
        }
        const phaseInSlice = ((currentDeg % sliceDeg) + sliceDeg) % sliceDeg;
        const clack = Math.exp(-phaseInSlice * 0.14) * 0.34;
        pointerRef.current.rotation.z = -clack;
      } else {
        pointerRef.current.rotation.z = THREE.MathUtils.lerp(
          pointerRef.current.rotation.z,
          0,
          0.2
        );
      }
    }

    if (winHaloRef.current) {
      winHaloRef.current.visible = highlightWin;
      if (highlightWin && !reduceMotion) {
        const pulse = 1 + Math.sin(clock.elapsedTime * 10) * 0.14;
        winHaloRef.current.scale.setScalar(pulse);
      } else {
        winHaloRef.current.scale.setScalar(1);
      }
    }

    if (centerStarRef.current && highlightWin && !reduceMotion) {
      centerStarRef.current.rotation.z = clock.elapsedTime * 3.5;
    }
  });

  const wheelRadius = 2.02;
  const sliceCount = Math.max(1, segments.length);

  return (
    <>
      <LiturgicalEnvironment3D
        season={season}
        reduceMotion={reduceMotion}
        variant="studio"
      />
      <directionalLight position={[0, 1.5, 7]} intensity={0.65} color="#FFFFFF" />
      <WheelCameraRig />

      {/* Sturdy 3D Pedestal Stand */}
      <group position={[0, -1.65, -0.35]}>
        <mesh position={[-0.65, 0.3, 0]} rotation={[0, 0, -0.22]}>
          <boxGeometry args={[0.24, 1.8, 0.24]} />
          <meshStandardMaterial color="#B45309" roughness={0.7} />
        </mesh>
        <mesh position={[0.65, 0.3, 0]} rotation={[0, 0, 0.22]}>
          <boxGeometry args={[0.24, 1.8, 0.24]} />
          <meshStandardMaterial color="#B45309" roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.62, 0.1]}>
          <boxGeometry args={[2.5, 0.22, 0.9]} />
          <meshStandardMaterial color="#92400E" roughness={0.75} />
        </mesh>
      </group>

      {/* Rotating 3D Wheel Assembly */}
      <group ref={wheelGroupRef} position={[0, 0.1, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[wheelRadius, wheelRadius, 0.42, 48]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.5} />
        </mesh>

        {/* Bright Illuminated Graphic Face */}
        <mesh position={[0, 0, 0.215]}>
          <circleGeometry args={[wheelRadius * 0.98, 64]} />
          <meshStandardMaterial
            map={wheelFaceTexture}
            emissive="#FFFFFF"
            emissiveMap={wheelFaceTexture}
            emissiveIntensity={0.22}
            roughness={0.45}
          />
        </mesh>

        {/* Warm Gold Outer Rim */}
        <mesh position={[0, 0, 0.1]}>
          <torusGeometry args={[wheelRadius, 0.09, 16, 64]} />
          <meshStandardMaterial
            color="#F59E0B"
            roughness={0.32}
            metalness={0.18}
          />
        </mesh>

        {/* Segment Pegs */}
        {Array.from({ length: sliceCount }, (_, i) => {
          const angle = ((i * (360 / sliceCount)) * Math.PI) / 180;
          const px = Math.sin(angle) * (wheelRadius - 0.04);
          const py = Math.cos(angle) * (wheelRadius - 0.04);
          return (
            <mesh key={i} position={[px, py, 0.24]}>
              <sphereGeometry args={[0.055, 12, 10]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.25} />
            </mesh>
          );
        })}

        {/* Raised Center Hub Medallion */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.23]}>
          <cylinderGeometry args={[0.34, 0.36, 0.12, 32]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.3]}>
          <torusGeometry args={[0.32, 0.05, 12, 32]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.3} />
        </mesh>
        <mesh
          ref={centerStarRef}
          position={[0, 0, 0.31]}
          rotation={[0, 0, Math.PI / 4]}
        >
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#FBBF24"
            emissiveIntensity={highlightWin ? 0.7 : 0.2}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Stationary 12 O'Clock Pointer */}
      <group ref={pointerRef} position={[0, 2.26, 0.28]}>
        <mesh position={[0, -0.18, 0]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.2, 0.42, 4]} />
          <meshStandardMaterial
            color="#E11D48"
            emissive={highlightWin ? '#F43F5E' : '#000000'}
            emissiveIntensity={highlightWin ? 0.45 : 0}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[0, 0.05, 0.04]}>
          <sphereGeometry args={[0.12, 16, 12]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.3} />
        </mesh>
      </group>

      {/* Golden Win Glow Ring at 12 O'Clock */}
      <mesh ref={winHaloRef} position={[0, 1.55, 0.26]} visible={highlightWin}>
        <torusGeometry args={[0.45, 0.05, 12, 32]} />
        <meshStandardMaterial
          color="#FDE047"
          emissive="#F59E0B"
          emissiveIntensity={0.85}
        />
      </mesh>
    </>
  );
};

export const LuckyWheelScene3D: React.FC<LuckyWheelScene3DProps> = ({
  fallback,
  ...props
}) => {
  return (
    <ThreeCanvasContainer
      cameraPosition={[0, 0, 8.4]}
      fov={38}
      reduceMotion={props.reduceMotion}
      fallback={fallback}
      className="w-full h-full"
    >
      <WheelWorld {...props} />
    </ThreeCanvasContainer>
  );
};

export default LuckyWheelScene3D;
