import React from 'react';
import { Calendar, Check } from 'lucide-react';
import { LiturgicalSeasonId, AppThemeId } from '@/types/quiz';
import {
  LITURGICAL_SEASONS,
  suggestLiturgicalSeasonForDate,
} from '@/utils/themes';
import { Button } from '@/components/ui/button';

export interface LiturgicalSelectorProps {
  value?: LiturgicalSeasonId;
  selectedSeason?: LiturgicalSeasonId;
  onChange?: (season: LiturgicalSeasonId) => void;
  onSelectSeason?: (season: LiturgicalSeasonId, mappedTheme: AppThemeId) => void;
  compact?: boolean;
}

const SEASON_DOT_COLORS: Record<LiturgicalSeasonId, string> = {
  default: 'bg-[#8CC0D8]',
  advent: 'bg-[#8D72B0]',
  christmas: 'bg-[#D6A648]',
  lent: 'bg-[#6F548F]',
  easter: 'bg-[#E3B84B]',
  ordinary: 'bg-[#6C9E64]',
};

export const LiturgicalSelector: React.FC<LiturgicalSelectorProps> = ({
  value,
  selectedSeason,
  onChange,
  onSelectSeason,
  compact = false,
}) => {
  const activeSeason = value ?? selectedSeason ?? 'default';
  const suggestedSeason = suggestLiturgicalSeasonForDate(new Date());
  const suggestedConfig = LITURGICAL_SEASONS[suggestedSeason];

  const triggerSelect = (season: LiturgicalSeasonId, themeId: AppThemeId) => {
    onChange?.(season);
    onSelectSeason?.(season, themeId);
  };

  const handleAutoSuggest = () => {
    triggerSelect(suggestedSeason, suggestedConfig.themeId);
  };

  return (
    <div className="space-y-3" data-testid="liturgical-selector">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-serif text-sm font-bold text-[#3D2C1E]">
            Mùa Phụng Vụ
          </h4>
          <p className="text-xs text-[#7A6352]">
            Điều chỉnh sắc màu sân khấu trò chơi theo lịch phụng vụ
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          data-testid="liturgical-auto-suggest-btn"
          onClick={handleAutoSuggest}
          className="h-8 text-xs"
        >
          <Calendar className="w-3.5 h-3.5 text-[#9A7438]" />
          Gợi ý hôm nay: {suggestedConfig.name}
        </Button>
      </div>

      <div
        className={`grid gap-2 ${
          compact
            ? 'grid-cols-2 sm:grid-cols-3'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {Object.values(LITURGICAL_SEASONS).map((season) => {
          const isSelected = activeSeason === season.id;
          return (
            <button
              key={season.id}
              type="button"
              data-testid={`liturgical-option-${season.id}`}
              onClick={() => triggerSelect(season.id, season.themeId)}
              className={`relative flex flex-col justify-between rounded-xl border p-3 text-left transition-colors ${
                isSelected
                  ? 'border-[#5B4636] bg-[#F5E9D5] ring-1 ring-[#5B4636]'
                  : 'border-[#E5D5BE] bg-[#FFFCF7] hover:border-[#C7A46A] hover:bg-[#F5E9D5]/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                      SEASON_DOT_COLORS[season.id]
                    }`}
                  />
                  <span className="text-xs sm:text-sm font-semibold text-[#3D2C1E] truncate">
                    {season.name}
                  </span>
                </div>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-[#5B4636] shrink-0" />
                )}
              </div>

              <p className="text-[11px] text-[#7A6352] line-clamp-1">
                {season.symbolName}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
