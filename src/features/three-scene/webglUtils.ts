import * as THREE from 'three';

let cachedWebGLSupport: boolean | null = null;

/**
 * Safely checks whether WebGL is supported in the current browser/environment.
 * Returns false gracefully in headless environments (jsdom) or hardware without WebGL.
 */
export function isWebGLAvailable(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    typeof ResizeObserver === 'undefined'
  ) {
    cachedWebGLSupport = false;
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    cachedWebGLSupport = Boolean(
      gl && typeof (gl as WebGLRenderingContext).getParameter === 'function'
    );
    return cachedWebGLSupport;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

/**
 * Resets cached WebGL availability (primarily for automated tests).
 */
export function resetWebGLAvailabilityCache(): void {
  cachedWebGLSupport = null;
}

/**
 * Renders crisp 2D graphics (Vietnamese text, numbers, wheel segments) onto an offscreen
 * canvas and converts it to a Three.js CanvasTexture with SRGBColorSpace.
 */
export function createCanvasTexture(
  drawFn: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
  width = 512,
  height = 512
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawFn(ctx, width, height);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Loads an offline SVG Data URL or user-uploaded image onto an offscreen canvas texture.
 */
export function loadImageToTexture(url: string): Promise<THREE.CanvasTexture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const texture = createCanvasTexture(
        (ctx, w, h) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
        },
        1024,
        768
      );
      resolve(texture);
    };
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}
