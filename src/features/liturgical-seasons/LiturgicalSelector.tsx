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
  default: 'bg-blue-500',
  advent: 'bg-purple-500',
  christmas: 'bg-amber-400',
  lent: 'bg-violet-700',
  easter: 'bg-yellow-400',
  ordinary: 'bg-emerald-500',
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
          <h4 className="text-sm font-bold text-slate-900">
            Mùa Phụng Vụ
          </h4>
          <p className="text-xs text-slate-500">
            Điều chỉnh ánh sáng, sắc màu và cảnh vật 3D theo lịch phụng vụ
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
          <Calendar className="w-3.5 h-3.5 text-blue-600" />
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
                  ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                      SEASON_DOT_COLORS[season.id]
                    }`}
                  />
                  <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                    {season.name}
                  </span>
                </div>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                )}
              </div>

              <p className="text-[11px] text-slate-500 line-clamp-1">
                {season.symbolName}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
