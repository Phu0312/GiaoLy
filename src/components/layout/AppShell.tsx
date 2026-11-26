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
    <div className="min-h-screen flex flex-col bg-[#FFF9EE] text-[#3D2C1E]">
      <header className="sticky top-0 z-30 bg-[#FFFCF7]/95 backdrop-blur border-b border-[#E5D5BE]">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 py-2.5 flex flex-col gap-2.5 md:h-16 md:py-0 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center justify-between gap-2">
            {/* Classic Catholic Storybook Brand Mark */}
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className="flex items-center gap-2.5 text-left focus:outline-none group shrink-0"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5B4636] text-[#F5DE9B] border border-[#C7A46A]/60 shadow-sm group-hover:bg-[#463528] transition-colors">
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 sm:w-5 sm:h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3v18" />
                  <path d="M7.5 8.5h9" />
                </svg>
              </div>
              <div>
                <span className="block font-serif text-sm sm:text-base font-bold tracking-tight text-[#3D2C1E] leading-none">
                  Bé Vui Học Giáo Lý
                </span>
                <span className="hidden sm:block text-[11px] font-medium text-[#7A6352] mt-0.5">
                  Sổ tay Giáo lý Thiếu nhi
                </span>
              </div>
            </button>

            {/* Mobile Right Utilities */}
            <div className="flex md:hidden items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenBackup}
                title="Sao lưu dữ liệu"
                className="inline-flex items-center gap-1 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] px-2.5 py-1.5 text-xs font-semibold text-[#5B4636] hover:bg-[#F5E9D5]"
              >
                <DatabaseBackup className="w-3.5 h-3.5 text-[#9A7438]" />
                <span>Sao lưu dữ liệu</span>
              </button>
              <button
                type="button"
                onClick={onOpenGuide}
                aria-label="Hướng dẫn sử dụng"
                title="Hướng dẫn sử dụng"
                className="inline-flex items-center justify-center rounded-lg border border-[#DECBB2] bg-[#FFFCF7] p-1.5 text-[#5B4636] hover:bg-[#F5E9D5]"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <nav
            aria-label="Điều hướng chính"
            className="grid grid-cols-4 md:flex items-center gap-1 rounded-xl bg-[#F5E9D5] border border-[#E5D5BE] p-1 shrink-0"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={item.testId}
                  onClick={() => onSelectTab(item.id)}
                  className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-[#FFFCF7] text-[#3D2C1E] shadow-sm border border-[#DFCCB2]'
                      : 'text-[#6D5645] hover:text-[#3D2C1E] hover:bg-[#FFFCF7]/50'
                  }`}
                >
                  {item.icon}
                  <span className="hidden xl:inline">{item.label}</span>
                  <span className="xl:hidden truncate">{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Desktop Right Secondary Utilities */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenBackup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] px-2.5 py-1.5 text-xs font-semibold text-[#5B4636] hover:bg-[#F5E9D5]/80 transition-colors"
            >
              <DatabaseBackup className="w-3.5 h-3.5 text-[#9A7438]" />
              <span>Sao lưu dữ liệu</span>
            </button>

            <PopoverMenu
              align="right"
              menuClassName="w-[min(92vw,440px)] p-4"
              trigger={
                <button
                  type="button"
                  data-testid="nav-liturgical-trigger"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] px-2.5 py-1.5 text-xs font-semibold text-[#5B4636] hover:bg-[#F5E9D5]/80 transition-colors"
                  title="Chọn Mùa Phụng Vụ Công Giáo"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#9A7438]" />
                  <span className="max-w-[125px] truncate">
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] px-2.5 py-1.5 text-xs font-semibold text-[#5B4636] hover:bg-[#F5E9D5]/80 transition-colors"
            >
              <HelpCircle className="w-4 h-4 text-[#7A6352]" />
              <span className="hidden lg:inline">Hướng dẫn</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-3 sm:px-6 py-5 sm:py-8">
        {children}
      </main>
    </div>
  );
};
