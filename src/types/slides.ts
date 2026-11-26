export type SlideTemplateId =
  | 'little-angel'
  | 'bible-storybook'
  | 'advent'
  | 'easter'
  | 'good-shepherd'
  | 'creation'
  | 'stained-glass'
  | 'modern-classroom';

export type LegacySlideStyle = 'bright' | 'calm' | 'simple';

export type SlideLayoutId =
  | 'title'
  | 'scripture'
  | 'key-points'
  | 'qa'
  | 'illustration'
  | 'summary';

export interface LessonSlide {
  id: string;
  title: string;
  body: string;
  layout?: SlideLayoutId;
  sourceLessonId: string;
  sourceExcerpt: string;
  imageDataUrl?: string;
  imageDisabled?: boolean;
  speakerNotes?: string;
  activityKind?: 'warmup' | 'discussion' | 'review';
  activityAnswer?: string;
  generatedFromSource?: boolean;
}

export interface SlideDeck {
  id: string;
  title: string;
  lessonIds: string[];
  sourceVersions: Record<string, string>;
  style: LegacySlideStyle;
  template?: SlideTemplateId;
  slideCount: number;
  audienceAge?: '7-10' | '11-13' | '14-17';
  durationMinutes?: number;
  teachingFocus?: 'balanced' | 'scripture' | 'catechism' | 'practice';
  imageStyle?: 'auto' | 'bright' | 'calm' | 'simple' | 'none';
  outline: Array<{ title: string; sourceLessonId: string; purpose: string }>;
  outlineApproved: boolean;
  slides: LessonSlide[];
  createdAt: string;
  updatedAt: string;
}
