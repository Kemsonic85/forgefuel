import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Dumbbell,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  Exercise,
  Profile,
  WeightUnit,
  Workout,
  WorkoutExercise,
  WorkoutSet,
  WorkoutTemplate,
} from '../types';
import { displayWeight, formatDateHeading, formatVolume, toKg } from '../lib/format';
import { Modal } from '../components/Modal';
import { RestTimer } from '../components/RestTimer';

const MUSCLE_GROUPS = ['All', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio'];

export function TrainingPage({
  date,
  profile,
  unit,
  onRefreshDashboard,
  notify,
}: {
  date: string;
  profile: Profile;
  unit: WeightUnit;
  onRefreshDashboard: () => Promise<void>;
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [history, setHistory] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);

  // Active workout state
  const [active, setActive] = useState<{
    name: string;
    templateId: string | null;
    startedAt: number;
    notes: string;
    exercises: WorkoutExercise[];
  } | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [saving, setSaving] = useState(false);

  // Exercise picker modal
  const [pickerOpen, setPickerOpen] = useState(false);
  const [exQuery, setExQuery] = useState('');
  const [exGroup, setExGroup] = useState('All');
  const [newExOpen, setNewExOpen] = useState(false);
  const [newExForm, setNewExForm] = useState({
    name: '',
    muscleGroup: 'Chest',
    equipment: 'Dumbbell',
    isCardio: false,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [exRes, tplRes, wkRes] = await Promise.all([
        api.getExercises(),
        api.getTemplates(),
        api.getWorkouts(25),
      ]);
      setExercises(exRes.items);
      setTemplates(tplRes.items);
      setHistory(wkRes.items);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load training data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => {
    if (!active) {
      setElapsedSec(0);
      return;
    }
    const id = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - active.startedAt) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [active]);

  const exerciseMap = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  const startFromTemplate = (tpl: WorkoutTemplate) => {
    const built: WorkoutExercise[] = tpl.exercises.map((te) => {
      const meta = exerciseMap.get(te.exerciseId);
      const isCardio = Boolean(meta?.isCardio);
      const prevWeight = meta?.stats?.lastWeightKg ?? 0;
      const prevReps = meta?.stats?.lastReps ?? 10;
      return {
        exerciseId: te.exerciseId,
        exerciseName: te.exerciseName,
        muscleGroup: meta?.muscleGroup ?? 'Other',
        isCardio,
        sets: Array.from({ length: te.targetSets }, (_, i) => ({
          setNumber: i + 1,
          setType: 'working' as const,
          weightKg: isCardio ? 0 : prevWeight,
          reps: isCardio ? 0 : prevReps,
          rpe: 8,
          durationMin: isCardio ? 30 : null,
          distanceKm: isCardio ? 3 : null,
          completed: true,
        })),
      };
    });
    setActive({
      name: tpl.name,
      templateId: tpl.id,
      startedAt: Date.now(),
      notes: '',
      exercises: built,
    });
  };

  const startEmpty = () => {
    setActive({
      name: 'Freestyle Session',
      templateId: null,
      startedAt: Date.now(),
      notes: '',
      exercises: [],
    });
    setPickerOpen(true);
  };

  const repeatWorkout = (wk: Workout) => {
    setActive({
      name: wk.name,
      templateId: wk.templateId,
      startedAt: Date.now(),
      notes: '',
      exercises: wk.exercises.map((ex) => ({
        ...ex,
        sets: ex.sets.map((s, idx) => ({
          setNumber: idx + 1,
          setType: s.setType,
          weightKg: s.weightKg,
          reps: s.reps,
          rpe: s.rpe,
          durationMin: s.durationMin,
          distanceKm: s.distanceKm,
          completed: true,
        })),
      })),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addExerciseToActive = (ex: Exercise) => {
    if (!active) return;
    const prevWeight = ex.stats?.lastWeightKg ?? (ex.isCardio ? 0 : 20);
    const prevReps = ex.stats?.lastReps ?? (ex.isCardio ? 0 : 10);
    const initialSets: WorkoutSet[] = ex.isCardio
      ? [{ setNumber: 1, setType: 'working', weightKg: 0, reps: 0, rpe: null, durationMin: 25, distanceKm: 3, completed: true }]
      : [1, 2, 3].map((n) => ({
          setNumber: n,
          setType: 'working',
          weightKg: prevWeight,
          reps: prevReps,
          rpe: 8,
          durationMin: null,
          distanceKm: null,
          completed: true,
        }));
    setActive({
      ...active,
      exercises: [
        ...active.exercises,
        {
          exerciseId: ex.id,
          exerciseName: ex.name,
          muscleGroup: ex.muscleGroup,
          isCardio: ex.isCardio,
          sets: initialSets,
        },
      ],
    });
    setPickerOpen(false);
  };

  const updateSet = (exIdx: number, setIdx: number, patch: Partial<WorkoutSet>) => {
    if (!active) return;
    setActive({
      ...active,
      exercises: active.exercises.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, j) => (j !== setIdx ? s : { ...s, ...patch })),
            }
      ),
    });
  };

  const addSetRow = (exIdx: number) => {
    if (!active) return;
    const ex = active.exercises[exIdx];
    const last = ex.sets[ex.sets.length - 1];
    const nextSet: WorkoutSet = last
      ? { ...last, setNumber: ex.sets.length + 1, completed: true }
      : { setNumber: 1, setType: 'working', weightKg: 20, reps: 10, rpe: 8, durationMin: null, distanceKm: null, completed: true };
    setActive({
      ...active,
      exercises: active.exercises.map((e, i) => (i === exIdx ? { ...e, sets: [...e.sets, nextSet] } : e)),
    });
  };

  const removeSetRow = (exIdx: number, setIdx: number) => {
    if (!active) return;
    setActive({
      ...active,
      exercises: active.exercises.map((ex, i) => {
        if (i !== exIdx) return ex;
        const filtered = ex.sets.filter((_, j) => j !== setIdx).map((s, j) => ({ ...s, setNumber: j + 1 }));
        return { ...ex, sets: filtered };
      }),
    });
  };

  const handleFinishWorkout = async () => {
    if (!active || active.exercises.length === 0) return;
    setSaving(true);
    try {
      const durationMin = Math.max(10, Math.round(elapsedSec / 60) || 45);
      const saved = await api.createWorkout({
        date,
        name: active.name.trim() || 'Workout',
        templateId: active.templateId,
        durationMin,
        notes: active.notes.trim() || null,
        exercises: active.exercises.filter((e) => e.sets.length > 0),
      });
      setActive(null);
      await Promise.all([loadAll(), onRefreshDashboard()]);
      notify(
        'success',
        saved.prCount > 0
          ? `Workout saved! ${saved.prCount} new PR${saved.prCount > 1 ? 's' : ''} hit!`
          : `Workout saved (${formatVolume(saved.totalVolumeKg, unit)})`
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save workout');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWorkout = async (id: string, name: string) => {
    try {
      await api.deleteWorkout(id);
      await Promise.all([loadAll(), onRefreshDashboard()]);
      notify('success', `Deleted "${name}"`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete workout');
    }
  };

  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExForm.name.trim()) return;
    try {
      const created = await api.createExercise(newExForm);
      setExercises((prev) => [...prev, created]);
      setNewExOpen(false);
      setNewExForm({ name: '', muscleGroup: 'Chest', equipment: 'Dumbbell', isCardio: false });
      if (active) addExerciseToActive(created);
      notify('success', `Created exercise "${created.name}"`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to create exercise');
    }
  };

  const filteredExercises = useMemo(() => {
    const q = exQuery.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (exGroup !== 'All' && ex.muscleGroup !== exGroup) return false;
      if (q && !ex.name.toLowerCase().includes(q) && !ex.equipment.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [exercises, exQuery, exGroup]);

  const activeVolumeKg = useMemo(() => {
    if (!active) return 0;
    return active.exercises.reduce(
      (sum, ex) =>
        ex.isCardio
          ? sum
          : sum + ex.sets.filter((s) => s.completed).reduce((ss, s) => ss + s.weightKg * s.reps, 0),
      0
    );
  }, [active]);

  const formatElapsed = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        Loading training workspace...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            {formatDateHeading(date)} Training
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold sm:text-3xl">Workout Tracker</h1>
        </div>
        {!active && (
          <button
            type="button"
            onClick={startEmpty}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <Plus className="h-4 w-4" /> Start Empty Workout
          </button>
        )}
      </div>

      {/* Active Workout Session */}
      {active ? (
        <section className="space-y-4" aria-label="Active workout session">
          <div className="card border-2 p-4 sm:p-5" style={{ borderColor: 'var(--accent)' }}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <label htmlFor="active-wk-name" className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--accent)' }}>
                  Active Session · {formatDateHeading(date)}
                </label>
                <input
                  id="active-wk-name"
                  type="text"
                  value={active.name}
                  onChange={(e) => setActive({ ...active, name: e.target.value })}
                  className="mt-0.5 block w-full bg-transparent text-xl font-extrabold outline-none"
                />
                <div className="mt-1 flex flex-wrap items-center gap-4 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  <span className="tabular inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} /> {formatElapsed(elapsedSec)}
                  </span>
                  <span className="tabular">Volume: {formatVolume(activeVolumeKg, unit)}</span>
                  <span className="tabular">{active.exercises.reduce((s, e) => s + e.sets.filter((x) => x.completed).length, 0)} sets done</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="rounded-xl border px-3.5 py-2 text-xs font-semibold transition hover:bg-[var(--fat-soft)] hover:text-[var(--fat)]"
                  style={{ borderColor: 'var(--border)' }}
                >
                  Discard
                </button>
                <button
                  type="button"
                  disabled={saving || active.exercises.length === 0}
                  onClick={() => void handleFinishWorkout()}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <Check className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Finish & Save'}
                </button>
              </div>
            </div>
          </div>

          <RestTimer defaultSeconds={profile.restTimerDefaultSec} />

          {/* Exercise Cards */}
          <div className="space-y-4">
            {active.exercises.map((ex, exIdx) => {
              const meta = exerciseMap.get(ex.exerciseId);
              return (
                <div key={`${ex.exerciseId}-${exIdx}`} className="card p-4 sm:p-5">
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold">{ex.exerciseName}</h3>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                          style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
                        >
                          {ex.muscleGroup}
                        </span>
                      </div>
                      {meta?.stats && !ex.isCardio && (
                        <p className="tabular mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                          Last best: {displayWeight(meta.stats.lastWeightKg, unit)} {unit} × {meta.stats.lastReps} · Est 1RM:{' '}
                          {displayWeight(meta.stats.bestE1rm, unit)} {unit}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setActive({ ...active, exercises: active.exercises.filter((_, idx) => idx !== exIdx) })
                      }
                      className="rounded-lg p-1.5 opacity-60 hover:bg-[var(--fat-soft)] hover:text-[var(--fat)] hover:opacity-100"
                      aria-label={`Remove ${ex.exerciseName}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {ex.isCardio ? (
                    <div className="space-y-2">
                      {ex.sets.map((s, sIdx) => (
                        <div key={sIdx} className="flex flex-wrap items-center gap-3 rounded-xl border p-2.5" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
                          <span className="tabular w-6 text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                            #{s.setNumber}
                          </span>
                          <label className="flex items-center gap-1.5 text-xs font-semibold">
                            Min
                            <input
                              type="number"
                              min={0}
                              value={s.durationMin ?? 0}
                              onChange={(e) => updateSet(exIdx, sIdx, { durationMin: Number(e.target.value) })}
                              className="tabular w-20 rounded-lg border px-2 py-1 text-sm font-bold outline-none focus:border-[var(--accent)]"
                              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                            />
                          </label>
                          <label className="flex items-center gap-1.5 text-xs font-semibold">
                            km
                            <input
                              type="number"
                              min={0}
                              step="0.1"
                              value={s.distanceKm ?? 0}
                              onChange={(e) => updateSet(exIdx, sIdx, { distanceKm: Number(e.target.value) })}
                              className="tabular w-20 rounded-lg border px-2 py-1 text-sm font-bold outline-none focus:border-[var(--accent)]"
                              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                            />
                          </label>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="grid grid-cols-[36px_54px_1fr_1fr_56px_38px_32px] items-center gap-2 px-1 text-[10px] font-bold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                        <span>Set</span>
                        <span>Type</span>
                        <span>{unit.toUpperCase()}</span>
                        <span>Reps</span>
                        <span>RPE</span>
                        <span className="text-center">Done</span>
                        <span />
                      </div>
                      {ex.sets.map((s, sIdx) => (
                        <div
                          key={sIdx}
                          className="grid grid-cols-[36px_54px_1fr_1fr_56px_38px_32px] items-center gap-2 rounded-xl border px-2 py-1.5"
                          style={{
                            borderColor: s.completed ? 'var(--accent)' : 'var(--border)',
                            backgroundColor: s.completed ? 'var(--accent-soft)' : 'var(--bg)',
                          }}
                        >
                          <span className="tabular text-xs font-bold">{s.setNumber}</span>
                          <select
                            aria-label={`Set ${s.setNumber} type`}
                            value={s.setType}
                            onChange={(e) =>
                              updateSet(exIdx, sIdx, { setType: e.target.value as WorkoutSet['setType'] })
                            }
                            className="rounded-md border px-1 py-1 text-[11px] font-semibold outline-none"
                            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                          >
                            <option value="working">Work</option>
                            <option value="warmup">Warm</option>
                            <option value="drop">Drop</option>
                            <option value="failure">Fail</option>
                          </select>
                          <input
                            type="number"
                            min={0}
                            step="0.5"
                            aria-label={`Set ${s.setNumber} weight in ${unit}`}
                            value={displayWeight(s.weightKg, unit)}
                            onChange={(e) => updateSet(exIdx, sIdx, { weightKg: toKg(Number(e.target.value), unit) })}
                            className="tabular w-full rounded-lg border px-2 py-1.5 text-sm font-bold outline-none focus:border-[var(--accent)]"
                            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                          />
                          <input
                            type="number"
                            min={0}
                            aria-label={`Set ${s.setNumber} reps`}
                            value={s.reps}
                            onChange={(e) => updateSet(exIdx, sIdx, { reps: Number(e.target.value) })}
                            className="tabular w-full rounded-lg border px-2 py-1.5 text-sm font-bold outline-none focus:border-[var(--accent)]"
                            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                          />
                          <input
                            type="number"
                            min={1}
                            max={10}
                            step="0.5"
                            aria-label={`Set ${s.setNumber} RPE`}
                            value={s.rpe ?? ''}
                            onChange={(e) => updateSet(exIdx, sIdx, { rpe: e.target.value ? Number(e.target.value) : null })}
                            className="tabular w-full rounded-lg border px-1.5 py-1.5 text-xs font-semibold outline-none focus:border-[var(--accent)]"
                            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                            placeholder="8"
                          />
                          <button
                            type="button"
                            onClick={() => updateSet(exIdx, sIdx, { completed: !s.completed })}
                            className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg border transition"
                            style={{
                              backgroundColor: s.completed ? 'var(--accent)' : 'var(--surface)',
                              borderColor: s.completed ? 'var(--accent)' : 'var(--border-strong)',
                              color: s.completed ? '#fff' : 'transparent',
                            }}
                            aria-label={s.completed ? 'Mark set incomplete' : 'Mark set complete'}
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSetRow(exIdx, sIdx)}
                            className="rounded p-1 opacity-50 hover:text-[var(--fat)] hover:opacity-100"
                            aria-label="Remove set"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => addSetRow(exIdx)}
                    className="mt-3 w-full rounded-xl border border-dashed py-1.5 text-xs font-semibold transition hover:border-[var(--accent)]"
                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                  >
                    + Add Set
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed py-4 text-sm font-bold transition hover:border-[var(--accent)]"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--surface)', color: 'var(--accent)' }}
          >
            <Plus className="h-4 w-4" /> Add Exercise
          </button>

          <div className="card p-4">
            <label htmlFor="wk-notes" className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Session Notes (optional)
            </label>
            <textarea
              id="wk-notes"
              rows={2}
              value={active.notes}
              onChange={(e) => setActive({ ...active, notes: e.target.value })}
              placeholder="Sleep quality, pump, grip notes, pain cues..."
              className="mt-1.5 w-full resize-none rounded-xl border bg-transparent p-2.5 text-sm outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </div>
        </section>
      ) : (
        /* Templates Grid */
        <section className="space-y-3" aria-label="Workout templates">
          <h2 className="text-base font-bold">Quick-Start Templates</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((tpl) => (
              <div key={tpl.id} className="card flex flex-col justify-between p-4 transition hover:border-[var(--accent)]">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold">{tpl.name}</h3>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                    >
                      {tpl.category}
                    </span>
                  </div>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {tpl.description}
                  </p>
                  <p className="mt-2.5 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    {tpl.exercises.map((e) => e.exerciseName).join(' · ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startFromTemplate(tpl)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-white transition hover:opacity-95"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <Play className="h-3.5 w-3.5" /> Start Template
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Workout History */}
      <section className="space-y-3" aria-label="Recent workouts">
        <h2 className="text-base font-bold">Workout History</h2>
        {history.length === 0 ? (
          <div className="card p-8 text-center">
            <Dumbbell className="mx-auto h-7 w-7 opacity-40" />
            <p className="mt-2 text-sm font-bold">No workouts logged yet</p>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Choose a template above to log your first session and start tracking PRs.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {history.map((w) => (
              <div key={w.id} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                      {formatDateHeading(w.date)} · {w.date}
                    </p>
                    <h3 className="mt-0.5 text-base font-bold">{w.name}</h3>
                    <p className="tabular mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {w.durationMin} min · {w.totalSets} sets · {formatVolume(w.totalVolumeKg, unit)} · ~{w.caloriesBurned} kcal
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {w.prCount > 0 && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
                        style={{ backgroundColor: 'var(--carbs-soft)', color: 'var(--carbs)' }}
                      >
                        <Trophy className="h-3 w-3" /> {w.prCount} PR
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => repeatWorkout(w)}
                      className="rounded-lg p-1.5 opacity-65 transition hover:bg-[var(--surface-muted)] hover:opacity-100"
                      title="Repeat workout"
                      aria-label={`Repeat ${w.name}`}
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteWorkout(w.id, w.name)}
                      className="rounded-lg p-1.5 opacity-55 transition hover:bg-[var(--fat-soft)] hover:text-[var(--fat)] hover:opacity-100"
                      aria-label={`Delete ${w.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 space-y-1 border-t pt-2.5" style={{ borderColor: 'var(--border)' }}>
                  {w.exercises.map((ex, i) => {
                    const topSet = ex.sets.reduce(
                      (best, s) => (s.weightKg * s.reps > best.weightKg * best.reps ? s : best),
                      ex.sets[0]
                    );
                    const hasPr = ex.sets.some((s) => s.isPr);
                    return (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <span className="truncate font-medium">
                          {ex.sets.length}× {ex.exerciseName}{' '}
                          {hasPr && (
                            <span className="font-bold" style={{ color: 'var(--carbs)' }}>
                              PR
                            </span>
                          )}
                        </span>
                        <span className="tabular shrink-0" style={{ color: 'var(--text-muted)' }}>
                          {ex.isCardio
                            ? `${topSet?.durationMin ?? 0} min`
                            : `${displayWeight(topSet?.weightKg ?? 0, unit)} ${unit} × ${topSet?.reps ?? 0}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Exercise Picker Modal */}
      <Modal open={pickerOpen} title="Add Exercise" onClose={() => setPickerOpen(false)} wide>
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={exQuery}
                onChange={(e) => setExQuery(e.target.value)}
                placeholder="Search bench, squat, curl..."
                className="w-full rounded-xl border bg-transparent py-2 pl-9 pr-3 text-sm outline-none focus:border-[var(--accent)]"
                style={{ borderColor: 'var(--border)' }}
              />
            </div>
            <button
              type="button"
              onClick={() => setNewExOpen(true)}
              className="rounded-xl border px-3 py-2 text-xs font-bold"
              style={{ borderColor: 'var(--border)', color: 'var(--accent)' }}
            >
              + New
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MUSCLE_GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setExGroup(g)}
                className="rounded-full px-3 py-1 text-xs font-semibold transition"
                style={{
                  backgroundColor: exGroup === g ? 'var(--accent)' : 'var(--surface-muted)',
                  color: exGroup === g ? '#fff' : 'var(--text-secondary)',
                }}
              >
                {g}
              </button>
            ))}
          </div>
          <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
            {filteredExercises.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => addExerciseToActive(ex)}
                className="flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition hover:border-[var(--accent)]"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
              >
                <div>
                  <p className="text-sm font-bold">{ex.name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {ex.muscleGroup} · {ex.equipment}
                  </p>
                </div>
                <span className="text-xs font-bold" style={{ color: 'var(--accent)' }}>
                  Add +
                </span>
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* New Custom Exercise Modal */}
      <Modal open={newExOpen} title="Create Custom Exercise" onClose={() => setNewExOpen(false)}>
        <form onSubmit={handleCreateExercise} className="space-y-3">
          <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Exercise Name
            <input
              required
              type="text"
              value={newExForm.name}
              onChange={(e) => setNewExForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Pendulum Squat"
              className="mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Muscle Group
              <select
                value={newExForm.muscleGroup}
                onChange={(e) => setNewExForm((f) => ({ ...f, muscleGroup: e.target.value }))}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                {MUSCLE_GROUPS.filter((g) => g !== 'All').map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Equipment
              <select
                value={newExForm.equipment}
                onChange={(e) => setNewExForm((f) => ({ ...f, equipment: e.target.value }))}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                {['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Kettlebell', 'Other'].map((eq) => (
                  <option key={eq} value={eq}>
                    {eq}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={newExForm.isCardio}
              onChange={(e) => setNewExForm((f) => ({ ...f, isCardio: e.target.checked }))}
            />
            Track by duration & distance (cardio)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewExOpen(false)} className="rounded-xl px-4 py-2 text-xs font-semibold">
              Cancel
            </button>
            <button type="submit" className="rounded-xl px-5 py-2 text-xs font-bold text-white" style={{ backgroundColor: 'var(--accent)' }}>
              Create
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
