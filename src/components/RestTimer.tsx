import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';

export function RestTimer({ defaultSeconds = 90 }: { defaultSeconds?: number }) {
  const [selected, setSelected] = useState(defaultSeconds);
  const [secondsLeft, setSecondsLeft] = useState(defaultSeconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    setSelected(defaultSeconds);
    if (!running) setSecondsLeft(defaultSeconds);
  }, [defaultSeconds]);

  useEffect(() => {
    if (!running) return;
    if (secondsLeft <= 0) {
      setRunning(false);
      return;
    }
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, secondsLeft]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const pct = selected > 0 ? Math.max(0, Math.min(100, (secondsLeft / selected) * 100)) : 0;

  const choose = (sec: number) => {
    setSelected(sec);
    setSecondsLeft(sec);
    setRunning(true);
  };

  return (
    <div className="card p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{
              backgroundColor: secondsLeft === 0 ? 'var(--fat-soft)' : 'var(--accent-soft)',
              color: secondsLeft === 0 ? 'var(--fat)' : 'var(--accent)',
            }}
          >
            <Timer className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
              Rest Timer
            </p>
            <p
              className="tabular text-xl font-extrabold leading-none"
              style={{ color: secondsLeft === 0 ? 'var(--fat)' : 'var(--text)' }}
              aria-live="polite"
            >
              {mm}:{ss}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[60, 90, 120, 180].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => choose(sec)}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold transition"
              style={{
                backgroundColor: selected === sec ? 'var(--accent-soft)' : 'var(--surface-muted)',
                color: selected === sec ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {sec >= 60 && sec % 60 === 0 ? `${sec / 60}m` : `${sec}s`}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              if (secondsLeft === 0) setSecondsLeft(selected);
              setRunning((r) => !r);
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white transition"
            style={{ backgroundColor: 'var(--accent)' }}
            aria-label={running ? 'Pause rest timer' : 'Start rest timer'}
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(selected);
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-[var(--surface-muted)]"
            aria-label="Reset rest timer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-muted)' }}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            backgroundColor: secondsLeft === 0 ? 'var(--fat)' : 'var(--accent)',
          }}
        />
      </div>
    </div>
  );
}
