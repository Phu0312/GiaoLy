import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LiturgicalSeasonId, MysteryTileItem } from '@/types/quiz';
import { ThreeCanvasContainer } from '@/features/three-scene/ThreeCanvasContainer';
import { LiturgicalEnvironment3D } from '@/features/three-scene/LiturgicalEnvironment3D';
import {
  createCanvasTexture,
  loadImageToTexture,
} from '@/features/three-scene/webglUtils';

interface MysteryTilesScene3DProps {
  tiles: MysteryTileItem[];
  cols: number;
  rows: number;
  season: LiturgicalSeasonId;
  secretPictureEnabled: boolean;
  secretPictureUrl: string;
  secretPictureCompleted: boolean;
  reduceMotion?: boolean;
  onSelectTile: (tileId: string) => void;
  fallback: React.ReactNode;
}

const DOOR_COLORS = [
  '#3B82F6', // Royal sky
  '#EC4899', // Rose
  '#F59E0B', // Warm amber
  '#10B981', // Emerald
  '#8B5CF6', // Soft violet
  '#06B6D4', // Cyan
];

interface DoorMeshProps {
  tile: MysteryTileItem;
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  secretPictureEnabled: boolean;
  secretPictureCompleted: boolean;
  reduceMotion: boolean;
  onOpenTile: (tileId: string) => void;
}

const DoorTile3D: React.FC<DoorMeshProps> = ({
  tile,
  x,
  y,
  width,
  height,
  color,
  secretPictureEnabled,
  secretPictureCompleted,
  reduceMotion,
  onOpenTile,
}) => {
  const hingeRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const [swingingOpen, setSwingingOpen] = useState(false);

  const isCompleted = tile.status === 'completed';
  const isUnassigned = tile.questionIndex === null;

  const frontTexture = useMemo(() => {
    return createCanvasTexture(
      (ctx, w, h) => {
        ctx.fillStyle = isUnassigned ? '#CBD5E1' : color;
        ctx.fillRect(0, 0, w, h);

        // Soft inner beveled frame
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 14;
        ctx.strokeRect(20, 20, w - 40, h - 40);

        // Crisp center circle + tile number
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2 - 10, Math.min(w, h) * 0.24, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isUnassigned ? '#64748B' : '#0F172A';
        ctx.font = '800 92px "Be Vietnam Pro", Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(tile.tileNumber), w / 2, h / 2 - 6);

        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.font = '700 28px "Be Vietnam Pro", Nunito, sans-serif';
        ctx.fillText(
          isUnassigned ? 'ĐÃ KHÓA' : 'CHẠM MỞ',
          w / 2,
          h - 54
        );
      },
      384,
      384
    );
  }, [color, isUnassigned, tile.tileNumber]);

  useEffect(() => {
    return () => {
      frontTexture.dispose();
    };
  }, [frontTexture]);

  useFrame(({ clock }, delta) => {
    if (hingeRef.current) {
      const targetRotY =
        isCompleted || swingingOpen ? -1.85 : hovered && !isUnassigned ? -0.14 : 0;
      const targetZ = hovered && !isUnassigned && !isCompleted ? 0.08 : 0.02;

      if (reduceMotion) {
        hingeRef.current.rotation.y = targetRotY;
        hingeRef.current.position.z = targetZ;
      } else {
        hingeRef.current.rotation.y = THREE.MathUtils.lerp(
          hingeRef.current.rotation.y,
          targetRotY,
          Math.min(1, delta * 9)
        );
        hingeRef.current.position.z = THREE.MathUtils.lerp(
          hingeRef.current.position.z,
          targetZ,
          Math.min(1, delta * 10)
        );
      }
    }

    if (starRef.current && !reduceMotion) {
      starRef.current.rotation.y = clock.elapsedTime * 1.1;
    }
  });

  useEffect(() => {
    if (hovered && !isCompleted && !isUnassigned) {
      document.body.style.cursor = 'pointer';
      return () => {
        document.body.style.cursor = 'auto';
      };
    }
  }, [hovered, isCompleted, isUnassigned]);

  const handleClick = () => {
    if (isCompleted || isUnassigned || swingingOpen) return;
    if (reduceMotion) {
      onOpenTile(tile.id);
      return;
    }
    setSwingingOpen(true);
    window.setTimeout(() => {
      setSwingingOpen(false);
      onOpenTile(tile.id);
    }, 320);
  };

  // Hide door panel once completed in Secret Picture mode so the underlying painting is crystal clear
  if ((isCompleted && secretPictureEnabled) || secretPictureCompleted) {
    return null;
  }

  return (
    <group position={[x, y, 0]}>
      {/* Completed star medallion in non-secret-picture mode */}
      {isCompleted && !secretPictureEnabled && (
        <mesh ref={starRef} position={[0, 0, -0.02]}>
          <octahedronGeometry args={[Math.min(width, height) * 0.24, 0]} />
          <meshStandardMaterial
            color="#FBBF24"
            emissive="#F59E0B"
            emissiveIntensity={0.4}
            roughness={0.25}
          />
        </mesh>
      )}

      {/* Hinged 3D Door */}
      {!isCompleted && (
        <group
          ref={hingeRef}
          position={[-width / 2, 0, 0.02]}
          onPointerOver={(e) => {
            e.stopPropagation();
            if (!isUnassigned) setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
          onClick={(e) => {
            e.stopPropagation();
            handleClick();
          }}
        >
          <mesh position={[width / 2, 0, 0]}>
            <boxGeometry args={[width, height, 0.16]} />
            <meshStandardMaterial
              color={isUnassigned ? '#CBD5E1' : color}
              roughness={0.55}
            />
          </mesh>

          {/* Crisp Front Face Graphic */}
          <mesh position={[width / 2, 0, 0.085]}>
            <planeGeometry args={[width * 0.94, height * 0.94]} />
            <meshStandardMaterial map={frontTexture} roughness={0.65} />
          </mesh>

          {/* Little Golden Doorknob */}
          {!isUnassigned && (
            <mesh position={[width - 0.18, 0, 0.12]}>
              <sphereGeometry args={[0.065, 14, 12]} />
              <meshStandardMaterial
                color="#FBBF24"
                roughness={0.25}
                metalness={0.35}
              />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
};

const MysteryBoardWorld: React.FC<Omit<MysteryTilesScene3DProps, 'fallback'>> = ({
  tiles,
  cols,
  rows,
  season,
  secretPictureEnabled,
  secretPictureUrl,
  secretPictureCompleted,
  reduceMotion = false,
  onSelectTile,
}) => {
  const [secretTexture, setSecretTexture] =
    useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    let active = true;
    let loadedTex: THREE.CanvasTexture | null = null;

    if (!secretPictureEnabled || !secretPictureUrl) {
      setSecretTexture(null);
      return;
    }

    loadImageToTexture(secretPictureUrl)
      .then((tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        loadedTex = tex;
        setSecretTexture(tex);
      })
      .catch(() => {
        if (active) setSecretTexture(null);
      });

    return () => {
      active = false;
      if (loadedTex) loadedTex.dispose();
    };
  }, [secretPictureEnabled, secretPictureUrl]);

  const boardW = 7.4;
  const boardH = 4.5;
  const gap = 0.16;
  const cellW = (boardW - gap * (cols + 1)) / Math.max(1, cols);
  const cellH = (boardH - gap * (rows + 1)) / Math.max(1, rows);

  return (
    <>
      <LiturgicalEnvironment3D
        season={season}
        reduceMotion={reduceMotion}
        variant="studio"
      />

      <group position={[0, 0.05, 0]}>
        {/* Outer Warm Clay/Wood Board Frame */}
        <mesh position={[0, 0, -0.26]}>
          <boxGeometry args={[boardW + 0.5, boardH + 0.5, 0.22]} />
          <meshStandardMaterial color="#B45309" roughness={0.7} />
        </mesh>

        {/* Inner Backplate */}
        <mesh position={[0, 0, -0.14]}>
          <boxGeometry args={[boardW + 0.1, boardH + 0.1, 0.06]} />
          <meshStandardMaterial color="#FEF3C7" roughness={0.85} />
        </mesh>

        {/* Secret Catholic Illustration Behind Doors */}
        {secretPictureEnabled && secretTexture && (
          <mesh position={[0, 0, -0.1]}>
            <planeGeometry args={[boardW, boardH]} />
            <meshStandardMaterial map={secretTexture} roughness={0.7} />
          </mesh>
        )}

        {/* Hinged 3D Doors Grid */}
        {tiles.map((tile, idx) => {
          const rowIdx = Math.floor(idx / cols);
          const colIdx = idx % cols;
          const x =
            -boardW / 2 + gap + cellW / 2 + colIdx * (cellW + gap);
          const y =
            boardH / 2 - gap - cellH / 2 - rowIdx * (cellH + gap);

          return (
            <DoorTile3D
              key={tile.id}
              tile={tile}
              index={idx}
              x={x}
              y={y}
              width={cellW}
              height={cellH}
              color={DOOR_COLORS[idx % DOOR_COLORS.length]}
              secretPictureEnabled={secretPictureEnabled}
              secretPictureCompleted={secretPictureCompleted}
              reduceMotion={reduceMotion}
              onOpenTile={onSelectTile}
            />
          );
        })}
      </group>
    </>
  );
};

export const MysteryTilesScene3D: React.FC<MysteryTilesScene3DProps> = ({
  fallback,
  ...props
}) => {
  return (
    <ThreeCanvasContainer
      cameraPosition={[0, 0.05, 8.2]}
      fov={38}
      reduceMotion={props.reduceMotion}
      fallback={fallback}
      className="w-full h-full"
    >
      <MysteryBoardWorld {...props} />
    </ThreeCanvasContainer>
  );
};

export default MysteryTilesScene3D;
