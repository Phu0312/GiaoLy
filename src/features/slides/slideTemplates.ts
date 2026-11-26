import {
  LegacySlideStyle,
  LessonSlide,
  SlideDeck,
  SlideLayoutId,
  SlideTemplateId,
} from '@/types/slides';

export interface SlideTemplateSpec {
  id: SlideTemplateId;
  name: string;
  subtitle: string;
  description: string;
  legacyStyle: LegacySlideStyle;
  // Hex colors WITHOUT '#' for pptxgenjs compatibility (prepend '#' in CSS)
  bgHex: string;
  surfaceHex: string;
  secondarySurfaceHex: string;
  borderHex: string;
  accentHex: string;
  accentSoftHex: string;
  headingHex: string;
  bodyHex: string;
  mutedHex: string;
  badgeTextHex: string;
  titleFontPptx: string;
  bodyFontPptx: string;
  useSerifHeading: boolean;
}

export const SLIDE_TEMPLATES: Record<SlideTemplateId, SlideTemplateSpec> = {
  'little-angel': {
    id: 'little-angel',
    name: 'Thiên thần nhỏ',
    subtitle: 'Nền kem, mây pastel & sao vàng',
    description:
      'Không khí tươi vui, dịu dàng với bầu trời kem sáng, mây trắng và ánh sao nhỏ cho giờ giáo lý thiếu nhi.',
    legacyStyle: 'bright',
    bgHex: 'FFF9EE',
    surfaceHex: 'FFFFFF',
    secondarySurfaceHex: 'EAF5FA',
    borderHex: 'B9DDEB',
    accentHex: '5B8FA8',
    accentSoftHex: 'F5DE9B',
    headingHex: '3D2C1E',
    bodyHex: '4A382B',
    mutedHex: '7A6352',
    badgeTextHex: 'FFF9EE',
    titleFontPptx: 'Georgia',
    bodyFontPptx: 'Arial',
    useSerifHeading: true,
  },
  'bible-storybook': {
    id: 'bible-storybook',
    name: 'Cuốn sách Kinh Thánh',
    subtitle: 'Giấy cổ điển, khung trang sách & nâu vàng',
    description:
      'Gợi cảm giác mở trang sách truyện Kinh Thánh minh họa cổ điển với viền vàng ấm và dải lụa đánh dấu trang.',
    legacyStyle: 'calm',
    bgHex: 'F5E9D5',
    surfaceHex: 'FFFCF7',
    secondarySurfaceHex: 'FBF3E4',
    borderHex: 'C7A46A',
    accentHex: '8C6239',
    accentSoftHex: 'E9D5B5',
    headingHex: '3A281B',
    bodyHex: '4E3A2A',
    mutedHex: '7D6551',
    badgeTextHex: 'FFF9EE',
    titleFontPptx: 'Georgia',
    bodyFontPptx: 'Arial',
    useSerifHeading: true,
  },
  advent: {
    id: 'advent',
    name: 'Mùa Vọng',
    subtitle: 'Tím dịu, nến Mùa Vọng & sao Bêlem',
    description:
      'Sắc tím lavender trang nghiêm mà gần gũi cùng 4 ngọn nến Mùa Vọng và ánh sao ấm áp chờ đón Chúa đến.',
    legacyStyle: 'calm',
    bgHex: 'F3EEFA',
    surfaceHex: 'FFFDFF',
    secondarySurfaceHex: 'EAE0F6',
    borderHex: 'C5B3DF',
    accentHex: '5E4382',
    accentSoftHex: 'F5DE9B',
    headingHex: '34234D',
    bodyHex: '46355E',
    mutedHex: '715F8A',
    badgeTextHex: 'FFF9EE',
    titleFontPptx: 'Georgia',
    bodyFontPptx: 'Arial',
    useSerifHeading: true,
  },
  easter: {
    id: 'easter',
    name: 'Phục Sinh',
    subtitle: 'Trắng sáng, vàng nắng sớm & lộc xanh',
    description:
      'Rạng rỡ niềm vui Phục Sinh với ánh bình minh vàng dịu, nhành lá xanh hy vọng và hoa huệ thanh khiết.',
    legacyStyle: 'bright',
    bgHex: 'FFFCF4',
    surfaceHex: 'FFFFFF',
    secondarySurfaceHex: 'F3F8EC',
    borderHex: 'D8CA98',
    accentHex: 'B38728',
    accentSoftHex: 'C7D9B7',
    headingHex: '3B2E19',
    bodyHex: '4A3D28',
    mutedHex: '786A52',
    badgeTextHex: 'FFFDF7',
    titleFontPptx: 'Georgia',
    bodyFontPptx: 'Arial',
    useSerifHeading: true,
  },
  'good-shepherd': {
    id: 'good-shepherd', name: 'Mục Tử Nhân Lành',
    subtitle: 'Đồng cỏ xanh, nắng ấm & sự chăm sóc',
    description: 'Tông xanh lá êm dịu cho mọi bài học về tình yêu, cộng đoàn và đời sống đức tin.',
    legacyStyle: 'bright', bgHex: 'F3F8EC', surfaceHex: 'FFFFFF',
    secondarySurfaceHex: 'E4F0D8', borderHex: 'A9C895', accentHex: '426B47',
    accentSoftHex: 'EBD694', headingHex: '23402A', bodyHex: '324735',
    mutedHex: '607663', badgeTextHex: 'FFFFFF', titleFontPptx: 'Georgia',
    bodyFontPptx: 'Arial', useSerifHeading: true,
  },
  creation: {
    id: 'creation', name: 'Công Trình Sáng Tạo',
    subtitle: 'Bầu trời xanh, thiên nhiên & ánh sáng',
    description: 'Không gian tươi sáng phù hợp kể chuyện, khám phá và học hỏi giáo lý.',
    legacyStyle: 'bright', bgHex: 'F0F8FC', surfaceHex: 'FFFFFF',
    secondarySurfaceHex: 'E0F0F5', borderHex: 'A4C8D9', accentHex: '26758D',
    accentSoftHex: 'F5D58C', headingHex: '173E50', bodyHex: '2B4D5B',
    mutedHex: '5E7782', badgeTextHex: 'FFFFFF', titleFontPptx: 'Georgia',
    bodyFontPptx: 'Arial', useSerifHeading: true,
  },
  'stained-glass': {
    id: 'stained-glass', name: 'Cửa Kính Nhà Thờ',
    subtitle: 'Xanh chàm, ánh vàng & nét trang nghiêm',
    description: 'Phong cách trang trọng, rõ chữ cho bí tích, phụng vụ và các bài học sâu hơn.',
    legacyStyle: 'calm', bgHex: 'F3F4FA', surfaceHex: 'FFFFFF',
    secondarySurfaceHex: 'E6E9F6', borderHex: 'A9B4D9', accentHex: '354E88',
    accentSoftHex: 'E8CC84', headingHex: '25365D', bodyHex: '37496B',
    mutedHex: '677596', badgeTextHex: 'FFFFFF', titleFontPptx: 'Georgia',
    bodyFontPptx: 'Arial', useSerifHeading: true,
  },
  'modern-classroom': {
    id: 'modern-classroom', name: 'Lớp Học Hiện Đại',
    subtitle: 'Trắng sáng, xanh ngọc & tối giản',
    description: 'Bố cục gọn và tương phản cao, dễ đọc trên máy chiếu cho mọi đề bài.',
    legacyStyle: 'simple', bgHex: 'F7FAFA', surfaceHex: 'FFFFFF',
    secondarySurfaceHex: 'E8F4F1', borderHex: 'AED6CD', accentHex: '167D72',
    accentSoftHex: 'D7EDE7', headingHex: '163E3A', bodyHex: '294F4B',
    mutedHex: '5E7975', badgeTextHex: 'FFFFFF', titleFontPptx: 'Arial',
    bodyFontPptx: 'Arial', useSerifHeading: false,
  },
};

export const SLIDE_TEMPLATE_LIST: SlideTemplateSpec[] = Object.values(SLIDE_TEMPLATES);

export const SLIDE_LAYOUT_LABELS: Record<
  SlideLayoutId,
  { label: string; shortDesc: string }
> = {
  title: {
    label: 'Trang mở đầu',
    shortDesc: 'Tiêu đề lớn mở đầu bài học',
  },
  scripture: {
    label: 'Lời Chúa',
    shortDesc: 'Khung trích dẫn Kinh Thánh trang trọng',
  },
  'key-points': {
    label: 'Ý chính',
    shortDesc: 'Các ý trọng tâm rõ ràng, dễ nhớ',
  },
  qa: {
    label: 'Hỏi đáp giáo lý',
    shortDesc: 'Tách rõ phần Hỏi (H.) và Thưa (T.)',
  },
  illustration: {
    label: 'Hình minh họa',
    shortDesc: 'Tranh minh họa lớn kèm lời dẫn ngắn',
  },
  summary: {
    label: 'Tổng kết & thực hành',
    shortDesc: 'Ghi nhớ và quyết tâm sống đạo',
  },
};

export const SLIDE_LAYOUT_IDS: SlideLayoutId[] = [
  'title',
  'scripture',
  'key-points',
  'qa',
  'illustration',
  'summary',
];

export function resolveSlideTemplate(
  deck: Pick<SlideDeck, 'template' | 'style'>
): SlideTemplateSpec {
  if (deck.template && SLIDE_TEMPLATES[deck.template]) {
    return SLIDE_TEMPLATES[deck.template];
  }
  switch (deck.style) {
    case 'calm':
      return SLIDE_TEMPLATES['bible-storybook'];
    case 'simple':
      return SLIDE_TEMPLATES.easter;
    case 'bright':
    default:
      return SLIDE_TEMPLATES['little-angel'];
  }
}

export function inferSlideLayout(
  slide: Pick<LessonSlide, 'layout' | 'title' | 'body' | 'imageDataUrl'>,
  index: number,
  total: number
): SlideLayoutId {
  if (slide.layout && SLIDE_LAYOUT_LABELS[slide.layout]) {
    return slide.layout;
  }
  const combined = `${slide.title} ${slide.body}`.toLowerCase();
  if (index === 0 && (total >= 4 || /bài\s*\d+|mở đầu|giới thiệu/.test(combined))) {
    return 'title';
  }
  if (/lời chúa|tin mừng|kinh thánh|xh\s*\d|mt\s*\d|mc\s*\d|lc\s*\d|ga\s*\d/.test(combined)) {
    return 'scripture';
  }
  if (/\bh\.\s|\bt\.\s|hỏi đáp|\?/.test(`${slide.title} ${slide.body}`)) {
    return 'qa';
  }
  if (
    index === total - 1 ||
    /thực hành|cầu nguyện|tổng kết|ghi nhớ|quyết tâm/.test(combined)
  ) {
    return 'summary';
  }
  if (slide.imageDataUrl && slide.body.trim().length <= 120) {
    return 'illustration';
  }
  return 'key-points';
}

export function splitQaBody(
  title: string,
  body: string
): { question: string; answer: string } {
  const trimmed = body.trim();
  const qaMatch = trimmed.match(
    /(?:^|\n)\s*(?:\d+\.\s*)?H\.\s*([\s\S]+?)\s*(?:\n+|\s+)T\.\s*([\s\S]+)$/i
  );
  if (qaMatch) {
    return {
      question: qaMatch[1].trim(),
      answer: qaMatch[2].trim(),
    };
  }
  const lines = trimmed
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length >= 2 && lines[0].endsWith('?')) {
    return {
      question: lines[0].replace(/^H\.\s*/i, ''),
      answer: lines
        .slice(1)
        .join('\n')
        .replace(/^T\.\s*/i, ''),
    };
  }
  return {
    question: title.trim(),
    answer: trimmed.replace(/^T\.\s*/i, ''),
  };
}

export function splitKeyPoints(body: string): string[] {
  const lines = body
    .split(/\n+/)
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
  if (lines.length >= 2) return lines.slice(0, 4);

  const sentences = body
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length >= 2 && sentences.length <= 4) return sentences;
  return [body.trim()].filter(Boolean);
}
