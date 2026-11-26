export interface VideoScene {
  id: string;
  title: string;
  narration: string;
  caption: string;
  visualPrompt: string;
  sourceExcerpt: string;
  durationSec: number;
  imageDataUrl?: string;
  audioDataUrl?: string;
  needsReview?: boolean;
  approved?: boolean;
}

export interface VideoDraft {
  lessonId: string;
  lessonVersion: string;
  title: string;
  scenes: VideoScene[];
  voice: 'vi-VN-HoaiMyNeural' | 'vi-VN-NamMinhNeural';
  style: 'bright' | 'calm' | 'simple';
  updatedAt: string;
}
