import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AngelMoodState } from '@/types/quiz';
import { ThreeCanvasContainer } from '@/features/three-scene/ThreeCanvasContainer';

interface AngelMascot3DProps {
  mood: AngelMoodState;
  reduceMotion?: boolean;
  animationEnabled?: boolean;
  fallback: React.ReactNode;
}

const AngelModel: React.FC<{
  mood: AngelMoodState;
  reduceMotion: boolean;
  animationEnabled: boolean;
}> = ({ mood, reduceMotion, animationEnabled }) => {
  const rootRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Mesh>(null);
  const rightWingRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const animate = animationEnabled && !reduceMotion;
    const t = clock.elapsedTime;

    if (rootRef.current) {
      if (!animate) {
        rootRef.current.position.y = 0;
        rootRef.current.rotation.y = 0;
      } else if (mood === 'celebrating' || mood === 'cheering') {
        rootRef.current.position.y = Math.abs(Math.sin(t * 4.5)) * 0.16;
        rootRef.current.rotation.y = Math.sin(t * 2.5) * 0.28;
      } else {
        rootRef.current.position.y = Math.sin(t * 2.0) * 0.08;
        rootRef.current.rotation.y = Math.sin(t * 0.9) * 0.12;
      }
    }

    if (headRef.current) {
      if (mood === 'thinking') {
        headRef.current.rotation.z = animate ? 0.14 + Math.sin(t * 1.5) * 0.05 : 0.14;
      } else {
        headRef.current.rotation.z = THREE.MathUtils.lerp(
          headRef.current.rotation.z,
          0,
          0.1
        );
      }
    }

    if (leftWingRef.current && rightWingRef.current) {
      const flap = animate
        ? Math.sin(t * (mood === 'celebrating' ? 8 : 3.5)) * 0.25
        : 0;
      leftWingRef.current.rotation.y = 0.35 + flap;
      rightWingRef.current.rotation.y = -0.35 - flap;
    }
  });

  const isHappyMood = mood === 'celebrating' || mood === 'cheering';

  return (
    <>
      <hemisphereLight args={['#FFFFFF', '#BAE6FD', 1.1]} />
      <directionalLight position={[3, 5, 5]} intensity={1.2} color="#FFFBEB" />

      <group ref={rootRef} position={[0, -0.3, 0]}>
        {/* Fluffy 3D Wings */}
        <mesh
          ref={leftWingRef}
          position={[-0.48, 0.22, -0.18]}
          rotation={[0, 0.35, 0.25]}
        >
          <boxGeometry args={[0.55, 0.38, 0.08]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.5} />
        </mesh>
        <mesh
          ref={rightWingRef}
          position={[0.48, 0.22, -0.18]}
          rotation={[0, -0.35, -0.25]}
        >
          <boxGeometry args={[0.55, 0.38, 0.08]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.5} />
        </mesh>

        {/* Soft Sky-Blue Clay Robe */}
        <mesh position={[0, -0.1, 0]}>
          <coneGeometry args={[0.42, 0.85, 20]} />
          <meshStandardMaterial color="#93C5FD" roughness={0.5} />
        </mesh>

        {/* Golden Star Chest Emblem */}
        <mesh position={[0, 0.02, 0.24]}>
          <octahedronGeometry args={[0.1, 0]} />
          <meshStandardMaterial
            color="#FBBF24"
            emissive="#F59E0B"
            emissiveIntensity={0.35}
          />
        </mesh>

        {/* Head & Halo Group */}
        <group ref={headRef} position={[0, 0.56, 0]}>
          {/* Floating Golden Halo */}
          <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.28, 0.04, 12, 28]} />
            <meshStandardMaterial
              color="#FACC15"
              emissive="#F59E0B"
              emissiveIntensity={0.45}
              roughness={0.2}
            />
          </mesh>

          {/* Rounded Face Sphere */}
          <mesh>
            <sphereGeometry args={[0.34, 24, 20]} />
            <meshStandardMaterial color="#FFE4D6" roughness={0.65} />
          </mesh>

          {/* Warm Chestnut Hair Dome */}
          <mesh position={[0, 0.1, -0.04]}>
            <sphereGeometry
              args={[0.355, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]}
            />
            <meshStandardMaterial color="#92400E" roughness={0.75} />
          </mesh>

          {/* Rosy Cheeks */}
          <mesh position={[-0.2, -0.06, 0.26]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color="#FDA4AF" roughness={0.8} />
          </mesh>
          <mesh position={[0.2, -0.06, 0.26]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color="#FDA4AF" roughness={0.8} />
          </mesh>

          {/* Expressive Eyes */}
          <mesh
            position={[-0.12, 0.04, 0.3]}
            scale={isHappyMood ? [1.2, 0.45, 1] : [1, 1, 1]}
          >
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshBasicMaterial color="#0F172A" />
          </mesh>
          <mesh
            position={[0.12, 0.04, 0.3]}
            scale={isHappyMood ? [1.2, 0.45, 1] : [1, 1, 1]}
          >
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshBasicMaterial color="#0F172A" />
          </mesh>
        </group>
      </group>
    </>
  );
};

export const AngelMascot3D: React.FC<AngelMascot3DProps> = ({
  mood,
  reduceMotion = false,
  animationEnabled = true,
  fallback,
}) => {
  return (
    <ThreeCanvasContainer
      cameraPosition={[0, 0.2, 2.7]}
      fov={38}
      glAlpha={true}
      reduceMotion={reduceMotion}
      fallback={fallback}
      className="w-full h-full"
    >
      <AngelModel
        mood={mood}
        reduceMotion={reduceMotion}
        animationEnabled={animationEnabled}
      />
    </ThreeCanvasContainer>
  );
};

export default AngelMascot3D;
