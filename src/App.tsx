import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from './lib/api';
import { getTodayIso } from './lib/format';
import type { DashboardData, MealType, PageId, Profile } from './types';
import { Layout } from './components/Layout';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { DashboardPage } from './pages/DashboardPage';
import { FoodLogPage } from './pages/FoodLogPage';
import { TrainingPage } from './pages/TrainingPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const [page, setPage] = useState<PageId>('dashboard');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso());
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [initialMealType, setInitialMealType] = useState<MealType>('dinner');
  const [pendingParseText, setPendingParseText] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('forgefuel-theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('forgefuel-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshDashboard = useCallback(
    async (dateOverride?: string) => {
      const targetDate = dateOverride ?? selectedDate;
      try {
        const [dash, prof] = await Promise.all([api.getDashboard(targetDate), api.getProfile()]);
        setDashboard(dash);
        setProfile(prof);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to connect to ForgeFuel API');
      } finally {
        setLoading(false);
      }
    },
    [selectedDate]
  );

  useEffect(() => {
    void refreshDashboard(selectedDate);
  }, [selectedDate, refreshDashboard]);

  const handleToggleUnit = async () => {
    if (!profile) return;
    const nextUnit = profile.unit === 'kg' ? 'lb' : 'kg';
    try {
      const updated = await api.updateProfile({ unit: nextUnit });
      setProfile(updated);
      setDashboard((prev) => (prev ? { ...prev, profile: updated } : prev));
      notify('success', `Switched display unit to ${nextUnit.toUpperCase()}`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to switch unit');
    }
  };

  const handleAddWater = async (deltaMl: number) => {
    try {
      const res = await api.updateWater(selectedDate, deltaMl);
      setDashboard((prev) => (prev ? { ...prev, waterMl: res.amountMl } : prev));
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update hydration');
    }
  };

  const handleDeleteMeal = async (id: string) => {
    try {
      await api.deleteMeal(id);
      await refreshDashboard();
      notify('success', 'Meal removed');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete meal');
    }
  };

  const handleLogWeight = async (weightKg: number) => {
    try {
      await api.logWeight(selectedDate, weightKg);
      await refreshDashboard();
      notify('success', 'Body weight updated');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to log weight');
    }
  };

  const handleQuickParseSubmit = (text: string) => {
    setPendingParseText(text);
    setPage('food');
  };

  if (loading && !dashboard) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm font-medium" style={{ backgroundColor: 'var(--bg)', color: 'var(--text-secondary)' }}>
        <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--accent)' }} />
        Loading ForgeFuel...
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
        <p className="text-lg font-bold">Could not load ForgeFuel</p>
        <p className="max-w-md text-sm" style={{ color: 'var(--text-muted)' }}>
          {error}
        </p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void refreshDashboard();
          }}
          className="rounded-xl px-4 py-2 text-sm font-bold text-white"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          Retry
        </button>
      </div>
    );
  }

  const activeProfile = profile ?? dashboard!.profile;
  const unit = activeProfile.unit;

  return (
    <Layout
      activePage={page}
      onNavigate={setPage}
      selectedDate={selectedDate}
      onDateChange={setSelectedDate}
      unit={unit}
      onToggleUnit={() => void handleToggleUnit()}
      darkMode={darkMode}
      onToggleDark={() => setDarkMode((d) => !d)}
      streak={dashboard?.loggingStreak ?? 0}
    >
      {page === 'dashboard' && dashboard && (
        <DashboardPage
          data={dashboard}
          unit={unit}
          onNavigate={setPage}
          onOpenFoodWithMealType={(type) => {
            setInitialMealType(type);
            setPage('food');
          }}
          onAddWater={handleAddWater}
          onDeleteMeal={handleDeleteMeal}
          onLogWeight={handleLogWeight}
          onQuickParseSubmit={handleQuickParseSubmit}
        />
      )}

      {page === 'food' && dashboard && (
        <FoodLogPage
          date={selectedDate}
          profile={activeProfile}
          meals={dashboard.meals}
          initialMealType={initialMealType}
          pendingParseText={pendingParseText}
          onClearPendingParse={() => setPendingParseText(null)}
          onRefresh={() => refreshDashboard()}
          notify={notify}
        />
      )}

      {page === 'training' && (
        <TrainingPage
          date={selectedDate}
          profile={activeProfile}
          unit={unit}
          onRefreshDashboard={() => refreshDashboard()}
          notify={notify}
        />
      )}

      {page === 'progress' && <ProgressPage unit={unit} notify={notify} />}

      {page === 'settings' && (
        <SettingsPage
          profile={activeProfile}
          onProfileUpdated={async (next) => {
            setProfile(next);
            await refreshDashboard();
          }}
          notify={notify}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </Layout>
  );
}
