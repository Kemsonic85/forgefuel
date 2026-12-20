import { Router, Request, Response } from 'express';
import { z } from 'zod';
import {
  getDb,
  getCustomFoods,
  getProfile,
  newId,
  clearAllData,
  seedDemoData,
} from './db.js';
import { parseMealText } from './macroParser.js';
import { searchFoods } from './nutritionDb.js';
import {
  calculateRecommendedTargets,
  estimateOneRepMax,
  getTodayIso,
  roundMacro,
  shiftIsoDate,
} from './metrics.js';

export const apiRouter = Router();

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

function validDate(value: unknown): string {
  if (typeof value === 'string' && dateRegex.test(value)) return value;
  return getTodayIso();
}

function getMealsForDate(date: string) {
  const db = getDb();
  const mealRows = db
    .prepare('SELECT * FROM meals WHERE date = ? ORDER BY created_at ASC')
    .all(date) as Array<Record<string, unknown>>;

  const getItems = db.prepare('SELECT * FROM meal_items WHERE meal_id = ?');

  return mealRows.map((m) => {
    const items = (getItems.all(String(m.id)) as Array<Record<string, unknown>>).map((it) => ({
      id: String(it.id),
      mealId: String(it.meal_id),
      foodId: it.food_id ? String(it.food_id) : null,
      name: String(it.name),
      quantity: Number(it.quantity),
      unit: String(it.unit),
      grams: Number(it.grams),
      calories: Number(it.calories),
      protein: Number(it.protein),
      carbs: Number(it.carbs),
      fat: Number(it.fat),
      fiber: Number(it.fiber),
      per100g: it.per_100g_json ? JSON.parse(String(it.per_100g_json)) : null,
    }));

    const totals = items.reduce(
      (acc, it) => ({
        calories: Math.round(acc.calories + it.calories),
        protein: roundMacro(acc.protein + it.protein),
        carbs: roundMacro(acc.carbs + it.carbs),
        fat: roundMacro(acc.fat + it.fat),
        fiber: roundMacro(acc.fiber + it.fiber),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
    );

    return {
      id: String(m.id),
      date: String(m.date),
      mealType: String(m.meal_type),
      title: String(m.title),
      rawInput: m.raw_input ? String(m.raw_input) : null,
      notes: m.notes ? String(m.notes) : null,
      createdAt: String(m.created_at),
      items,
      totals,
    };
  });
}

function getWorkoutsWithDetails(limit = 30, dateFilter?: string) {
  const db = getDb();
  const workoutRows = dateFilter
    ? (db
        .prepare('SELECT * FROM workouts WHERE date = ? ORDER BY created_at DESC')
        .all(dateFilter) as Array<Record<string, unknown>>)
    : (db
        .prepare('SELECT * FROM workouts ORDER BY date DESC, created_at DESC LIMIT ?')
        .all(limit) as Array<Record<string, unknown>>);

  const getExercises = db.prepare('SELECT * FROM workout_exercises WHERE workout_id = ? ORDER BY sort_order ASC');
  const getSets = db.prepare('SELECT * FROM workout_sets WHERE workout_exercise_id = ? ORDER BY set_number ASC');

  return workoutRows.map((w) => {
    const exercises = (getExercises.all(String(w.id)) as Array<Record<string, unknown>>).map((we) => {
      const sets = (getSets.all(String(we.id)) as Array<Record<string, unknown>>).map((s) => ({
        id: String(s.id),
        setNumber: Number(s.set_number),
        setType: String(s.set_type),
        weightKg: Number(s.weight_kg),
        reps: Number(s.reps),
        rpe: s.rpe !== null ? Number(s.rpe) : null,
        durationMin: s.duration_min !== null ? Number(s.duration_min) : null,
        distanceKm: s.distance_km !== null ? Number(s.distance_km) : null,
        completed: Boolean(s.completed),
        isPr: Boolean(s.is_pr),
      }));
      return {
        id: String(we.id),
        exerciseId: String(we.exercise_id),
        exerciseName: String(we.exercise_name),
        muscleGroup: String(we.muscle_group),
        isCardio: Boolean(we.is_cardio),
        sets,
      };
    });

    return {
      id: String(w.id),
      date: String(w.date),
      name: String(w.name),
      templateId: w.template_id ? String(w.template_id) : null,
      durationMin: Number(w.duration_min),
      caloriesBurned: Number(w.calories_burned),
      notes: w.notes ? String(w.notes) : null,
      totalVolumeKg: Number(w.total_volume_kg),
      totalSets: Number(w.total_sets),
      prCount: Number(w.pr_count),
      createdAt: String(w.created_at),
      exercises,
    };
  });
}

// Health check
apiRouter.get('/health', (_req: Request, res: Response) => {
  const db = getDb();
  const mealCount = (db.prepare('SELECT COUNT(*) as c FROM meals').get() as { c: number }).c;
  const workoutCount = (db.prepare('SELECT COUNT(*) as c FROM workouts').get() as { c: number }).c;
  res.json({ status: 'ok', meals: mealCount, workouts: workoutCount, timestamp: new Date().toISOString() });
});

// Profile
const profileSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  age: z.number().int().min(13).max(110).optional(),
  sex: z.enum(['male', 'female', 'other']).optional(),
  heightCm: z.number().min(100).max(250).optional(),
  weightKg: z.number().min(30).max(300).optional(),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'active', 'athlete']).optional(),
  goal: z.enum(['cut', 'maintain', 'lean_bulk']).optional(),
  unit: z.enum(['kg', 'lb']).optional(),
  calorieTarget: z.number().int().min(1000).max(10000).optional(),
  proteinTarget: z.number().int().min(30).max(500).optional(),
  carbsTarget: z.number().int().min(0).max(1200).optional(),
  fatTarget: z.number().int().min(20).max(400).optional(),
  fiberTarget: z.number().int().min(10).max(120).optional(),
  waterTargetMl: z.number().int().min(500).max(10000).optional(),
  restTimerDefaultSec: z.number().int().min(15).max(600).optional(),
  recalculateTargets: z.boolean().optional(),
});

apiRouter.get('/profile', (_req: Request, res: Response) => {
  const db = getDb();
  const profile = getProfile(db);
  const calc = calculateRecommendedTargets({
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    age: profile.age,
    sex: profile.sex,
    activityLevel: profile.activityLevel,
    goal: profile.goal,
  });
  res.json({ ...profile, bmr: calc.bmr, tdee: calc.tdee, recommendedTargets: calc.targets });
});

apiRouter.put('/profile', (req: Request, res: Response) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile data', details: parsed.error.flatten() });
    return;
  }
  const db = getDb();
  const current = getProfile(db);
  const merged = {
    ...current,
    ...parsed.data,
  };

  const calc = calculateRecommendedTargets({
    weightKg: merged.weightKg,
    heightCm: merged.heightCm,
    age: merged.age,
    sex: merged.sex,
    activityLevel: merged.activityLevel,
    goal: merged.goal,
  });

  if (parsed.data.recalculateTargets) {
    merged.calorieTarget = calc.targets.calories;
    merged.proteinTarget = calc.targets.protein;
    merged.carbsTarget = calc.targets.carbs;
    merged.fatTarget = calc.targets.fat;
    merged.fiberTarget = calc.targets.fiber;
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE profile SET
      name = ?, age = ?, sex = ?, height_cm = ?, weight_kg = ?,
      activity_level = ?, goal = ?, unit = ?,
      calorie_target = ?, protein_target = ?, carbs_target = ?, fat_target = ?, fiber_target = ?,
      water_target_ml = ?, rest_timer_default_sec = ?, updated_at = ?
    WHERE id = 1
  `).run(
    merged.name,
    merged.age,
    merged.sex,
    merged.heightCm,
    merged.weightKg,
    merged.activityLevel,
    merged.goal,
    merged.unit,
    merged.calorieTarget,
    merged.proteinTarget,
    merged.carbsTarget,
    merged.fatTarget,
    merged.fiberTarget,
    merged.waterTargetMl,
    merged.restTimerDefaultSec,
    now
  );

  res.json({ ...getProfile(db), bmr: calc.bmr, tdee: calc.tdee, recommendedTargets: calc.targets });
});

// Dashboard summary
apiRouter.get('/dashboard', (req: Request, res: Response) => {
  const date = validDate(req.query.date);
  const db = getDb();
  const profile = getProfile(db);
  const meals = getMealsForDate(date);
  const workouts = getWorkoutsWithDetails(10, date);

  const totals = meals.reduce(
    (acc, meal) => ({
      calories: Math.round(acc.calories + meal.totals.calories),
      protein: roundMacro(acc.protein + meal.totals.protein),
      carbs: roundMacro(acc.carbs + meal.totals.carbs),
      fat: roundMacro(acc.fat + meal.totals.fat),
      fiber: roundMacro(acc.fiber + meal.totals.fiber),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
  );

  const waterRow = db.prepare('SELECT amount_ml FROM water_logs WHERE date = ?').get(date) as
    | { amount_ml: number }
    | undefined;
  const waterMl = waterRow ? Number(waterRow.amount_ml) : 0;

  const recentWeights = db
    .prepare('SELECT id, date, weight_kg as weightKg, note FROM weight_logs ORDER BY date DESC LIMIT 14')
    .all() as Array<{ id: string; date: string; weightKg: number; note: string | null }>;

  const trainingCaloriesBurned = workouts.reduce((sum, w) => sum + w.caloriesBurned, 0);
  const trainingVolumeKg = workouts.reduce((sum, w) => sum + w.totalVolumeKg, 0);

  // Weekly streak / active days (last 7 days up to selected date)
  const weekStart = shiftIsoDate(date, -6);
  const weekWorkouts = db
    .prepare('SELECT date, COUNT(*) as count FROM workouts WHERE date BETWEEN ? AND ? GROUP BY date')
    .all(weekStart, date) as Array<{ date: string; count: number }>;
  const workoutDatesSet = new Set(weekWorkouts.map((w) => w.date));

  const loggingDatesRows = db
    .prepare('SELECT DISTINCT date FROM meals WHERE date BETWEEN ? AND ?')
    .all(shiftIsoDate(date, -30), date) as Array<{ date: string }>;
  const loggingDatesSet = new Set(loggingDatesRows.map((r) => r.date));

  let loggingStreak = 0;
  for (let i = 0; i < 31; i++) {
    const d = shiftIsoDate(date, -i);
    if (loggingDatesSet.has(d)) loggingStreak++;
    else if (i > 0) break;
  }

  const weekActivity = Array.from({ length: 7 }, (_, i) => {
    const d = shiftIsoDate(weekStart, i);
    return {
      date: d,
      trained: workoutDatesSet.has(d),
      loggedMeal: loggingDatesSet.has(d),
    };
  });

  res.json({
    date,
    profile,
    totals,
    trainingCaloriesBurned,
    trainingVolumeKg,
    waterMl,
    meals,
    workouts,
    recentWeights: recentWeights.reverse(),
    loggingStreak,
    workoutsThisWeek: weekWorkouts.length,
    weekActivity,
  });
});

// Macro NLP Parser
const parseSchema = z.object({
  text: z.string().min(1).max(2000),
});

apiRouter.post('/macros/parse', (req: Request, res: Response) => {
  const parsed = parseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a meal description to analyze.' });
    return;
  }
  const db = getDb();
  const customFoods = getCustomFoods(db);
  const result = parseMealText(parsed.data.text, customFoods);
  res.json(result);
});

// Food library search & custom food creation
apiRouter.get('/foods', (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const db = getDb();
  const customFoods = getCustomFoods(db);
  const results = searchFoods(q, customFoods, 40);
  res.json({ items: results, customCount: customFoods.length });
});

const customFoodSchema = z.object({
  name: z.string().min(1).max(120),
  category: z
    .enum([
      'protein',
      'carbs',
      'fats',
      'dairy',
      'fruit',
      'vegetable',
      'legume',
      'supplement',
      'beverage',
      'meal',
      'snack',
    ])
    .default('snack'),
  caloriesPerServing: z.number().min(0).max(5000),
  proteinPerServing: z.number().min(0).max(300),
  carbsPerServing: z.number().min(0).max(500),
  fatPerServing: z.number().min(0).max(300),
  fiberPerServing: z.number().min(0).max(100).default(0),
  servingGrams: z.number().min(1).max(2000).default(100),
  unitLabel: z.string().min(1).max(30).default('serving'),
  aliases: z.array(z.string()).optional(),
});

apiRouter.post('/foods', (req: Request, res: Response) => {
  const parsed = customFoodSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid food item data', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const factor = 100 / d.servingGrams;
  const id = newId('food');
  const db = getDb();
  db.prepare(`
    INSERT INTO custom_foods (
      id, name, aliases_json, category, cal_100g, protein_100g, carbs_100g, fat_100g, fiber_100g,
      default_serving_grams, default_unit_label, is_liquid, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    id,
    d.name.trim(),
    JSON.stringify(d.aliases ?? []),
    d.category,
    roundMacro(d.caloriesPerServing * factor),
    roundMacro(d.proteinPerServing * factor),
    roundMacro(d.carbsPerServing * factor),
    roundMacro(d.fatPerServing * factor),
    roundMacro(d.fiberPerServing * factor),
    d.servingGrams,
    d.unitLabel.trim(),
    new Date().toISOString()
  );

  res.status(201).json({
    id,
    name: d.name.trim(),
    category: d.category,
    defaultServingGrams: d.servingGrams,
    defaultUnitLabel: d.unitLabel.trim(),
    per100g: {
      calories: roundMacro(d.caloriesPerServing * factor),
      protein: roundMacro(d.proteinPerServing * factor),
      carbs: roundMacro(d.carbsPerServing * factor),
      fat: roundMacro(d.fatPerServing * factor),
      fiber: roundMacro(d.fiberPerServing * factor),
    },
    isCustom: true,
  });
});

// Meals CRUD
const mealItemSchema = z.object({
  foodId: z.string().nullable().optional(),
  name: z.string().min(1).max(160),
  quantity: z.number().positive().max(10000),
  unit: z.string().min(1).max(40),
  grams: z.number().positive().max(10000),
  calories: z.number().min(0).max(10000),
  protein: z.number().min(0).max(500),
  carbs: z.number().min(0).max(1000),
  fat: z.number().min(0).max(500),
  fiber: z.number().min(0).max(200).default(0),
  per100g: z
    .object({
      calories: z.number().min(0),
      protein: z.number().min(0),
      carbs: z.number().min(0),
      fat: z.number().min(0),
      fiber: z.number().min(0),
    })
    .nullable()
    .optional(),
});

const createMealSchema = z.object({
  date: z.string().regex(dateRegex),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  title: z.string().min(1).max(120),
  rawInput: z.string().max(2000).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
  items: z.array(mealItemSchema).min(1),
});

apiRouter.get('/meals', (req: Request, res: Response) => {
  const date = validDate(req.query.date);
  res.json({ date, meals: getMealsForDate(date) });
});

apiRouter.post('/meals', (req: Request, res: Response) => {
  const parsed = createMealSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid meal payload', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const db = getDb();
  const mealId = newId('meal');
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO meals (id, date, meal_type, title, raw_input, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(mealId, d.date, d.mealType, d.title.trim(), d.rawInput ?? null, d.notes ?? null, createdAt);

  const insertItem = db.prepare(`
    INSERT INTO meal_items (id, meal_id, food_id, name, quantity, unit, grams, calories, protein, carbs, fat, fiber, per_100g_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const it of d.items) {
    insertItem.run(
      newId('mi'),
      mealId,
      it.foodId ?? null,
      it.name.trim(),
      it.quantity,
      it.unit,
      it.grams,
      Math.round(it.calories),
      roundMacro(it.protein),
      roundMacro(it.carbs),
      roundMacro(it.fat),
      roundMacro(it.fiber),
      it.per100g ? JSON.stringify(it.per100g) : null
    );
  }

  const created = getMealsForDate(d.date).find((m) => m.id === mealId);
  res.status(201).json(created);
});

apiRouter.put('/meals/:id', (req: Request, res: Response) => {
  const mealId = String(req.params.id);
  const parsed = createMealSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid meal update', details: parsed.error.flatten() });
    return;
  }
  const db = getDb();
  const existing = db.prepare('SELECT * FROM meals WHERE id = ?').get(mealId) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Meal not found' });
    return;
  }

  const date = parsed.data.date ?? String(existing.date);
  const notesVal = parsed.data.notes !== undefined ? parsed.data.notes : existing.notes ? String(existing.notes) : null;
  db.prepare(`UPDATE meals SET date = ?, meal_type = ?, title = ?, notes = ? WHERE id = ?`).run(
    date,
    parsed.data.mealType ?? String(existing.meal_type),
    parsed.data.title?.trim() ?? String(existing.title),
    notesVal,
    mealId
  );

  if (parsed.data.items) {
    db.prepare('DELETE FROM meal_items WHERE meal_id = ?').run(mealId);
    const insertItem = db.prepare(`
      INSERT INTO meal_items (id, meal_id, food_id, name, quantity, unit, grams, calories, protein, carbs, fat, fiber, per_100g_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const it of parsed.data.items) {
      insertItem.run(
        newId('mi'),
        mealId,
        it.foodId ?? null,
        it.name.trim(),
        it.quantity,
        it.unit,
        it.grams,
        Math.round(it.calories),
        roundMacro(it.protein),
        roundMacro(it.carbs),
        roundMacro(it.fat),
        roundMacro(it.fiber),
        it.per100g ? JSON.stringify(it.per100g) : null
      );
    }
  }

  const updated = getMealsForDate(date).find((m) => m.id === mealId);
  res.json(updated);
});

apiRouter.delete('/meals/:id', (req: Request, res: Response) => {
  const mealId = String(req.params.id);
  const db = getDb();
  const result = db.prepare('DELETE FROM meals WHERE id = ?').run(mealId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Meal not found' });
    return;
  }
  res.json({ deleted: true, id: mealId });
});

// Water logs
const waterSchema = z.object({
  date: z.string().regex(dateRegex),
  amountMl: z.number().int().min(0).max(20000).optional(),
  deltaMl: z.number().int().min(-5000).max(5000).optional(),
});

apiRouter.get('/water', (req: Request, res: Response) => {
  const date = validDate(req.query.date);
  const row = getDb().prepare('SELECT amount_ml FROM water_logs WHERE date = ?').get(date) as
    | { amount_ml: number }
    | undefined;
  res.json({ date, amountMl: row ? Number(row.amount_ml) : 0 });
});

apiRouter.post('/water', (req: Request, res: Response) => {
  const parsed = waterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid water log' });
    return;
  }
  const db = getDb();
  const { date, amountMl, deltaMl } = parsed.data;
  const existing = db.prepare('SELECT amount_ml FROM water_logs WHERE date = ?').get(date) as
    | { amount_ml: number }
    | undefined;
  const current = existing ? Number(existing.amount_ml) : 0;
  const next = Math.max(0, amountMl !== undefined ? amountMl : current + (deltaMl ?? 0));
  db.prepare('INSERT OR REPLACE INTO water_logs (date, amount_ml) VALUES (?, ?)').run(date, next);
  res.json({ date, amountMl: next });
});

// Bodyweight logs
const weightSchema = z.object({
  date: z.string().regex(dateRegex),
  weightKg: z.number().min(25).max(350),
  note: z.string().max(200).nullable().optional(),
});

apiRouter.get('/weights', (_req: Request, res: Response) => {
  const rows = getDb()
    .prepare('SELECT id, date, weight_kg as weightKg, note FROM weight_logs ORDER BY date DESC LIMIT 90')
    .all();
  res.json({ items: rows });
});

apiRouter.post('/weights', (req: Request, res: Response) => {
  const parsed = weightSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid weight entry' });
    return;
  }
  const db = getDb();
  const { date, weightKg, note } = parsed.data;
  const id = newId('wt');
  db.prepare(`
    INSERT INTO weight_logs (id, date, weight_kg, note) VALUES (?, ?, ?, ?)
    ON CONFLICT(date) DO UPDATE SET weight_kg = excluded.weight_kg, note = excluded.note
  `).run(id, date, roundMacro(weightKg), note ?? null);

  // Sync profile current weight if logging latest date
  const latest = db.prepare('SELECT date, weight_kg FROM weight_logs ORDER BY date DESC LIMIT 1').get() as
    | { date: string; weight_kg: number }
    | undefined;
  if (latest) {
    db.prepare('UPDATE profile SET weight_kg = ?, updated_at = ? WHERE id = 1').run(
      Number(latest.weight_kg),
      new Date().toISOString()
    );
  }

  const saved = db.prepare('SELECT id, date, weight_kg as weightKg, note FROM weight_logs WHERE date = ?').get(date);
  res.status(201).json(saved);
});

apiRouter.delete('/weights/:id', (req: Request, res: Response) => {
  const weightId = String(req.params.id);
  const result = getDb().prepare('DELETE FROM weight_logs WHERE id = ?').run(weightId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Weight entry not found' });
    return;
  }
  res.json({ deleted: true });
});

// Exercises library + previous best lookup
apiRouter.get('/exercises', (_req: Request, res: Response) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM exercises ORDER BY muscle_group ASC, name ASC').all() as Array<Record<string, unknown>>;

  // Gather last performance & best estimated 1RM per exercise
  const lastPerfRows = db
    .prepare(`
      SELECT
        we.exercise_id,
        w.date,
        ws.weight_kg,
        ws.reps,
        ws.duration_min,
        ws.distance_km
      FROM workout_sets ws
      JOIN workout_exercises we ON ws.workout_exercise_id = we.id
      JOIN workouts w ON we.workout_id = w.id
      WHERE ws.completed = 1
      ORDER BY w.date DESC, ws.weight_kg DESC
    `)
    .all() as Array<Record<string, unknown>>;

  const statsMap = new Map<
    string,
    { lastWeightKg: number; lastReps: number; lastDate: string; bestE1rm: number }
  >();

  for (const r of lastPerfRows) {
    const exId = String(r.exercise_id);
    const weight = Number(r.weight_kg);
    const reps = Number(r.reps);
    const e1rm = estimateOneRepMax(weight, reps);
    const existing = statsMap.get(exId);
    if (!existing) {
      statsMap.set(exId, {
        lastWeightKg: weight,
        lastReps: reps,
        lastDate: String(r.date),
        bestE1rm: e1rm,
      });
    } else if (e1rm > existing.bestE1rm) {
      existing.bestE1rm = e1rm;
    }
  }

  const items = rows.map((r) => {
    const id = String(r.id);
    const stats = statsMap.get(id) ?? null;
    return {
      id,
      name: String(r.name),
      muscleGroup: String(r.muscle_group),
      equipment: String(r.equipment),
      isCustom: Boolean(r.is_custom),
      isCardio: Boolean(r.is_cardio),
      stats,
    };
  });

  res.json({ items });
});

const createExerciseSchema = z.object({
  name: z.string().min(1).max(100),
  muscleGroup: z.enum(['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio', 'Other']),
  equipment: z.enum(['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Kettlebell', 'Other']).default('Dumbbell'),
  isCardio: z.boolean().default(false),
});

apiRouter.post('/exercises', (req: Request, res: Response) => {
  const parsed = createExerciseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid exercise data', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const id = newId('ex');
  getDb()
    .prepare('INSERT INTO exercises (id, name, muscle_group, equipment, is_custom, is_cardio) VALUES (?, ?, ?, ?, 1, ?)')
    .run(id, d.name.trim(), d.muscleGroup, d.equipment, d.isCardio ? 1 : 0);

  res.status(201).json({
    id,
    name: d.name.trim(),
    muscleGroup: d.muscleGroup,
    equipment: d.equipment,
    isCustom: true,
    isCardio: d.isCardio,
    stats: null,
  });
});

// Templates
apiRouter.get('/templates', (_req: Request, res: Response) => {
  const rows = getDb()
    .prepare('SELECT * FROM workout_templates ORDER BY name ASC')
    .all() as Array<Record<string, unknown>>;
  res.json({
    items: rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      description: String(r.description),
      category: String(r.category),
      exercises: JSON.parse(String(r.exercises_json)),
    })),
  });
});

const templateSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(250).default(''),
  category: z.string().max(40).default('Strength'),
  exercises: z
    .array(
      z.object({
        exerciseId: z.string().min(1),
        exerciseName: z.string().min(1),
        targetSets: z.number().int().min(1).max(20).default(3),
        targetReps: z.string().max(20).default('8–12'),
        restSeconds: z.number().int().min(15).max(600).default(90),
      })
    )
    .min(1),
});

apiRouter.post('/templates', (req: Request, res: Response) => {
  const parsed = templateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid template data', details: parsed.error.flatten() });
    return;
  }
  const id = newId('tpl');
  const d = parsed.data;
  getDb()
    .prepare('INSERT INTO workout_templates (id, name, description, category, exercises_json) VALUES (?, ?, ?, ?, ?)')
    .run(id, d.name.trim(), d.description.trim(), d.category, JSON.stringify(d.exercises));
  res.status(201).json({ id, ...d });
});

apiRouter.delete('/templates/:id', (req: Request, res: Response) => {
  const tplId = String(req.params.id);
  const result = getDb().prepare('DELETE FROM workout_templates WHERE id = ?').run(tplId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Template not found' });
    return;
  }
  res.json({ deleted: true });
});

// Workouts CRUD
const workoutSetSchema = z.object({
  setNumber: z.number().int().min(1).max(50).optional(),
  setType: z.enum(['warmup', 'working', 'drop', 'failure']).default('working'),
  weightKg: z.number().min(0).max(1000).default(0),
  reps: z.number().int().min(0).max(500).default(0),
  rpe: z.number().min(1).max(10).nullable().optional(),
  durationMin: z.number().min(0).max(600).nullable().optional(),
  distanceKm: z.number().min(0).max(300).nullable().optional(),
  completed: z.boolean().default(true),
});

const workoutSchema = z.object({
  date: z.string().regex(dateRegex),
  name: z.string().min(1).max(120),
  templateId: z.string().nullable().optional(),
  durationMin: z.number().int().min(1).max(600).default(45),
  caloriesBurned: z.number().int().min(0).max(5000).optional(),
  notes: z.string().max(1000).nullable().optional(),
  exercises: z
    .array(
      z.object({
        exerciseId: z.string().min(1),
        exerciseName: z.string().min(1).max(120),
        muscleGroup: z.string().max(40).default('Other'),
        isCardio: z.boolean().default(false),
        sets: z.array(workoutSetSchema).min(1),
      })
    )
    .min(1),
});

apiRouter.get('/workouts', (req: Request, res: Response) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
  const dateFilter = typeof req.query.date === 'string' && dateRegex.test(req.query.date) ? req.query.date : undefined;
  res.json({ items: getWorkoutsWithDetails(limit, dateFilter) });
});

apiRouter.get('/workouts/:id', (req: Request, res: Response) => {
  const found = getWorkoutsWithDetails(100).find((w) => w.id === req.params.id);
  if (!found) {
    res.status(404).json({ error: 'Workout not found' });
    return;
  }
  res.json(found);
});

apiRouter.post('/workouts', (req: Request, res: Response) => {
  const parsed = workoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid workout payload', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const db = getDb();
  const workoutId = newId('wk');

  // Pre-load historical best estimated 1RM per exercise for PR detection
  const prevBestRows = db
    .prepare(`
      SELECT we.exercise_id, ws.weight_kg, ws.reps
      FROM workout_sets ws
      JOIN workout_exercises we ON ws.workout_exercise_id = we.id
      WHERE ws.completed = 1 AND ws.set_type != 'warmup' AND we.is_cardio = 0
    `)
    .all() as Array<{ exercise_id: string; weight_kg: number; reps: number }>;

  const bestE1rmMap = new Map<string, number>();
  for (const r of prevBestRows) {
    const val = estimateOneRepMax(Number(r.weight_kg), Number(r.reps));
    const prev = bestE1rmMap.get(r.exercise_id) ?? 0;
    if (val > prev) bestE1rmMap.set(r.exercise_id, val);
  }

  let totalVolumeKg = 0;
  let totalSets = 0;
  let prCount = 0;

  const insertWorkout = db.prepare(`
    INSERT INTO workouts (id, date, name, template_id, duration_min, calories_burned, notes, total_volume_kg, total_sets, pr_count, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertWE = db.prepare(`
    INSERT INTO workout_exercises (id, workout_id, exercise_id, exercise_name, muscle_group, is_cardio, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSet = db.prepare(`
    INSERT INTO workout_sets (id, workout_exercise_id, set_number, set_type, weight_kg, reps, rpe, duration_min, distance_km, completed, is_pr)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const preparedExercises = d.exercises.map((ex) => {
    const prevBest = bestE1rmMap.get(ex.exerciseId) ?? 0;
    let exerciseHitPr = false;
    let runningBest = prevBest;

    const sets = ex.sets.map((s, idx) => {
      let isPr = false;
      if (s.completed) {
        totalSets += 1;
        if (!ex.isCardio) {
          totalVolumeKg += s.weightKg * s.reps;
          if (s.setType !== 'warmup' && s.weightKg > 0 && s.reps > 0) {
            const e1rm = estimateOneRepMax(s.weightKg, s.reps);
            if (e1rm > runningBest && prevBest > 0) {
              isPr = true;
              runningBest = e1rm;
              exerciseHitPr = true;
            }
          }
        }
      }
      return { ...s, setNumber: s.setNumber ?? idx + 1, isPr };
    });

    if (exerciseHitPr) prCount += 1;
    return { ...ex, sets };
  });

  // Estimate calories burned if user didn't supply one
  const estimatedKcal =
    d.caloriesBurned !== undefined
      ? d.caloriesBurned
      : Math.round(d.durationMin * 6.2 + Math.min(200, totalVolumeKg * 0.01));

  insertWorkout.run(
    workoutId,
    d.date,
    d.name.trim(),
    d.templateId ?? null,
    d.durationMin,
    estimatedKcal,
    d.notes ?? null,
    Math.round(totalVolumeKg),
    totalSets,
    prCount,
    new Date().toISOString()
  );

  preparedExercises.forEach((ex, idx) => {
    const weId = newId('we');
    insertWE.run(weId, workoutId, ex.exerciseId, ex.exerciseName, ex.muscleGroup, ex.isCardio ? 1 : 0, idx);
    for (const s of ex.sets) {
      insertSet.run(
        newId('ws'),
        weId,
        s.setNumber,
        s.setType,
        roundMacro(s.weightKg),
        s.reps,
        s.rpe ?? null,
        s.durationMin ?? null,
        s.distanceKm ?? null,
        s.completed ? 1 : 0,
        s.isPr ? 1 : 0
      );
    }
  });

  const saved = getWorkoutsWithDetails(100).find((w) => w.id === workoutId);
  res.status(201).json(saved);
});

apiRouter.delete('/workouts/:id', (req: Request, res: Response) => {
  const wkId = String(req.params.id);
  const result = getDb().prepare('DELETE FROM workouts WHERE id = ?').run(wkId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Workout not found' });
    return;
  }
  res.json({ deleted: true, id: wkId });
});

// Analytics endpoint
apiRouter.get('/analytics', (req: Request, res: Response) => {
  const range = Math.min(90, Math.max(7, Number(req.query.range) || 14));
  const db = getDb();
  const profile = getProfile(db);
  const today = getTodayIso();
  const startDate = shiftIsoDate(today, -(range - 1));

  // Daily nutrition series
  const mealAggRows = db
    .prepare(`
      SELECT
        m.date,
        SUM(mi.calories) as calories,
        SUM(mi.protein) as protein,
        SUM(mi.carbs) as carbs,
        SUM(mi.fat) as fat,
        SUM(mi.fiber) as fiber
      FROM meals m
      JOIN meal_items mi ON mi.meal_id = m.id
      WHERE m.date BETWEEN ? AND ?
      GROUP BY m.date
    `)
    .all(startDate, today) as Array<Record<string, unknown>>;

  const mealByDate = new Map(
    mealAggRows.map((r) => [
      String(r.date),
      {
        calories: Math.round(Number(r.calories)),
        protein: roundMacro(Number(r.protein)),
        carbs: roundMacro(Number(r.carbs)),
        fat: roundMacro(Number(r.fat)),
        fiber: roundMacro(Number(r.fiber)),
      },
    ])
  );

  // Daily workout aggregation
  const workoutAggRows = db
    .prepare(`
      SELECT date, SUM(total_volume_kg) as volume, SUM(calories_burned) as burned, COUNT(*) as count
      FROM workouts
      WHERE date BETWEEN ? AND ?
      GROUP BY date
    `)
    .all(startDate, today) as Array<Record<string, unknown>>;

  const workoutByDate = new Map(
    workoutAggRows.map((r) => [
      String(r.date),
      {
        volumeKg: Math.round(Number(r.volume)),
        caloriesBurned: Math.round(Number(r.burned)),
        sessions: Number(r.count),
      },
    ])
  );

  const daily = Array.from({ length: range }, (_, idx) => {
    const date = shiftIsoDate(startDate, idx);
    const nut = mealByDate.get(date) ?? { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    const wk = workoutByDate.get(date) ?? { volumeKg: 0, caloriesBurned: 0, sessions: 0 };
    return {
      date,
      label: date.slice(5),
      ...nut,
      ...wk,
    };
  });

  // Muscle group set distribution
  const muscleRows = db
    .prepare(`
      SELECT we.muscle_group as muscleGroup, COUNT(ws.id) as sets
      FROM workout_exercises we
      JOIN workouts w ON we.workout_id = w.id
      JOIN workout_sets ws ON ws.workout_exercise_id = we.id
      WHERE w.date BETWEEN ? AND ? AND ws.completed = 1
      GROUP BY we.muscle_group
      ORDER BY sets DESC
    `)
    .all(startDate, today) as Array<{ muscleGroup: string; sets: number }>;

  // Weight trend
  const weightTrend = db
    .prepare(`SELECT date, weight_kg as weightKg FROM weight_logs WHERE date BETWEEN ? AND ? ORDER BY date ASC`)
    .all(startDate, today) as Array<{ date: string; weightKg: number }>;

  // Strength progression per exercise (top exercises with >= 2 sessions)
  const liftRows = db
    .prepare(`
      SELECT we.exercise_id as exerciseId, we.exercise_name as exerciseName, w.date, MAX(ws.weight_kg) as maxWeight, ws.reps
      FROM workout_sets ws
      JOIN workout_exercises we ON ws.workout_exercise_id = we.id
      JOIN workouts w ON we.workout_id = w.id
      WHERE ws.completed = 1 AND we.is_cardio = 0
      GROUP BY we.exercise_id, w.date
      ORDER BY w.date ASC
    `)
    .all() as Array<{ exerciseId: string; exerciseName: string; date: string; maxWeight: number; reps: number }>;

  const liftMap = new Map<string, { exerciseId: string; exerciseName: string; points: Array<{ date: string; label: string; maxWeight: number; e1rm: number }> }>();
  for (const r of liftRows) {
    if (!liftMap.has(r.exerciseId)) {
      liftMap.set(r.exerciseId, { exerciseId: r.exerciseId, exerciseName: r.exerciseName, points: [] });
    }
    liftMap.get(r.exerciseId)!.points.push({
      date: r.date,
      label: r.date.slice(5),
      maxWeight: Number(r.maxWeight),
      e1rm: estimateOneRepMax(Number(r.maxWeight), Number(r.reps)),
    });
  }
  const strengthProgression = Array.from(liftMap.values()).filter((l) => l.points.length >= 2);

  // Average macros over logged days
  const loggedDays = daily.filter((d) => d.calories > 0);
  const avg =
    loggedDays.length > 0
      ? {
          calories: Math.round(loggedDays.reduce((s, d) => s + d.calories, 0) / loggedDays.length),
          protein: roundMacro(loggedDays.reduce((s, d) => s + d.protein, 0) / loggedDays.length),
          carbs: roundMacro(loggedDays.reduce((s, d) => s + d.carbs, 0) / loggedDays.length),
          fat: roundMacro(loggedDays.reduce((s, d) => s + d.fat, 0) / loggedDays.length),
          fiber: roundMacro(loggedDays.reduce((s, d) => s + d.fiber, 0) / loggedDays.length),
        }
      : { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

  const totalWorkouts = daily.reduce((s, d) => s + d.sessions, 0);
  const totalVolumeKg = daily.reduce((s, d) => s + d.volumeKg, 0);

  res.json({
    range,
    targets: {
      calories: profile.calorieTarget,
      protein: profile.proteinTarget,
      carbs: profile.carbsTarget,
      fat: profile.fatTarget,
      fiber: profile.fiberTarget,
    },
    summary: {
      loggedDays: loggedDays.length,
      avg,
      totalWorkouts,
      totalVolumeKg,
    },
    daily,
    muscleDistribution: muscleRows,
    weightTrend,
    strengthProgression,
  });
});

// Data management & export
apiRouter.post('/settings/reset-demo', (_req: Request, res: Response) => {
  const db = getDb();
  clearAllData(db);
  seedDemoData(db);
  res.json({ ok: true, message: 'Sample 14-day nutrition and training data restored.' });
});

apiRouter.post('/settings/clear-all', (_req: Request, res: Response) => {
  const db = getDb();
  clearAllData(db);
  res.json({ ok: true, message: 'All logs cleared. Ready for a fresh start.' });
});

apiRouter.get('/data/export', (_req: Request, res: Response) => {
  const db = getDb();
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'ForgeFuel',
    profile: getProfile(db),
    customFoods: getCustomFoods(db),
    meals: db.prepare('SELECT * FROM meals ORDER BY date DESC').all(),
    mealItems: db.prepare('SELECT * FROM meal_items').all(),
    waterLogs: db.prepare('SELECT * FROM water_logs ORDER BY date DESC').all(),
    weightLogs: db.prepare('SELECT * FROM weight_logs ORDER BY date DESC').all(),
    workouts: getWorkoutsWithDetails(500),
  };
  res.setHeader('Content-Disposition', 'attachment; filename="forgefuel-export.json"');
  res.json(payload);
});
