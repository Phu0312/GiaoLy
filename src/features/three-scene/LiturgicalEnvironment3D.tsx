import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LiturgicalSeasonId } from '@/types/quiz';
import { LITURGICAL_3D_THEMES } from './liturgical3DThemes';

interface LiturgicalEnvironment3DProps {
  season: LiturgicalSeasonId;
  reduceMotion?: boolean;
  variant?: 'outdoor' | 'studio';
}

const SoftCloud: React.FC<{
  position: [number, number, number];
  scale?: number;
  speed?: number;
  gentle?: boolean;
  reduceMotion?: boolean;
}> = ({ position, scale = 1, speed = 0.08, gentle = false, reduceMotion }) => {
  const ref = useRef<THREE.Group>(null);
  const startX = position[0];

  useFrame(({ clock }) => {
    if (!ref.current || reduceMotion) return;
    const factor = gentle ? 0.35 : 1;
    ref.current.position.x =
      startX + Math.sin(clock.elapsedTime * speed * factor) * 0.65;
  });

  return (
    <group ref={ref} position={position} scale={scale}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.55, 16, 12]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </mesh>
      <mesh position={[-0.45, -0.1, 0]}>
        <sphereGeometry args={[0.4, 14, 10]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </mesh>
      <mesh position={[0.45, -0.1, 0]}>
        <sphereGeometry args={[0.42, 14, 10]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </mesh>
    </group>
  );
};

export const LiturgicalEnvironment3D: React.FC<LiturgicalEnvironment3DProps> = ({
  season,
  reduceMotion = false,
  variant = 'studio',
}) => {
  const theme = LITURGICAL_3D_THEMES[season] || LITURGICAL_3D_THEMES.default;
  const starRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (starRef.current && !reduceMotion) {
      const speed = theme.gentleMotion ? 0.35 : 0.9;
      starRef.current.rotation.y = clock.elapsedTime * speed;
      starRef.current.position.y =
        4.9 + Math.sin(clock.elapsedTime * 1.4 * speed) * 0.12;
    }
  });

  return (
    <>
      {variant === 'outdoor' && (
        <>
          <color attach="background" args={[theme.skyColor]} />
          <fog attach="fog" args={[theme.fogColor, 14, 34]} />
        </>
      )}

      {/* Soft Clay-Style 3-Point Lighting */}
      <hemisphereLight
        args={[theme.ambientColor, '#E2E8F0', theme.ambientIntensity]}
      />
      <directionalLight
        position={[6, 10, 8]}
        intensity={theme.sunIntensity}
        color={theme.sunColor}
      />
      <directionalLight
        position={[-6, 4, -5]}
        intensity={0.45}
        color="#DBEAFE"
      />

      {/* Outdoor Ambient Props Driven by Liturgical Theme Config */}
      {variant === 'outdoor' && (
        <group>
          <SoftCloud
            position={[-4.2, 4.6, -2.5]}
            scale={0.85}
            speed={0.14}
            gentle={theme.gentleMotion}
            reduceMotion={reduceMotion}
          />
          <SoftCloud
            position={[4.4, 4.2, -3.2]}
            scale={0.95}
            speed={0.11}
            gentle={theme.gentleMotion}
            reduceMotion={reduceMotion}
          />

          {/* Advent Wreath on Side Hill */}
          {theme.propType === 'advent-wreath' && (
            <group position={[-4.4, 0.45, 0.8]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.75, 0.18, 12, 24]} />
                <meshStandardMaterial color="#15803D" roughness={0.7} />
              </mesh>
              {[
                { x: 0.55, z: 0, color: '#9333EA' },
                { x: -0.55, z: 0, color: '#9333EA' },
                { x: 0, z: 0.55, color: '#F472B6' },
                { x: 0, z: -0.55, color: '#9333EA' },
              ].map((c, idx) => (
                <group key={idx} position={[c.x, 0.35, c.z]}>
                  <mesh>
                    <cylinderGeometry args={[0.09, 0.09, 0.55, 12]} />
                    <meshStandardMaterial color={c.color} roughness={0.5} />
                  </mesh>
                  <mesh position={[0, 0.36, 0]}>
                    <coneGeometry args={[0.06, 0.16, 10]} />
                    <meshBasicMaterial color="#FDE047" />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {/* Christmas Star of Bethlehem */}
          {theme.propType === 'nativity-star' && (
            <mesh ref={starRef} position={[2.8, 4.9, -1.8]}>
              <octahedronGeometry args={[0.45, 0]} />
              <meshStandardMaterial
                color="#FBBF24"
                emissive="#F59E0B"
                emissiveIntensity={0.65}
                roughness={0.25}
              />
            </mesh>
          )}

          {/* Lent Wooden Cross */}
          {theme.propType === 'lent-cross' && (
            <group position={[-4.6, 0.9, -0.5]} rotation={[0, 0.3, 0]}>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.24, 1.5, 0.24]} />
                <meshStandardMaterial color="#78350F" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.35, 0]}>
                <boxGeometry args={[0.9, 0.22, 0.22]} />
                <meshStandardMaterial color="#78350F" roughness={0.85} />
              </mesh>
            </group>
          )}

          {/* Easter Blooming Flowers */}
          {theme.propType === 'easter-flowers' && (
            <group>
              {[
                { x: -4.2, z: 1.5, c: '#F472B6' },
                { x: -3.6, z: 2.1, c: '#FACC15' },
                { x: 4.1, z: 1.4, c: '#60A5FA' },
                { x: 3.5, z: 2.2, c: '#F472B6' },
              ].map((fl, i) => (
                <group key={i} position={[fl.x, 0.25, fl.z]}>
                  <mesh>
                    <cylinderGeometry args={[0.04, 0.04, 0.35, 8]} />
                    <meshStandardMaterial color="#16A34A" roughness={0.8} />
                  </mesh>
                  <mesh position={[0, 0.22, 0]}>
                    <sphereGeometry args={[0.16, 12, 10]} />
                    <meshStandardMaterial color={fl.c} roughness={0.5} />
                  </mesh>
                </group>
              ))}
            </group>
          )}
        </group>
      )}
    </>
  );
};
