import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GiftBoxStatus } from '@/types/quiz';
import { ThreeCanvasContainer } from '@/features/three-scene/ThreeCanvasContainer';

interface SurpriseGiftScene3DProps {
  status: GiftBoxStatus;
  skipAnimation?: boolean;
  reduceMotion?: boolean;
  onOpenLid?: () => void;
  fallback: React.ReactNode;
}

const STAR_SEEDS = Array.from({ length: 12 }, (_, i) => ({
  angle: (i / 12) * Math.PI * 2,
  radius: 0.35 + (i % 3) * 0.28,
  speed: 0.7 + (i % 4) * 0.25,
  delay: i * 0.14,
}));

const GiftBox3DModel: React.FC<{
  status: GiftBoxStatus;
  skipAnimation: boolean;
  reduceMotion: boolean;
  onOpenLid?: () => void;
}> = ({ status, skipAnimation, reduceMotion, onOpenLid }) => {
  const rootRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const starsRef = useRef<THREE.Group>(null);

  const isOpened = status === 'opened' || status === 'claimed';

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const instant = skipAnimation || reduceMotion;

    if (rootRef.current && !isOpened && !instant) {
      rootRef.current.position.y = Math.sin(t * 2.6) * 0.06;
      rootRef.current.rotation.y = Math.sin(t * 1.1) * 0.15;
    } else if (rootRef.current) {
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        0,
        0.15
      );
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        0,
        0.15
      );
    }

    if (lidRef.current) {
      const targetPosY = isOpened ? 0.92 : 0.42;
      const targetPosZ = isOpened ? -0.45 : 0;
      const targetRotX = isOpened ? -0.92 : 0;

      if (instant) {
        lidRef.current.position.y = targetPosY;
        lidRef.current.position.z = targetPosZ;
        lidRef.current.rotation.x = targetRotX;
      } else {
        lidRef.current.position.y = THREE.MathUtils.lerp(
          lidRef.current.position.y,
          targetPosY,
          Math.min(1, delta * 5.5)
        );
        lidRef.current.position.z = THREE.MathUtils.lerp(
          lidRef.current.position.z,
          targetPosZ,
          Math.min(1, delta * 5.5)
        );
        lidRef.current.rotation.x = THREE.MathUtils.lerp(
          lidRef.current.rotation.x,
          targetRotX,
          Math.min(1, delta * 5.5)
        );
      }
    }

    if (starsRef.current) {
      starsRef.current.visible = isOpened;
      if (isOpened && !instant) {
        starsRef.current.children.forEach((child, i) => {
          const seed = STAR_SEEDS[i];
          const phase = ((t * seed.speed + seed.delay) % 2.2) / 2.2;
          child.position.set(
            Math.cos(seed.angle) * seed.radius * (0.5 + phase),
            0.35 + phase * 1.45,
            Math.sin(seed.angle) * seed.radius * (0.5 + phase)
          );
          child.rotation.y = t * 2;
          const scale = 1 - phase * 0.45;
          child.scale.setScalar(scale);
        });
      }
    }
  });

  const starPositions = useMemo(
    () =>
      STAR_SEEDS.map((s) => [
        Math.cos(s.angle) * s.radius,
        0.85,
        Math.sin(s.angle) * s.radius,
      ]) as [number, number, number][],
    []
  );

  return (
    <>
      <hemisphereLight args={['#FFFFFF', '#FDE68A', 1.0]} />
      <directionalLight position={[4, 6, 6]} intensity={1.3} color="#FFFBEB" />

      <group
        ref={rootRef}
        position={[0, -0.35, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (!isOpened) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'auto';
          if (!isOpened) onOpenLid?.();
        }}
      >
        {/* Warm Inner Light Glow When Opened */}
        {isOpened && (
          <pointLight
            position={[0, 0.45, 0]}
            color="#FDE047"
            intensity={3.2}
            distance={4}
          />
        )}

        {/* Gift Box Body */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1.35, 0.9, 1.35]} />
          <meshStandardMaterial color="#FB7185" roughness={0.45} />
        </mesh>

        {/* Crossed Golden Satin Ribbons on Body */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.24, 0.92, 1.39]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1.39, 0.92, 0.24]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.3} />
        </mesh>

        {/* Articulated 3D Lid + Bow Group */}
        <group ref={lidRef} position={[0, 0.42, 0]}>
          <mesh>
            <boxGeometry args={[1.48, 0.26, 1.48]} />
            <meshStandardMaterial color="#F43F5E" roughness={0.4} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.26, 0.28, 1.51]} />
            <meshStandardMaterial color="#FBBF24" roughness={0.3} />
          </mesh>
          <mesh>
            <boxGeometry args={[1.51, 0.28, 0.26]} />
            <meshStandardMaterial color="#FBBF24" roughness={0.3} />
          </mesh>

          {/* Bow Loops */}
          <mesh position={[-0.22, 0.22, 0]} rotation={[0, 0, 0.35]}>
            <torusGeometry args={[0.18, 0.055, 10, 20]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.3} />
          </mesh>
          <mesh position={[0.22, 0.22, 0]} rotation={[0, 0, -0.35]}>
            <torusGeometry args={[0.18, 0.055, 10, 20]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.3} />
          </mesh>
        </group>

        {/* Rising 3D Golden Stars */}
        <group ref={starsRef} visible={isOpened}>
          {starPositions.map((pos, idx) => (
            <mesh key={idx} position={pos}>
              <octahedronGeometry args={[0.1, 0]} />
              <meshStandardMaterial
                color="#FACC15"
                emissive="#F59E0B"
                emissiveIntensity={0.65}
              />
            </mesh>
          ))}
        </group>
      </group>
    </>
  );
};

export const SurpriseGiftScene3D: React.FC<SurpriseGiftScene3DProps> = ({
  status,
  skipAnimation = false,
  reduceMotion = false,
  onOpenLid,
  fallback,
}) => {
  return (
    <ThreeCanvasContainer
      cameraPosition={[0, 0.85, 4.1]}
      fov={38}
      glAlpha={true}
      reduceMotion={reduceMotion}
      fallback={fallback}
      className="w-full h-full"
    >
      <GiftBox3DModel
        status={status}
        skipAnimation={skipAnimation}
        reduceMotion={reduceMotion}
        onOpenLid={onOpenLid}
      />
    </ThreeCanvasContainer>
  );
};

export default SurpriseGiftScene3D;
