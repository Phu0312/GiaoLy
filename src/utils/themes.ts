import { AppThemeConfig, AppThemeId } from '@/types/quiz';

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
