import {
  AppThemeConfig,
  AppThemeId,
  LiturgicalSeasonId,
} from '@/types/quiz';

export interface LiturgicalSeasonConfig {
  id: LiturgicalSeasonId;
  themeId: AppThemeId;
  name: string;
  liturgicalColorName: string;
  description: string;
  symbolName: string;
  icon: string;
  angelGreeting: string;
  completionBadge: string;
  suggestedCategories: string[];
  bgGradient: string;
  accentBg: string;
  borderClass: string;
  gentleMode: boolean;
  gentleEffects: boolean;
  badgeText: string;
}

export const LITURGICAL_SEASONS: Record<
  LiturgicalSeasonId,
  LiturgicalSeasonConfig
> = {
  default: {
    id: 'default',
    themeId: 'little-angel',
    name: 'Mặc định – Thiên Thần Nhỏ',
    liturgicalColorName: 'Xanh trời Pastel',
    description: 'Giao diện bầu trời trong xanh cùng Thiên Thần Nhỏ đáng yêu',
    symbolName: 'Thiên thần & Đám mây',
    icon: '👼',
    angelGreeting:
      'Xin chào các bạn nhỏ! Chúng mình cùng khám phá giáo lý nhé!',
    completionBadge: 'Huy hiệu Thiên Thần Nhỏ Đáng Yêu',
    suggestedCategories: ['Chúa Giêsu', 'Kinh Thánh', 'Thánh lễ'],
    bgGradient: 'from-[#E6F6FF] via-[#FFFDF7] to-[#FFF1F7]',
    accentBg: 'bg-[#BDE7FF] text-sky-950',
    borderClass: 'border-[#BDE7FF]',
    gentleMode: false,
    gentleEffects: false,
    badgeText: '👼 Mặc định',
  },
  advent: {
    id: 'advent',
    themeId: 'liturgical-advent',
    name: 'Mùa Vọng',
    liturgicalColorName: 'Tím Mùa Vọng dịu nhẹ',
    description: 'Vòng nến Mùa Vọng và ánh sao dẫn lối chờ đón Chúa Cứu Thế đến',
    symbolName: 'Vòng nến Mùa Vọng & Ngôi sao',
    icon: '🕯️',
    angelGreeting:
      'Mùa Vọng đến rồi! Chúng mình cùng thắp sáng ngọn nến tỉnh thức chờ đón Chúa Giêsu nhé!',
    completionBadge: 'Huy hiệu Ngọn Nến Hy Vọng Mùa Vọng',
    suggestedCategories: [
      'Các mùa phụng vụ',
      'Đức Mẹ Maria',
      'Kinh Thánh',
    ],
    bgGradient: 'from-[#EFE5FF] via-[#FFFDF7] to-[#FFF5D6]',
    accentBg: 'bg-[#E5D5FF] text-purple-950',
    borderClass: 'border-[#E5D5FF]',
    gentleMode: false,
    gentleEffects: false,
    badgeText: '🕯️ Mùa Vọng',
  },
  christmas: {
    id: 'christmas',
    themeId: 'liturgical-christmas',
    name: 'Mùa Giáng Sinh',
    liturgicalColorName: 'Vàng ấm & Trắng rạng rỡ',
    description: 'Ngôi sao Bêlem và hang đá nhỏ mừng Chúa Giêsu Hài Đồng giáng sinh',
    symbolName: 'Ngôi sao Bêlem & Máng cỏ',
    icon: '🌟',
    angelGreeting:
      'Vinh danh Thiên Chúa trên trời! Cùng đến hang đá Bêlem thờ lạy Chúa Hài Đồng nhé!',
    completionBadge: 'Huy hiệu Ngôi Sao Bêlem Rạng Ngời',
    suggestedCategories: ['Chúa Giêsu', 'Đức Mẹ Maria', 'Các mùa phụng vụ'],
    bgGradient: 'from-[#FFF4C2] via-[#FFFDF7] to-[#FFE8F0]',
    accentBg: 'bg-[#FFF1B8] text-amber-950',
    borderClass: 'border-[#FFF1B8]',
    gentleMode: false,
    gentleEffects: false,
    badgeText: '🌟 Mùa Giáng Sinh',
  },
  lent: {
    id: 'lent',
    themeId: 'liturgical-lent',
    name: 'Mùa Chay',
    liturgicalColorName: 'Tím Mùa Chay trầm lắng',
    description: 'Con đường cầu nguyện, sám hối, yêu thương và sẻ chia nhân ái',
    symbolName: 'Con đường cầu nguyện & Thánh giá',
    icon: '🙏',
    angelGreeting:
      'Trong Mùa Chay thánh, chúng mình cùng cầu nguyện, làm việc lành và yêu thương nhau hơn nhé!',
    completionBadge: 'Huy hiệu Trái Tim Nhân Ái Mùa Chay',
    suggestedCategories: [
      'Đời sống cầu nguyện',
      'Mười Điều Răn',
      'Chúa Giêsu',
    ],
    bgGradient: 'from-[#EAE0FF] via-[#FFFDF7] to-[#F1F5F9]',
    accentBg: 'bg-[#E5D5FF] text-purple-950',
    borderClass: 'border-purple-300',
    gentleMode: true, // Không dùng hiệu ứng quá náo nhiệt
    gentleEffects: true,
    badgeText: '🙏 Mùa Chay',
  },
  easter: {
    id: 'easter',
    themeId: 'liturgical-easter',
    name: 'Mùa Phục Sinh',
    liturgicalColorName: 'Trắng & Vàng vinh hiển',
    description: 'Ánh sáng Phục Sinh rực rỡ và muôn hoa nở rộ mừng Chúa sống lại',
    symbolName: 'Ánh sáng Phục Sinh & Hoa tươi',
    icon: '☀️',
    angelGreeting:
      'Halêluia! Chúa Giêsu đã sống lại thật rồi! Cùng hân hoan khám phá giáo lý nhé!',
    completionBadge: 'Huy hiệu Ánh Sáng Phục Sinh Vinh Hiển',
    suggestedCategories: ['Chúa Giêsu', 'Thánh lễ', 'Bảy Bí Tích'],
    bgGradient: 'from-[#FFF9CC] via-[#FFFDF7] to-[#E6F7FF]',
    accentBg: 'bg-[#FFF1B8] text-amber-950',
    borderClass: 'border-amber-300',
    gentleMode: false,
    gentleEffects: false,
    badgeText: '☀️ Mùa Phục Sinh',
  },
  ordinary: {
    id: 'ordinary',
    themeId: 'liturgical-ordinary',
    name: 'Mùa Thường Niên',
    liturgicalColorName: 'Xanh lá hy vọng',
    description: 'Thiên nhiên xanh tươi, sống đức tin và làm chứng cho Chúa mỗi ngày',
    symbolName: 'Cây xanh & Hoa trái đức tin',
    icon: '🌿',
    angelGreeting:
      'Mỗi ngày sống ngoan ngoãn là một bông hoa đẹp dâng Chúa! Cùng học giáo lý nhé!',
    completionBadge: 'Huy hiệu Mầm Xanh Đức Tin Thường Niên',
    suggestedCategories: [
      'Thánh lễ',
      'Mười Điều Răn',
      'Kiến thức giáo lý tổng hợp',
    ],
    bgGradient: 'from-[#E4FCE7] via-[#FFFDF7] to-[#FFF9DB]',
    accentBg: 'bg-[#CFF5D2] text-emerald-950',
    borderClass: 'border-[#CFF5D2]',
    gentleMode: false,
    gentleEffects: false,
    badgeText: '🌿 Mùa Thường Niên',
  },
};

export const APP_THEMES: Record<AppThemeId, AppThemeConfig> = {
  'little-angel': {
    id: 'little-angel',
    name: 'Thiên thần nhỏ',
    description: 'Bầu trời xanh dịu nhẹ cùng những đám mây trắng và thiên thần đáng yêu',
    bgGradient: 'from-[#E6F6FF] via-[#FFFDF7] to-[#FFF1F7]',
    headerBg: 'bg-white/90 border-[#BDE7FF]',
    cardBorder: 'border-[#BDE7FF]',
    accentColor: '#3B82F6',
    badgeBg: 'bg-[#BDE7FF] text-sky-900',
    icon: '👼',
    liturgicalSeason: 'default',
    angelGreeting: LITURGICAL_SEASONS.default.angelGreeting,
    completionBadge: LITURGICAL_SEASONS.default.completionBadge,
  },
  'garden-of-eden': {
    id: 'garden-of-eden',
    name: 'Vườn địa đàng',
    description: 'Sắc xanh thiên nhiên tươi mát, cỏ cây hoa lá Chúa dựng nên',
    bgGradient: 'from-[#E8FBE9] via-[#FFFDF7] to-[#FFF8DB]',
    headerBg: 'bg-white/90 border-[#CFF5D2]',
    cardBorder: 'border-[#CFF5D2]',
    accentColor: '#10B981',
    badgeBg: 'bg-[#CFF5D2] text-emerald-900',
    icon: '🌿',
    liturgicalSeason: 'ordinary',
    angelGreeting: LITURGICAL_SEASONS.ordinary.angelGreeting,
    completionBadge: LITURGICAL_SEASONS.ordinary.completionBadge,
  },
  'rainbow-love': {
    id: 'rainbow-love',
    name: 'Cầu vồng yêu thương',
    description: 'Sắc hồng phấn và cầu vồng rực rỡ của giao ước bình an',
    bgGradient: 'from-[#FFEAF2] via-[#FFFDF7] to-[#EBF7FF]',
    headerBg: 'bg-white/90 border-[#FFD6E7]',
    cardBorder: 'border-[#FFD6E7]',
    accentColor: '#EC4899',
    badgeBg: 'bg-[#FFD6E7] text-pink-900',
    icon: '🌈',
    liturgicalSeason: 'default',
  },
  'star-of-faith': {
    id: 'star-of-faith',
    name: 'Ngôi sao đức tin',
    description: 'Ánh sao vàng ấm áp và sắc tím dịu dàng dẫn lối về Bêlem',
    bgGradient: 'from-[#F3ECFF] via-[#FFFDF7] to-[#FFF6CC]',
    headerBg: 'bg-white/90 border-[#E5D5FF]',
    cardBorder: 'border-[#E5D5FF]',
    accentColor: '#8B5CF6',
    badgeBg: 'bg-[#E5D5FF] text-purple-900',
    icon: '⭐',
    liturgicalSeason: 'advent',
  },
  'liturgical-advent': {
    id: 'liturgical-advent',
    name: 'Mùa Vọng',
    description: LITURGICAL_SEASONS.advent.description,
    bgGradient: LITURGICAL_SEASONS.advent.bgGradient,
    headerBg: 'bg-white/90 border-[#E5D5FF]',
    cardBorder: 'border-[#E5D5FF]',
    accentColor: '#8B5CF6',
    badgeBg: 'bg-[#E5D5FF] text-purple-900',
    icon: '🕯️',
    liturgicalSeason: 'advent',
    angelGreeting: LITURGICAL_SEASONS.advent.angelGreeting,
    completionBadge: LITURGICAL_SEASONS.advent.completionBadge,
    suggestedCategories: LITURGICAL_SEASONS.advent.suggestedCategories,
  },
  'liturgical-christmas': {
    id: 'liturgical-christmas',
    name: 'Mùa Giáng Sinh',
    description: LITURGICAL_SEASONS.christmas.description,
    bgGradient: LITURGICAL_SEASONS.christmas.bgGradient,
    headerBg: 'bg-white/90 border-[#FFF1B8]',
    cardBorder: 'border-[#FFF1B8]',
    accentColor: '#F59E0B',
    badgeBg: 'bg-[#FFF1B8] text-amber-950',
    icon: '🌟',
    liturgicalSeason: 'christmas',
    angelGreeting: LITURGICAL_SEASONS.christmas.angelGreeting,
    completionBadge: LITURGICAL_SEASONS.christmas.completionBadge,
    suggestedCategories: LITURGICAL_SEASONS.christmas.suggestedCategories,
  },
  'liturgical-lent': {
    id: 'liturgical-lent',
    name: 'Mùa Chay',
    description: LITURGICAL_SEASONS.lent.description,
    bgGradient: LITURGICAL_SEASONS.lent.bgGradient,
    headerBg: 'bg-white/90 border-purple-300',
    cardBorder: 'border-purple-300',
    accentColor: '#7C3AED',
    badgeBg: 'bg-[#E5D5FF] text-purple-950',
    icon: '🙏',
    liturgicalSeason: 'lent',
    angelGreeting: LITURGICAL_SEASONS.lent.angelGreeting,
    completionBadge: LITURGICAL_SEASONS.lent.completionBadge,
    suggestedCategories: LITURGICAL_SEASONS.lent.suggestedCategories,
    gentleMode: true,
  },
  'liturgical-easter': {
    id: 'liturgical-easter',
    name: 'Mùa Phục Sinh',
    description: LITURGICAL_SEASONS.easter.description,
    bgGradient: LITURGICAL_SEASONS.easter.bgGradient,
    headerBg: 'bg-white/90 border-amber-300',
    cardBorder: 'border-amber-300',
    accentColor: '#EAB308',
    badgeBg: 'bg-[#FFF1B8] text-amber-950',
    icon: '☀️',
    liturgicalSeason: 'easter',
    angelGreeting: LITURGICAL_SEASONS.easter.angelGreeting,
    completionBadge: LITURGICAL_SEASONS.easter.completionBadge,
    suggestedCategories: LITURGICAL_SEASONS.easter.suggestedCategories,
  },
  'liturgical-ordinary': {
    id: 'liturgical-ordinary',
    name: 'Mùa Thường Niên',
    description: LITURGICAL_SEASONS.ordinary.description,
    bgGradient: LITURGICAL_SEASONS.ordinary.bgGradient,
    headerBg: 'bg-white/90 border-[#CFF5D2]',
    cardBorder: 'border-[#CFF5D2]',
    accentColor: '#10B981',
    badgeBg: 'bg-[#CFF5D2] text-emerald-950',
    icon: '🌿',
    liturgicalSeason: 'ordinary',
    angelGreeting: LITURGICAL_SEASONS.ordinary.angelGreeting,
    completionBadge: LITURGICAL_SEASONS.ordinary.completionBadge,
    suggestedCategories: LITURGICAL_SEASONS.ordinary.suggestedCategories,
  },
};

export const CATEGORY_ICONS: Record<string, { emoji: string; color: string; bg: string }> = {
  'Thiên Chúa tạo dựng': { emoji: '🌍', color: 'text-emerald-700', bg: 'bg-[#CFF5D2]' },
  'Chúa Giêsu': { emoji: '✝️', color: 'text-sky-800', bg: 'bg-[#BDE7FF]' },
  'Đức Mẹ Maria': { emoji: '🌹', color: 'text-pink-800', bg: 'bg-[#FFD6E7]' },
  'Các Thánh': { emoji: '😇', color: 'text-amber-800', bg: 'bg-[#FFF1B8]' },
  'Kinh Thánh': { emoji: '📖', color: 'text-purple-800', bg: 'bg-[#E5D5FF]' },
  'Mười Điều Răn': { emoji: '📜', color: 'text-amber-800', bg: 'bg-[#FFF1B8]' },
  'Bảy Bí Tích': { emoji: '🕊️', color: 'text-sky-800', bg: 'bg-[#BDE7FF]' },
  'Thánh lễ': { emoji: '🍞', color: 'text-amber-800', bg: 'bg-[#FFF1B8]' },
  'Các mùa phụng vụ': { emoji: '🕯️', color: 'text-purple-800', bg: 'bg-[#E5D5FF]' },
  'Đời sống cầu nguyện': { emoji: '🙏', color: 'text-pink-800', bg: 'bg-[#FFD6E7]' },
  'Kiến thức giáo lý tổng hợp': { emoji: '🌟', color: 'text-emerald-800', bg: 'bg-[#CFF5D2]' },
};

export function getCategoryStyle(category: string) {
  return (
    CATEGORY_ICONS[category] || {
      emoji: '✨',
      color: 'text-sky-800',
      bg: 'bg-[#BDE7FF]',
    }
  );
}

/**
 * Computes Easter Sunday for a given Gregorian year using the Meeus/Jones/Butcher algorithm.
 */
export function computeEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = March, 4 = April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

/**
 * Computes the First Sunday of Advent for a given Gregorian year
 * (4th Sunday before December 25).
 */
export function computeFirstSundayOfAdvent(year: number): Date {
  const christmas = new Date(year, 11, 25, 0, 0, 0, 0);
  const dayOfWeek = christmas.getDay(); // 0 = Sunday .. 6 = Saturday
  // Days back to the 4th Sunday before Dec 25:
  const offsetToPreviousSunday = dayOfWeek === 0 ? 7 : dayOfWeek;
  const fourthSundayBefore = 25 - offsetToPreviousSunday - 21;
  return new Date(year, 11, fourthSundayBefore, 0, 0, 0, 0);
}

/**
 * Suggests the Catholic Liturgical Season for a given Date based on actual movable feasts
 * (Ash Wednesday, Easter Sunday, Pentecost, First Sunday of Advent, Christmas).
 */
export function suggestLiturgicalSeasonForDate(
  date: Date = new Date()
): LiturgicalSeasonId {
  const year = date.getFullYear();
  const current = new Date(
    year,
    date.getMonth(),
    date.getDate(),
    0,
    0,
    0,
    0
  ).getTime();

  // 1. Early January Christmas Season (Jan 1 – Jan 12)
  const jan12 = new Date(year, 0, 12, 23, 59, 59).getTime();
  if (current <= jan12) {
    return 'christmas';
  }

  // 2. Lent (Ash Wednesday = Easter - 46 days through Holy Saturday = Easter - 1 day)
  const easter = computeEasterSunday(year);
  const ashWednesday = new Date(easter);
  ashWednesday.setDate(easter.getDate() - 46);

  const pentecost = new Date(easter);
  pentecost.setDate(easter.getDate() + 49);

  if (current >= ashWednesday.getTime() && current < easter.getTime()) {
    return 'lent';
  }

  // 3. Easter Season (Easter Sunday through Pentecost Sunday)
  if (current >= easter.getTime() && current <= pentecost.getTime()) {
    return 'easter';
  }

  // 4. Advent & Christmas at end of year
  const firstAdvent = computeFirstSundayOfAdvent(year);
  const dec24 = new Date(year, 11, 24, 23, 59, 59).getTime();
  const dec25 = new Date(year, 11, 25, 0, 0, 0, 0).getTime();

  if (current >= firstAdvent.getTime() && current <= dec24) {
    return 'advent';
  }
  if (current >= dec25) {
    return 'christmas';
  }

  // 5. Otherwise Ordinary Time
  return 'ordinary';
}
