export interface LessonSlide {
  id: string;
  title: string;
  body: string;
  sourceLessonId: string;
  sourceExcerpt: string;
  imageDataUrl?: string;
}

export interface SlideDeck {
  id: string;
  title: string;
  lessonIds: string[];
  sourceVersions: Record<string, string>;
  style: 'bright' | 'calm' | 'simple';
  slideCount: number;
  outline: Array<{ title: string; sourceLessonId: string; purpose: string }>;
  outlineApproved: boolean;
  slides: LessonSlide[];
  createdAt: string;
  updatedAt: string;
}
