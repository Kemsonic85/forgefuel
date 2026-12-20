import { useState } from 'react';
import {
  Droplets,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Sparkles,
  Trash2,
  Trophy,
  Utensils,
  ArrowRight,
  Check,
} from 'lucide-react';
import type { DashboardData, MealType, PageId, WeightUnit } from '../types';
import { MacroBar, MacroRing } from '../components/MacroRing';
import {
  displayWeight,
  formatDateHeading,
  formatShortDay,
  formatVolume,
  mealTypeLabel,
  toKg,
} from '../lib/format';

const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export function DashboardPage({
  data,
  unit,
  onNavigate,
  onOpenFoodWithMealType,
  onAddWater,
  onDeleteMeal,
  onLogWeight,
  onQuickParseSubmit,
}: {
  data: DashboardData;
  unit: WeightUnit;
  onNavigate: (page: PageId) => void;
  onOpenFoodWithMealType: (type: MealType) => void;
  onAddWater: (deltaMl: number) => Promise<void>;
  onDeleteMeal: (id: string) => Promise<void>;
  onLogWeight: (weightKg: number) => Promise<void>;
  onQuickParseSubmit: (text: string) => void;
}) {
  const [quickMeal, setQuickMeal] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [savingWeight, setSavingWeight] = useState(false);

  const { profile, totals, waterMl, meals, workouts, weekActivity, recentWeights } = data;
  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, profile.waterTargetMl)) * 100));
  const latestWeight = recentWeights[recentWeights.length - 1];
  const prevWeight = recentWeights[recentWeights.length - 2];
  const weightDelta = latestWeight && prevWeight ? displayWeight(latestWeight.weightKg, unit) - displayWeight(prevWeight.weightKg, unit) : 0;

  const handleWeightSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(weightInput);
    if (!Number.isFinite(val) || val < 25 || val > 500) return;
    setSavingWeight(true);
    try {
      await onLogWeight(toKg(val, unit));
      setWeightInput('');
    } finally {
      setSavingWeight(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Natural Language Parse Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            {formatDateHeading(data.date)} Summary
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold sm:text-3xl">
            Hey {profile.name.split(' ')[0]}, fuel your session.
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('food')}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Sparkles className="h-4 w-4" />
            Log Meal (Auto Macros)
          </button>
          <button
            type="button"
            onClick={() => onNavigate('training')}
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:bg-[var(--surface-hover)]"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <Dumbbell className="h-4 w-4" style={{ color: 'var(--accent)' }} />
            Start Workout
          </button>
        </div>
      </div>

      {/* Inline Instant Macro Recognition Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!quickMeal.trim()) return;
          onQuickParseSubmit(quickMeal.trim());
          setQuickMeal('');
        }}
        className="card flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:p-3.5"
      >
        <div className="flex flex-1 items-center gap-2.5 px-1">
          <Sparkles className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <label htmlFor="quick-macro-input" className="sr-only">
            Describe a meal to recognize macros
          </label>
          <input
            id="quick-macro-input"
            type="text"
            value={quickMeal}
            onChange={(e) => setQuickMeal(e.target.value)}
            placeholder='Try: "200g chicken breast, 1 cup white rice, half avocado"...'
            className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-muted)]"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition hover:opacity-95"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          Recognize Macros
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </form>

      {/* Main Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Calories & Macros Card */}
        <section className="card p-5 lg:col-span-8" aria-label="Daily macro summary">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex flex-col items-center">
              <MacroRing
                consumed={totals.calories}
                target={profile.calorieTarget}
                burned={data.trainingCaloriesBurned}
              />
              <div className="mt-3 flex items-center gap-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Eaten </span>
                  <strong className="tabular font-bold" style={{ color: 'var(--text)' }}>
                    {totals.calories.toLocaleString()}
                  </strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Goal </span>
                  <strong className="tabular font-bold" style={{ color: 'var(--text)' }}>
                    {profile.calorieTarget.toLocaleString()}
                  </strong>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Daily Macros</h2>
                <span className="text-xs font-medium capitalize" style={{ color: 'var(--text-muted)' }}>
                  Goal: {profile.goal.replace('_', ' ')}
                </span>
              </div>
              <MacroBar label="Protein" value={totals.protein} target={profile.proteinTarget} color="var(--protein)" />
              <MacroBar label="Carbohydrates" value={totals.carbs} target={profile.carbsTarget} color="var(--carbs)" />
              <MacroBar label="Fat" value={totals.fat} target={profile.fatTarget} color="var(--fat)" />
              <MacroBar label="Fiber" value={totals.fiber} target={profile.fiberTarget} color="var(--fiber)" />
            </div>
          </div>
        </section>

        {/* Right Side Column: Training Pulse + Hydration + Weight */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          {/* Weekly Consistency Card */}
          <section className="card p-4" aria-label="Weekly consistency">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4" style={{ color: 'var(--carbs)' }} />
                <h2 className="text-sm font-bold">7-Day Consistency</h2>
              </div>
              <span className="tabular text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {data.workoutsThisWeek} workouts · {data.loggingStreak}d streak
              </span>
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1.5">
              {weekActivity.map((day) => {
                const isSelected = day.date === data.date;
                return (
                  <div
                    key={day.date}
                    className="flex flex-col items-center gap-1 rounded-xl border py-2"
                    style={{
                      borderColor: isSelected ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: day.trained ? 'var(--accent-soft)' : 'var(--bg)',
                    }}
                    title={`${day.date}: ${day.trained ? 'Trained' : 'Rest'}${day.loggedMeal ? ', Meals logged' : ''}`}
                  >
                    <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      {formatShortDay(day.date)}
                    </span>
                    {day.trained ? (
                      <Dumbbell className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                    ) : day.loggedMeal ? (
                      <Check className="h-3.5 w-3.5" style={{ color: 'var(--fiber)' }} />
                    ) : (
                      <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: 'var(--surface-muted)' }} />
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Hydration Card */}
          <section className="card p-4" aria-label="Hydration tracker">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4" style={{ color: 'var(--protein)' }} />
                <h2 className="text-sm font-bold">Hydration</h2>
              </div>
              <span className="tabular text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {(waterMl / 1000).toFixed(2)}L / {(profile.waterTargetMl / 1000).toFixed(1)}L
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-muted)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${waterPct}%`, backgroundColor: 'var(--protein)' }}
              />
            </div>
            <div className="mt-3 flex gap-2">
              {[250, 500].map((ml) => (
                <button
                  key={ml}
                  type="button"
                  onClick={() => onAddWater(ml)}
                  className="flex-1 rounded-lg border py-1.5 text-xs font-semibold transition hover:bg-[var(--surface-hover)]"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                >
                  +{ml}ml
                </button>
              ))}
              <button
                type="button"
                onClick={() => onAddWater(-250)}
                className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition hover:bg-[var(--surface-hover)]"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                aria-label="Remove 250ml water"
              >
                -250
              </button>
            </div>
          </section>

          {/* Weight Check-in Card */}
          <section className="card p-4" aria-label="Body weight check-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <h2 className="text-sm font-bold">Body Weight</h2>
              </div>
              {latestWeight && (
                <span className="tabular text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  <strong className="text-sm" style={{ color: 'var(--text)' }}>
                    {displayWeight(latestWeight.weightKg, unit)} {unit}
                  </strong>{' '}
                  {weightDelta !== 0 && (
                    <span style={{ color: weightDelta > 0 ? 'var(--carbs)' : 'var(--fiber)' }}>
                      ({weightDelta > 0 ? '+' : ''}
                      {weightDelta.toFixed(1)})
                    </span>
                  )}
                </span>
              )}
            </div>
            <form onSubmit={handleWeightSave} className="mt-2.5 flex gap-2">
              <label htmlFor="weight-checkin" className="sr-only">
                Log body weight in {unit}
              </label>
              <input
                id="weight-checkin"
                type="number"
                step="0.1"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder={`Log weight (${unit})`}
                className="tabular w-full rounded-lg border bg-transparent px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
                style={{ borderColor: 'var(--border)' }}
              />
              <button
                type="submit"
                disabled={savingWeight || !weightInput}
                className="rounded-lg px-3 py-1.5 text-xs font-bold text-white transition disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Save
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* Bottom Split: Today's Meals & Today's Training */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Meals List */}
        <section className="card p-5 lg:col-span-7" aria-label="Logged meals">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Utensils className="h-4.5 w-4.5" style={{ color: 'var(--accent)' }} />
              <h2 className="text-base font-bold">Meals</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('food')}
              className="text-xs font-semibold transition hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              Open Food Log
            </button>
          </div>

          <div className="space-y-3">
            {MEAL_ORDER.map((type) => {
              const bucket = meals.filter((m) => m.mealType === type);
              const bucketCal = bucket.reduce((s, m) => s + m.totals.calories, 0);
              return (
                <div
                  key={type}
                  className="rounded-xl border p-3"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">{mealTypeLabel(type)}</span>
                      {bucketCal > 0 && (
                        <span className="tabular text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                          {bucketCal} kcal
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenFoodWithMealType(type)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition hover:bg-[var(--surface)]"
                      style={{ color: 'var(--accent)' }}
                      aria-label={`Add ${mealTypeLabel(type)}`}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>

                  {bucket.length === 0 ? (
                    <p className="mt-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                      Nothing logged yet.
                    </p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {bucket.map((meal) => (
                        <div
                          key={meal.id}
                          className="flex items-start justify-between gap-3 rounded-lg border px-3 py-2"
                          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{meal.title}</p>
                            <p className="tabular mt-0.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                              <span style={{ color: 'var(--protein)' }}>P {Math.round(meal.totals.protein)}g</span> ·{' '}
                              <span style={{ color: 'var(--carbs)' }}>C {Math.round(meal.totals.carbs)}g</span> ·{' '}
                              <span style={{ color: 'var(--fat)' }}>F {Math.round(meal.totals.fat)}g</span>
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="tabular text-xs font-bold">{meal.totals.calories} kcal</span>
                            <button
                              type="button"
                              onClick={() => onDeleteMeal(meal.id)}
                              className="rounded p-1 opacity-55 transition hover:bg-[var(--fat-soft)] hover:text-[var(--fat)] hover:opacity-100"
                              aria-label={`Delete ${meal.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Training Summary Card */}
        <section className="card p-5 lg:col-span-5" aria-label="Training activity">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-4.5 w-4.5" style={{ color: 'var(--accent)' }} />
              <h2 className="text-base font-bold">Training</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('training')}
              className="text-xs font-semibold transition hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              Open Logger
            </button>
          </div>

          {workouts.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-10 text-center"
              style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg)' }}
            >
              <div
                className="flex h-11 w-11 items-center justify-center rounded-2xl"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                <Dumbbell className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-bold">No workout logged for {formatDateHeading(data.date)}</p>
              <p className="mt-1 max-w-xs text-xs" style={{ color: 'var(--text-muted)' }}>
                Pick a template (Push, Pull, Legs) or start a freestyle session with built-in PR tracking.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('training')}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition hover:opacity-95"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <Plus className="h-3.5 w-3.5" /> Start Session
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {workouts.map((w) => (
                <div
                  key={w.id}
                  className="rounded-xl border p-4"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold">{w.name}</h3>
                      <p className="tabular mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                        {w.durationMin} min · {w.totalSets} sets · {formatVolume(w.totalVolumeKg, unit)}
                      </p>
                    </div>
                    {w.prCount > 0 && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
                        style={{ backgroundColor: 'var(--carbs-soft)', color: 'var(--carbs)' }}
                      >
                        <Trophy className="h-3 w-3" /> {w.prCount} PR
                      </span>
                    )}
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {w.exercises.map((ex) => (
                      <div key={ex.exerciseId + ex.exerciseName} className="flex items-center justify-between text-xs">
                        <span className="truncate font-medium">{ex.exerciseName}</span>
                        <span className="tabular shrink-0" style={{ color: 'var(--text-secondary)' }}>
                          {ex.sets.length} sets
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
