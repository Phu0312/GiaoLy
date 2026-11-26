import React from 'react';
import {
  BookOpen,
  Calendar,
  DatabaseBackup,
  Gamepad2,
  HelpCircle,
  Home,
  Library,
} from 'lucide-react';
import { LiturgicalSeasonId } from '@/types/quiz';
import { LITURGICAL_SEASONS } from '@/utils/themes';
import { PopoverMenu } from '@/components/ui/popover-menu';
import { LiturgicalSelector } from '@/features/liturgical-seasons/LiturgicalSelector';

export type PrimaryTab = 'home' | 'lessons' | 'quizzes' | 'games';

interface AppShellProps {
  activeTab: PrimaryTab;
  onSelectTab: (tab: PrimaryTab) => void;
  liturgicalSeason: LiturgicalSeasonId;
  onLiturgicalSeasonChange: (season: LiturgicalSeasonId) => void;
  onOpenGuide: () => void;
  onOpenBackup: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  liturgicalSeason,
  onLiturgicalSeasonChange,
  onOpenGuide,
  onOpenBackup,
  children,
}) => {
  const activeSeasonInfo =
    LITURGICAL_SEASONS[liturgicalSeason] || LITURGICAL_SEASONS.default;

  const navItems: {
    id: PrimaryTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    testId: string;
  }[] = [
    {
      id: 'home',
      label: 'Trang chủ',
      shortLabel: 'Trang chủ',
      icon: <Home className="w-4 h-4 shrink-0" />,
      testId: 'nav-home',
    },
    {
      id: 'lessons',
      label: 'Thư viện bài học',
      shortLabel: 'Bài học',
      icon: <Library className="w-4 h-4 shrink-0" />,
      testId: 'nav-lessons',
    },
    {
      id: 'quizzes',
      label: 'Bộ câu hỏi',
      shortLabel: 'Câu hỏi',
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
      testId: 'nav-quizzes',
    },
    {
      id: 'games',
      label: 'Chơi ABCD',
      shortLabel: 'Chơi ABCD',
      icon: <Gamepad2 className="w-4 h-4 shrink-0" />,
      testId: 'nav-games',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-slate-900">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 py-2.5 flex flex-col gap-2 md:h-16 md:py-0 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center justify-between gap-2">
            {/* Brand Logo */}
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className="flex items-center gap-2 text-left focus:outline-none group shrink-0"
            >
              <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm group-hover:bg-blue-700 transition-colors">
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 sm:w-5 sm:h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3v18" />
                  <path d="M7 9h10" />
                </svg>
              </div>
              <div>
                <span className="block text-xs sm:text-sm font-bold tracking-tight text-slate-900 leading-none">
                  Bé Vui Học Giáo Lý
                </span>
                <span className="hidden sm:block text-[11px] font-medium text-slate-500 mt-0.5">
                  Little Faith Studio
                </span>
              </div>
            </button>

            {/* Mobile Right Utilities */}
            <div className="flex md:hidden items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenBackup}
                title="Sao lưu dữ liệu"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <DatabaseBackup className="w-3.5 h-3.5 text-blue-600" />
                <span>Sao lưu dữ liệu</span>
              </button>
              <button
                type="button"
                onClick={onOpenGuide}
                aria-label="Hướng dẫn sử dụng"
                title="Hướng dẫn sử dụng"
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Primary Navigation Tabs (Responsive 4-column bar on mobile, pill bar on desktop) */}
          <nav
            aria-label="Điều hướng chính"
            className="grid grid-cols-4 md:flex items-center gap-1 rounded-xl bg-slate-100 p-1"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={item.testId}
                  onClick={() => onSelectTab(item.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.icon}
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden truncate">{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Desktop Right Secondary Utilities */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenBackup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <DatabaseBackup className="w-3.5 h-3.5 text-blue-600" />
              <span>Sao lưu dữ liệu</span>
            </button>
            <PopoverMenu
              align="right"
              menuClassName="w-[min(92vw,440px)] p-4"
              trigger={
                <button
                  type="button"
                  data-testid="nav-liturgical-trigger"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  title="Chọn Mùa Phụng Vụ Công Giáo"
                >
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  <span className="max-w-[120px] truncate">
                    {activeSeasonInfo.name}
                  </span>
                </button>
              }
            >
              {(close) => (
                <LiturgicalSelector
                  value={liturgicalSeason}
                  onChange={(season) => {
                    onLiturgicalSeasonChange(season);
                    close();
                  }}
                  compact
                />
              )}
            </PopoverMenu>

            <button
              type="button"
              onClick={onOpenGuide}
              aria-label="Hướng dẫn sử dụng"
              title="Hướng dẫn sử dụng"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <HelpCircle className="w-4 h-4 text-slate-500" />
              <span className="hidden lg:inline">Hướng dẫn</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-3 sm:px-6 py-4 sm:py-8">
        {children}
      </main>
    </div>
  );
};
