import { LiturgicalSeasonId } from '@/types/quiz';

export type LiturgicalPropType =
  | 'clouds'
  | 'advent-wreath'
  | 'nativity-star'
  | 'lent-cross'
  | 'easter-flowers'
  | 'ordinary-trees';

export interface Liturgical3DThemeConfig {
  id: LiturgicalSeasonId;
  name: string;
  skyColor: string;
  fogColor: string;
  ambientColor: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  groundColor: string;
  mountainBaseColor: string;
  mountainMidColor: string;
  mountainPeakColor: string;
  pathColor: string;
  accentColor: string;
  propType: LiturgicalPropType;
  gentleMotion: boolean;
}

export const LITURGICAL_3D_THEMES: Record<
  LiturgicalSeasonId,
  Liturgical3DThemeConfig
> = {
  default: {
    id: 'default',
    name: 'Mặc định – Ban ngày tươi sáng',
    skyColor: '#DDF0FF',
    fogColor: '#EAF5FF',
    ambientColor: '#FFFFFF',
    ambientIntensity: 0.9,
    sunColor: '#FFF7E0',
    sunIntensity: 1.35,
    groundColor: '#86EFAC',
    mountainBaseColor: '#D97706',
    mountainMidColor: '#F59E0B',
    mountainPeakColor: '#FDE68A',
    pathColor: '#FFFBEB',
    accentColor: '#3B82F6',
    propType: 'clouds',
    gentleMotion: false,
  },
  advent: {
    id: 'advent',
    name: 'Mùa Vọng',
    skyColor: '#DDD6FE',
    fogColor: '#EDE9FE',
    ambientColor: '#F5F3FF',
    ambientIntensity: 0.85,
    sunColor: '#FDE68A',
    sunIntensity: 1.15,
    groundColor: '#A7F3D0',
    mountainBaseColor: '#7C3AED',
    mountainMidColor: '#8B5CF6',
    mountainPeakColor: '#FDE68A',
    pathColor: '#FAF5FF',
    accentColor: '#8B5CF6',
    propType: 'advent-wreath',
    gentleMotion: false,
  },
  christmas: {
    id: 'christmas',
    name: 'Mùa Giáng Sinh',
    skyColor: '#FEF3C7',
    fogColor: '#FFFBEB',
    ambientColor: '#FFFBEB',
    ambientIntensity: 0.95,
    sunColor: '#FBBF24',
    sunIntensity: 1.45,
    groundColor: '#BBF7D0',
    mountainBaseColor: '#B45309',
    mountainMidColor: '#D97706',
    mountainPeakColor: '#FEF08A',
    pathColor: '#FFFBEB',
    accentColor: '#F59E0B',
    propType: 'nativity-star',
    gentleMotion: false,
  },
  lent: {
    id: 'lent',
    name: 'Mùa Chay',
    skyColor: '#E9D5FF',
    fogColor: '#F3E8FF',
    ambientColor: '#FAF5FF',
    ambientIntensity: 0.78,
    sunColor: '#E9D5FF',
    sunIntensity: 0.95,
    groundColor: '#CBD5E1',
    mountainBaseColor: '#6D28D9',
    mountainMidColor: '#7C3AED',
    mountainPeakColor: '#DDD6FE',
    pathColor: '#F8FAFC',
    accentColor: '#6D28D9',
    propType: 'lent-cross',
    gentleMotion: true,
  },
  easter: {
    id: 'easter',
    name: 'Mùa Phục Sinh',
    skyColor: '#FEF9C3',
    fogColor: '#FFFBEB',
    ambientColor: '#FFFFFF',
    ambientIntensity: 1.0,
    sunColor: '#FEF08A',
    sunIntensity: 1.5,
    groundColor: '#6EE7B7',
    mountainBaseColor: '#D97706',
    mountainMidColor: '#FBBF24',
    mountainPeakColor: '#FFFFFF',
    pathColor: '#FFFFFF',
    accentColor: '#EAB308',
    propType: 'easter-flowers',
    gentleMotion: false,
  },
  ordinary: {
    id: 'ordinary',
    name: 'Mùa Thường Niên',
    skyColor: '#D1FAE5',
    fogColor: '#ECFDF5',
    ambientColor: '#FFFFFF',
    ambientIntensity: 0.9,
    sunColor: '#FFFBEB',
    sunIntensity: 1.35,
    groundColor: '#4ADE80',
    mountainBaseColor: '#059669',
    mountainMidColor: '#D97706',
    mountainPeakColor: '#FDE68A',
    pathColor: '#FFFBEB',
    accentColor: '#10B981',
    propType: 'ordinary-trees',
    gentleMotion: false,
  },
};
