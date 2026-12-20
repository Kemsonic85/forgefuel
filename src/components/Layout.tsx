import type { ReactNode } from 'react';
import {
  LayoutDashboard,
  Utensils,
  Dumbbell,
  TrendingUp,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Flame,
  Calendar,
} from 'lucide-react';
import type { PageId, WeightUnit } from '../types';
import { formatDateHeading, getTodayIso, shiftIsoDate } from '../lib/format';

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'food', label: 'Food Log', icon: Utensils },
  { id: 'training', label: 'Training', icon: Dumbbell },
  { id: 'progress', label: 'Progress', icon: TrendingUp },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Layout({
  activePage,
  onNavigate,
  selectedDate,
  onDateChange,
  unit,
  onToggleUnit,
  darkMode,
  onToggleDark,
  streak,
  children,
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  unit: WeightUnit;
  onToggleUnit: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
  streak: number;
  children: ReactNode;
}) {
  const today = getTodayIso();
  const isToday = selectedDate === today;

  return (
    <div className="min-h-screen w-full" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      {/* Desktop Sidebar */}
      <aside
        className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r md:flex"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-lg font-extrabold leading-tight tracking-tight">ForgeFuel</p>
            <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
              Training & Macro AI
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="m-3 rounded-xl border p-3.5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Logging Streak
            </span>
            <span
              className="tabular inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--carbs-soft)', color: 'var(--carbs)' }}
            >
              <Flame className="h-3 w-3" /> {streak}d
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
            Consistent logging powers accurate calorie & strength trends.
          </p>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col md:pl-60">
        {/* Top Header */}
        <header
          className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b px-4 backdrop-blur-md sm:px-6"
          style={{
            backgroundColor: darkMode ? 'rgba(15, 19, 17, 0.85)' : 'rgba(245, 246, 243, 0.88)',
            borderColor: 'var(--border)',
          }}
        >
          {/* Mobile Brand */}
          <div className="flex items-center gap-2 md:hidden">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Flame className="h-4 w-4" />
            </div>
            <span className="font-display text-base font-extrabold tracking-tight">ForgeFuel</span>
          </div>

          {/* Date Switcher */}
          <div
            className="hidden items-center gap-1 rounded-xl border p-1 sm:flex"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <button
              type="button"
              onClick={() => onDateChange(shiftIsoDate(selectedDate, -1))}
              className="rounded-lg p-1.5 transition hover:bg-[var(--surface-muted)]"
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 px-2 text-sm font-semibold">
              <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              <span className="whitespace-nowrap">{formatDateHeading(selectedDate)}</span>
            </div>
            <button
              type="button"
              onClick={() => onDateChange(shiftIsoDate(selectedDate, 1))}
              className="rounded-lg p-1.5 transition hover:bg-[var(--surface-muted)]"
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            {!isToday && (
              <button
                type="button"
                onClick={() => onDateChange(today)}
                className="ml-1 rounded-lg px-2 py-1 text-xs font-semibold transition"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                Today
              </button>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Compact mobile date toggle */}
            <div className="flex items-center rounded-lg border p-0.5 sm:hidden" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={() => onDateChange(shiftIsoDate(selectedDate, -1))}
                className="rounded p-1"
                aria-label="Previous day"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 text-xs font-semibold">{formatDateHeading(selectedDate)}</span>
              <button
                type="button"
                onClick={() => onDateChange(shiftIsoDate(selectedDate, 1))}
                className="rounded p-1"
                aria-label="Next day"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleUnit}
              className="tabular rounded-xl border px-2.5 py-1.5 text-xs font-bold uppercase transition hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
              }}
              aria-label={`Switch weight unit from ${unit}`}
              title="Toggle kg / lb"
            >
              {unit}
            </button>

            <button
              type="button"
              onClick={onToggleDark}
              className="flex h-8 w-8 items-center justify-center rounded-xl border transition hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
              }}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t px-1 py-2 backdrop-blur-md md:hidden"
        style={{
          backgroundColor: darkMode ? 'rgba(22, 28, 25, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          borderColor: 'var(--border)',
        }}
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className="flex min-w-[60px] flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold transition"
              style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className="h-5 w-5" />
              <span>{label === 'Overview' ? 'Home' : label === 'Food Log' ? 'Food' : label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
