import React, { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { isWebGLAvailable } from './webglUtils';
import { SceneErrorBoundary } from './SceneErrorBoundary';

interface ThreeCanvasContainerProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
  cameraPosition?: [number, number, number];
  fov?: number;
  className?: string;
  reduceMotion?: boolean;
  glAlpha?: boolean;
  shadows?: boolean;
  onCanvasCreated?: () => void;
}

/**
 * Shared performance-hardened 3D Canvas wrapper:
 * - Pre-checks WebGL availability and degrades cleanly to 2D fallback
 * - Caps DPR to [1, 1.5] for smooth laptop & projector rendering
 * - Pauses frameloop automatically when tab is hidden
 * - Recovers cleanly on webglcontextlost via fallback
 */
export const ThreeCanvasContainer: React.FC<ThreeCanvasContainerProps> = ({
  children,
  fallback,
  cameraPosition = [0, 0, 7],
  fov = 40,
  className = 'w-full h-full',
  glAlpha = true,
  shadows = false,
  onCanvasCreated,
}) => {
  const [webglReady] = useState(() => isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState === 'visible'
  );

  useEffect(() => {
    const handleVisibility = () => {
      setTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  if (!webglReady || contextLost) {
    return <>{fallback}</>;
  }

  return (
    <SceneErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <div className={className}>
          <Canvas
            dpr={[1, 1.5]}
            shadows={shadows}
            frameloop={tabVisible ? 'always' : 'never'}
            camera={{ position: cameraPosition, fov, near: 0.1, far: 100 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              alpha: glAlpha,
            }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              const onLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              canvas.addEventListener('webglcontextlost', onLost, {
                once: true,
              });
              onCanvasCreated?.();
            }}
          >
            {children}
          </Canvas>
        </div>
      </Suspense>
    </SceneErrorBoundary>
  );
};
