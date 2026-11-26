import { VideoDraft, VideoScene } from '@/types/video';

const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 24;

export function estimatedSceneSeconds(scene: VideoScene, audioSeconds = 0): number {
  return Math.max(5, Math.min(45, scene.durationSec), Math.ceil(audioSeconds + 1));
}

export function videoFilename(title: string, extension: string): string {
  return `${title.replace(/[\\/:*?"<>|]/g, '').trim() || 'Bai_hoc_giao_ly'}.${extension}`;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function wrapText(ctx: CanvasRenderingContext2D, value: string, maxWidth: number, maxLines: number): string[] {
  const words = value.trim().split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

export function drawVideoFrame(
  ctx: CanvasRenderingContext2D,
  scene: VideoScene,
  sceneIndex: number,
  total: number,
  progress: number,
  image: HTMLImageElement | null,
  title: string,
  style: VideoDraft['style']
): void {
  const palette = {
    bright: { top: '#CDEAF2', bottom: '#FFF5DF', dark: '#253E4C', accent: '#E7B661' },
    calm: { top: '#EAE0F5', bottom: '#FFF8EA', dark: '#3B3154', accent: '#C5A7D9' },
    simple: { top: '#E4F3EC', bottom: '#F8FBF8', dark: '#23463E', accent: '#8EC7AE' },
  }[style];
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, palette.top);
  gradient.addColorStop(1, palette.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = palette.accent;
  ctx.globalAlpha = 0.2;
  ctx.beginPath(); ctx.arc(1130, 100, 180, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(100, 650, 160, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  roundedRect(ctx, 58, 78, 1164, 488, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.87)'; ctx.fill();
  ctx.strokeStyle = 'rgba(93,74,55,0.18)'; ctx.lineWidth = 2; ctx.stroke();
  if (image?.complete && image.naturalWidth > 0) {
    ctx.save();
    roundedRect(ctx, 83, 103, 730, 438, 20); ctx.clip();
    const scale = Math.max(730 / image.naturalWidth, 438 / image.naturalHeight) * (1.03 + progress * 0.08);
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    ctx.drawImage(image, 83 + (730 - w) / 2 - progress * 8, 103 + (438 - h) / 2, w, h);
    ctx.restore();
  } else {
    roundedRect(ctx, 83, 103, 730, 438, 20); ctx.fillStyle = palette.top; ctx.fill();
    ctx.fillStyle = palette.accent; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(445, 310, 125 + progress * 12, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.font = 'bold 96px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = palette.dark; ctx.fillText('✦', 445, 340);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.dark;
  ctx.font = 'bold 25px Arial'; ctx.fillText(`CẢNH ${sceneIndex + 1} / ${total}`, 849, 145);
  ctx.font = 'bold 41px Georgia';
  wrapText(ctx, scene.title, 330, 3).forEach((line, index) => ctx.fillText(line, 849, 213 + index * 51));
  ctx.fillStyle = '#65746D'; ctx.font = '25px Arial';
  wrapText(ctx, title, 320, 2).forEach((line, index) => ctx.fillText(line, 850, 449 + index * 32));

  roundedRect(ctx, 58, 586, 1164, 93, 22);
  ctx.fillStyle = 'rgba(37,48,45,0.88)'; ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 26px Arial'; ctx.textAlign = 'center';
  wrapText(ctx, scene.caption, 1090, 2).forEach((line, index) => ctx.fillText(line, 640, 623 + index * 34));
  ctx.fillStyle = palette.accent; ctx.fillRect(58, 695, 1164 * Math.max(0, Math.min(1, progress)), 8);
  const fade = Math.min(1, progress * 5, (1 - progress) * 6);
  ctx.fillStyle = `rgba(255,255,255,${1 - Math.max(0, fade)})`;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

async function loadImage(dataUrl?: string): Promise<HTMLImageElement | null> {
  if (!dataUrl) return null;
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = dataUrl;
  });
}

async function decodeAudio(context: AudioContext, dataUrl?: string): Promise<AudioBuffer | null> {
  if (!dataUrl) return null;
  const response = await fetch(dataUrl);
  return context.decodeAudioData(await response.arrayBuffer());
}

export async function renderVideo(
  draft: VideoDraft,
  onProgress: (progress: number) => void,
  signal?: AbortSignal
): Promise<{ blob: Blob; extension: string }> {
  if (!draft.scenes.length) throw new Error('Cần tạo kịch bản trước khi xuất video.');
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH; canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx || !canvas.captureStream || typeof MediaRecorder === 'undefined') {
    throw new Error('Trình duyệt này chưa hỗ trợ xuất video. Hãy dùng Chrome hoặc Edge bản mới.');
  }
  const mimeType = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
    .find((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType) throw new Error('Trình duyệt không hỗ trợ định dạng video có thể ghi.');
  const audioContext = new AudioContext();
  let stream: MediaStream | undefined;
  let recorder: MediaRecorder | undefined;
  try {
    const destination = audioContext.createMediaStreamDestination();
    const images = await Promise.all(draft.scenes.map((scene) => loadImage(scene.imageDataUrl)));
    const audios = await Promise.all(draft.scenes.map((scene) => decodeAudio(audioContext, scene.audioDataUrl)));
    const durations = draft.scenes.map((scene, index) => estimatedSceneSeconds(scene, audios[index]?.duration));
    const starts = durations.map((_, index) => durations.slice(0, index).reduce((sum, item) => sum + item, 0));
    const totalSeconds = durations.reduce((sum, item) => sum + item, 0);
    stream = canvas.captureStream(FPS);
    // Chrome ghi ra tệp trống nếu có kênh âm thanh nhưng không nguồn nào phát vào.
    if (audios.some(Boolean)) destination.stream.getAudioTracks().forEach((track) => stream?.addTrack(track));
    recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const done = new Promise<Blob>((resolve, reject) => {
      recorder!.onerror = () => reject(new Error('Trình duyệt không ghi được video.'));
      recorder!.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    });
    void done.catch(() => undefined);
    if (signal?.aborted) throw new Error('Đã hủy xuất video.');
    drawVideoFrame(ctx, draft.scenes[0], 0, draft.scenes.length, 0, images[0], draft.title, draft.style);
    recorder.start(1000);
    await audioContext.resume();
    const audioStart = audioContext.currentTime + 0.1;
    audios.forEach((buffer, index) => {
      if (!buffer) return;
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(destination);
      source.start(audioStart + starts[index]);
    });
    const start = performance.now();
    await new Promise<void>((resolve, reject) => {
      const frame = () => {
        if (signal?.aborted) { reject(new Error('Đã hủy xuất video.')); return; }
        const elapsed = (performance.now() - start) / 1000;
        const index = Math.min(draft.scenes.length - 1, starts.findIndex((sceneStart, at) => elapsed < sceneStart + durations[at]) < 0
          ? draft.scenes.length - 1 : starts.findIndex((sceneStart, at) => elapsed < sceneStart + durations[at]));
        const progress = Math.max(0, Math.min(1, (elapsed - starts[index]) / durations[index]));
        drawVideoFrame(ctx, draft.scenes[index], index, draft.scenes.length, progress, images[index], draft.title, draft.style);
        onProgress(Math.min(100, Math.round(elapsed / totalSeconds * 100)));
        if (elapsed >= totalSeconds) resolve(); else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    recorder.stop();
    const blob = await done;
    if (!blob.size) throw new Error('Tệp video xuất ra trống.');
    onProgress(100);
    return { blob, extension: mimeType.includes('mp4') ? 'mp4' : 'webm' };
  } finally {
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    stream?.getTracks().forEach((track) => track.stop());
    await audioContext.close();
  }
}

export function downloadVideo(blob: Blob, title: string, extension: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = videoFilename(title, extension);
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
