export function MacroRing({
  consumed,
  target,
  size = 168,
  stroke = 13,
  burned = 0,
}: {
  consumed: number;
  target: number;
  size?: number;
  stroke?: number;
  burned?: number;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = target > 0 ? Math.min(1, consumed / target) : 0;
  const remaining = Math.round(target - consumed);
  const isOver = remaining < 0;
  const offset = circumference * (1 - pct);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--surface-muted)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isOver ? 'var(--fat)' : 'var(--accent)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 450ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="tabular text-3xl font-extrabold leading-none tracking-tight">
          {Math.abs(remaining).toLocaleString()}
        </span>
        <span className="mt-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          {isOver ? 'kcal over' : 'kcal left'}
        </span>
        {burned > 0 && (
          <span
            className="mt-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            +{burned} active
          </span>
        )}
      </div>
    </div>
  );
}

export function MacroBar({
  label,
  value,
  target,
  color,
  unit = 'g',
}: {
  label: string;
  value: number;
  target: number;
  color: string;
  unit?: string;
}) {
  const pct = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;
  const over = value > target && target > 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold" style={{ color: 'var(--text)' }}>
          {label}
        </span>
        <span className="tabular text-xs font-medium" style={{ color: over ? 'var(--fat)' : 'var(--text-secondary)' }}>
          <strong className="text-sm" style={{ color: over ? 'var(--fat)' : 'var(--text)' }}>
            {Math.round(value)}
          </strong>{' '}
          / {Math.round(target)}
          {unit}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-muted)' }}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            backgroundColor: over ? 'var(--fat)' : color,
          }}
        />
      </div>
    </div>
  );
}
