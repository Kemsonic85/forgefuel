import { useEffect, useState } from 'react';
import { Calculator, Download, RefreshCw, Save, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import type { ActivityLevel, GoalType, Profile, Sex } from '../types';

export function SettingsPage({
  profile,
  onProfileUpdated,
  notify,
}: {
  profile: Profile;
  onProfileUpdated: (next: Profile) => Promise<void>;
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const handleSave = async (recalculateTargets = false) => {
    setSaving(true);
    try {
      const updated = await api.updateProfile({
        name: form.name,
        age: Number(form.age),
        sex: form.sex,
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
        activityLevel: form.activityLevel,
        goal: form.goal,
        unit: form.unit,
        calorieTarget: Number(form.calorieTarget),
        proteinTarget: Number(form.proteinTarget),
        carbsTarget: Number(form.carbsTarget),
        fatTarget: Number(form.fatTarget),
        fiberTarget: Number(form.fiberTarget),
        waterTargetMl: Number(form.waterTargetMl),
        restTimerDefaultSec: Number(form.restTimerDefaultSec),
        recalculateTargets,
      });
      setForm(updated);
      await onProfileUpdated(updated);
      notify('success', recalculateTargets ? 'Targets recalculated using Mifflin-St Jeor!' : 'Profile & targets saved.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = async () => {
    try {
      const res = await api.resetDemo();
      await onProfileUpdated(profile);
      notify('success', res.message);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to reset demo data');
    }
  };

  const handleClearAll = async () => {
    try {
      const res = await api.clearAll();
      await onProfileUpdated(profile);
      notify('success', res.message);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to clear data');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
          Configuration
        </p>
        <h1 className="mt-0.5 text-2xl font-extrabold sm:text-3xl">Goals & Settings</h1>
      </div>

      {/* Athlete Profile & TDEE Calculator */}
      <section className="card p-5" aria-label="Athlete profile">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Athlete Profile</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Used to estimate BMR/TDEE via the Mifflin-St Jeor equation.
            </p>
          </div>
          {profile.tdee && (
            <div className="flex gap-2 text-xs">
              <span className="tabular rounded-lg px-2.5 py-1 font-semibold" style={{ backgroundColor: 'var(--surface-muted)' }}>
                BMR: {profile.bmr} kcal
              </span>
              <span className="tabular rounded-lg px-2.5 py-1 font-semibold" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}>
                TDEE: {profile.tdee} kcal
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Name
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Age
            <input
              type="number"
              min={13}
              max={110}
              value={form.age}
              onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
              className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Sex
            <select
              value={form.sex}
              onChange={(e) => setForm({ ...form, sex: e.target.value as Sex })}
              className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Height (cm)
            <input
              type="number"
              min={100}
              max={250}
              value={form.heightCm}
              onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })}
              className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Weight (kg)
            <input
              type="number"
              step="0.1"
              min={30}
              max={300}
              value={form.weightKg}
              onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })}
              className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Activity Level
            <select
              value={form.activityLevel}
              onChange={(e) => setForm({ ...form, activityLevel: e.target.value as ActivityLevel })}
              className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <option value="sedentary">Sedentary (desk job)</option>
              <option value="light">Light (1–3 sessions/wk)</option>
              <option value="moderate">Moderate (3–5 sessions/wk)</option>
              <option value="active">Active (6–7 sessions/wk)</option>
              <option value="athlete">Athlete (2x daily training)</option>
            </select>
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Primary Goal
            <select
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value as GoalType })}
              className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <option value="cut">Fat Loss (-450 kcal)</option>
              <option value="maintain">Maintain Weight</option>
              <option value="lean_bulk">Lean Bulk (+250 kcal)</option>
            </select>
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Weight Unit
            <select
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value as 'kg' | 'lb' })}
              className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <option value="kg">Kilograms (kg)</option>
              <option value="lb">Pounds (lb)</option>
            </select>
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Default Rest Timer (sec)
            <input
              type="number"
              min={15}
              max={600}
              value={form.restTimerDefaultSec}
              onChange={(e) => setForm({ ...form, restTimerDefaultSec: Number(e.target.value) })}
              className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave(true)}
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition hover:border-[var(--accent)]"
            style={{ borderColor: 'var(--accent)', color: 'var(--accent)', backgroundColor: 'var(--accent-soft)' }}
          >
            <Calculator className="h-3.5 w-3.5" /> Auto-Calculate Recommended Macros
          </button>
        </div>
      </section>

      {/* Daily Targets Override */}
      <section className="card p-5" aria-label="Daily macro targets">
        <h2 className="mb-1 text-base font-bold">Daily Nutrition Targets</h2>
        <p className="mb-4 text-xs" style={{ color: 'var(--text-muted)' }}>
          Fine-tune your daily calorie, macro, fiber, and hydration targets manually.
        </p>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Calories (kcal)
            <input
              type="number"
              value={form.calorieTarget}
              onChange={(e) => setForm({ ...form, calorieTarget: Number(e.target.value) })}
              className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm font-bold outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--protein)' }}>
            Protein (g)
            <input
              type="number"
              value={form.proteinTarget}
              onChange={(e) => setForm({ ...form, proteinTarget: Number(e.target.value) })}
              className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm font-bold outline-none focus:border-[var(--protein)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--carbs)' }}>
            Carbs (g)
            <input
              type="number"
              value={form.carbsTarget}
              onChange={(e) => setForm({ ...form, carbsTarget: Number(e.target.value) })}
              className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm font-bold outline-none focus:border-[var(--carbs)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--fat)' }}>
            Fat (g)
            <input
              type="number"
              value={form.fatTarget}
              onChange={(e) => setForm({ ...form, fatTarget: Number(e.target.value) })}
              className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm font-bold outline-none focus:border-[var(--fat)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--fiber)' }}>
            Fiber (g)
            <input
              type="number"
              value={form.fiberTarget}
              onChange={(e) => setForm({ ...form, fiberTarget: Number(e.target.value) })}
              className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm font-bold outline-none focus:border-[var(--fiber)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
          <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Water (ml)
            <input
              type="number"
              step="100"
              value={form.waterTargetMl}
              onChange={(e) => setForm({ ...form, waterTargetMl: Number(e.target.value) })}
              className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm font-bold outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave(false)}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Save className="h-4 w-4" /> Save Changes
          </button>
        </div>
      </section>

      {/* Data Management */}
      <section className="card p-5" aria-label="Data management">
        <h2 className="mb-1 text-base font-bold">Data Management</h2>
        <p className="mb-4 text-xs" style={{ color: 'var(--text-muted)' }}>
          All data is stored locally in your SQLite database (<code className="rounded px-1 py-0.5 text-[11px]" style={{ backgroundColor: 'var(--surface-muted)' }}>data/forgefuel.db</code>).
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href="/api/data/export"
            download="forgefuel-export.json"
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition hover:bg-[var(--surface-hover)]"
            style={{ borderColor: 'var(--border)' }}
          >
            <Download className="h-4 w-4" /> Export JSON Backup
          </a>
          <button
            type="button"
            onClick={() => void handleResetDemo()}
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition hover:bg-[var(--surface-hover)]"
            style={{ borderColor: 'var(--border)' }}
          >
            <RefreshCw className="h-4 w-4" /> Restore 14-Day Sample Data
          </button>
          <button
            type="button"
            onClick={() => void handleClearAll()}
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition hover:bg-[var(--fat-soft)]"
            style={{ borderColor: 'var(--fat)', color: 'var(--fat)' }}
          >
            <Trash2 className="h-4 w-4" /> Clear All Logs
          </button>
        </div>
      </section>
    </div>
  );
}
