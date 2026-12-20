import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { closeDb } from '../db.js';
import { createApp } from '../index.js';

process.env.FORGEFUEL_DB_PATH = ':memory:';

let server: http.Server;
let baseUrl: string;

before(async () => {
  const app = createApp();
  server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  closeDb();
});

async function apiJson(path: string, init?: RequestInit) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe('ForgeFuel API integration', () => {
  it('returns health check with seeded demo records', async () => {
    const { status, body } = await apiJson('/api/health');
    assert.equal(status, 200);
    assert.equal(body.status, 'ok');
    assert.ok(body.meals > 0);
    assert.ok(body.workouts > 0);
  });

  it('rejects empty macro parse input with 400', async () => {
    const { status } = await apiJson('/api/macros/parse', {
      method: 'POST',
      body: JSON.stringify({ text: '' }),
    });
    assert.equal(status, 400);
  });

  it('parses, logs, reads, and deletes a meal', async () => {
    const parse = await apiJson('/api/macros/parse', {
      method: 'POST',
      body: JSON.stringify({ text: '150g salmon, 1 sweet potato' }),
    });
    assert.equal(parse.status, 200);
    assert.equal(parse.body.items.length, 2);

    const created = await apiJson('/api/meals', {
      method: 'POST',
      body: JSON.stringify({
        date: '2026-12-20',
        mealType: 'dinner',
        title: 'Test Salmon Plate',
        items: parse.body.items,
      }),
    });
    assert.equal(created.status, 201);
    const mealId = created.body.id;
    assert.ok(created.body.totals.calories > 300);

    const list = await apiJson('/api/meals?date=2026-12-20');
    assert.equal(list.status, 200);
    assert.ok(list.body.meals.some((m: { id: string }) => m.id === mealId));

    const del = await apiJson(`/api/meals/${mealId}`, { method: 'DELETE' });
    assert.equal(del.status, 200);

    const delAgain = await apiJson(`/api/meals/${mealId}`, { method: 'DELETE' });
    assert.equal(delAgain.status, 404);
  });

  it('logs a workout and detects a new PR', async () => {
    const created = await apiJson('/api/workouts', {
      method: 'POST',
      body: JSON.stringify({
        date: '2026-12-20',
        name: 'PR Bench Session',
        durationMin: 40,
        exercises: [
          {
            exerciseId: 'ex-bench-press',
            exerciseName: 'Barbell Bench Press',
            muscleGroup: 'Chest',
            isCardio: false,
            sets: [
              { setNumber: 1, setType: 'working', weightKg: 100, reps: 8, completed: true },
            ],
          },
        ],
      }),
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.prCount, 1);
    assert.equal(created.body.totalVolumeKg, 800);
    assert.equal(created.body.exercises[0].sets[0].isPr, true);

    const del = await apiJson(`/api/workouts/${created.body.id}`, { method: 'DELETE' });
    assert.equal(del.status, 200);
  });

  it('recalculates profile targets with Mifflin-St Jeor', async () => {
    const { status, body } = await apiJson('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({ goal: 'cut', weightKg: 80, recalculateTargets: true }),
    });
    assert.equal(status, 200);
    assert.equal(body.goal, 'cut');
    assert.ok(body.calorieTarget < body.tdee);
    assert.ok(body.proteinTarget >= 160);
  });

  it('updates hydration and returns analytics', async () => {
    const w = await apiJson('/api/water', {
      method: 'POST',
      body: JSON.stringify({ date: '2026-12-20', amountMl: 500 }),
    });
    assert.equal(w.status, 200);
    assert.equal(w.body.amountMl, 500);

    const analytics = await apiJson('/api/analytics?range=14');
    assert.equal(analytics.status, 200);
    assert.equal(analytics.body.daily.length, 14);
    assert.ok(analytics.body.strengthProgression.length > 0);
  });
});
