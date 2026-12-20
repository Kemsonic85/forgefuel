import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Dumbbell, Flame, Scale, TrendingUp, Utensils } from 'lucide-react';
import { api } from '../lib/api';
import type { AnalyticsData, WeightUnit } from '../types';
import { displayWeight, formatVolume } from '../lib/format';

const MUSCLE_COLORS = ['#0f766e', '#0284c7', '#d97706', '#e11d48', '#7c3aed', '#059669', '#64748b'];

export function ProgressPage({
  unit,
  notify,
}: {
  unit: WeightUnit;
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [range, setRange] = useState(14);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedLift, setSelectedLift] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getAnalytics(range)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        if (res.strengthProgression.length > 0 && !selectedLift) {
          setSelectedLift(res.strengthProgression[0].exerciseId);
        }
      })
      .catch((err) => {
        if (!cancelled) notify('error', err instanceof Error ? err.message : 'Failed to load analytics');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range]);

  if (loading && !data) {
    return (
      <div className="py-20 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        Loading progress analytics...
      </div>
    );
  }

  if (!data) return null;

  const macroPie = [
    { name: 'Protein', value: Math.round(data.summary.avg.protein * 4), color: 'var(--protein)', grams: data.summary.avg.protein },
    { name: 'Carbs', value: Math.round(data.summary.avg.carbs * 4), color: 'var(--carbs)', grams: data.summary.avg.carbs },
    { name: 'Fat', value: Math.round(data.summary.avg.fat * 9), color: 'var(--fat)', grams: data.summary.avg.fat },
  ].filter((m) => m.value > 0);

  const activeLift =
    data.strengthProgression.find((l) => l.exerciseId === selectedLift) ?? data.strengthProgression[0] ?? null;

  const liftPoints =
    activeLift?.points.map((p) => ({
      ...p,
      maxWeightDisplay: displayWeight(p.maxWeight, unit),
      e1rmDisplay: displayWeight(p.e1rm, unit),
    })) ?? [];

  const weightPoints = data.weightTrend.map((w) => ({
    label: w.date.slice(5),
    weight: displayWeight(w.weightKg, unit),
  }));

  const tooltipStyle = {
    backgroundColor: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: '0.75rem',
    color: 'var(--text)',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            Insights & Trends
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold sm:text-3xl">Progress Analytics</h1>
        </div>
        <div
          className="flex w-fit rounded-xl border p-1"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          {[7, 14, 30].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className="rounded-lg px-3.5 py-1.5 text-xs font-bold transition"
              style={{
                backgroundColor: range === r ? 'var(--accent)' : 'transparent',
                color: range === r ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {r}d
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard icon={Flame} label="Avg Calories" value={`${data.summary.avg.calories.toLocaleString()}`} sub={`Target ${data.targets.calories.toLocaleString()} kcal`} color="var(--accent)" />
        <KpiCard icon={Utensils} label="Avg Protein" value={`${Math.round(data.summary.avg.protein)}g`} sub={`Target ${data.targets.protein}g / day`} color="var(--protein)" />
        <KpiCard icon={Dumbbell} label="Workouts" value={`${data.summary.totalWorkouts}`} sub={`In last ${range} days`} color="var(--carbs)" />
        <KpiCard icon={TrendingUp} label="Total Volume" value={formatVolume(data.summary.totalVolumeKg, unit)} sub={`${data.summary.loggedDays} nutrition days`} color="var(--fiber)" />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Calories vs Target */}
        <section className="card p-5 lg:col-span-8" aria-label="Daily calories chart">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">Calories vs Target</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Daily intake compared with your {data.targets.calories.toLocaleString()} kcal target
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.daily} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <ReferenceLine y={data.targets.calories} stroke="var(--fat)" strokeDasharray="4 4" strokeWidth={1.5} />
                <Bar dataKey="calories" name="Calories" radius={[6, 6, 0, 0]} fill="var(--accent)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Average Macro Split Donut */}
        <section className="card flex flex-col justify-between p-5 lg:col-span-4" aria-label="Macro split">
          <div>
            <h2 className="text-base font-bold">Average Macro Split</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Share of calories across logged days
            </p>
          </div>
          {macroPie.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-12 text-xs" style={{ color: 'var(--text-muted)' }}>
              Log meals to view your macro split.
            </div>
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={macroPie} dataKey="value" nameKey="name" innerRadius={48} outerRadius={70} paddingAngle={3}>
                      {macroPie.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(val: number) => `${val} kcal`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5">
                {macroPie.map((m) => (
                  <div key={m.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-semibold">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                      {m.name}
                    </span>
                    <span className="tabular font-bold">{Math.round(m.grams)}g avg</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Strength Progression */}
        <section className="card p-5 lg:col-span-7" aria-label="Strength progression">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Strength Progression</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Estimated 1RM (Epley formula) & max weight in {unit}
              </p>
            </div>
            {data.strengthProgression.length > 0 && (
              <select
                value={activeLift?.exerciseId ?? ''}
                onChange={(e) => setSelectedLift(e.target.value)}
                aria-label="Select exercise for strength chart"
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                {data.strengthProgression.map((l) => (
                  <option key={l.exerciseId} value={l.exerciseId}>
                    {l.exerciseName}
                  </option>
                ))}
              </select>
            )}
          </div>
          {liftPoints.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Log the same lift twice to plot strength progression.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={liftPoints} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={['dataMin - 5', 'dataMax + 5']} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="e1rmDisplay" name={`Est 1RM (${unit})`} stroke="var(--accent)" strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="maxWeightDisplay" name={`Top Weight (${unit})`} stroke="var(--protein)" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Muscle Group Distribution */}
        <section className="card p-5 lg:col-span-5" aria-label="Muscle group distribution">
          <div className="mb-4">
            <h2 className="text-base font-bold">Volume by Muscle Group</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Completed sets across the last {range} days
            </p>
          </div>
          {data.muscleDistribution.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Complete a workout to view set distribution.
            </div>
          ) : (
            <div className="space-y-3">
              {data.muscleDistribution.map((m, idx) => {
                const maxSets = Math.max(...data.muscleDistribution.map((x) => x.sets), 1);
                const pct = Math.round((m.sets / maxSets) * 100);
                return (
                  <div key={m.muscleGroup} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold">{m.muscleGroup}</span>
                      <span className="tabular font-bold" style={{ color: 'var(--text-secondary)' }}>
                        {m.sets} sets
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-muted)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: MUSCLE_COLORS[idx % MUSCLE_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Bodyweight Trend */}
        <section className="card p-5 lg:col-span-12" aria-label="Body weight trend">
          <div className="mb-4 flex items-center gap-2">
            <Scale className="h-4.5 w-4.5" style={{ color: 'var(--accent)' }} />
            <div>
              <h2 className="text-base font-bold">Body Weight Trend ({unit})</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Pair weight trend with calorie adherence for steady progress
              </p>
            </div>
          </div>
          {weightPoints.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
              No weight check-ins in this window yet.
            </div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightPoints} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="weight" name={`Weight (${unit})`} stroke="var(--protein)" strokeWidth={2.5} dot={{ r: 3.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
}: {
  icon: typeof Flame;
  label: string;
  value: string;
  sub: string;
  color: string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          {label}
        </span>
        <Icon className="h-4 w-4" style={{ color }} />
      </div>
      <p className="tabular mt-2 text-2xl font-extrabold tracking-tight">{value}</p>
      <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
        {sub}
      </p>
    </div>
  );
}
