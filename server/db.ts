import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getTodayIso, shiftIsoDate, roundMacro } from './metrics.js';
import type { FoodItem, FoodCategory } from './nutritionDb.js';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface ProfileRecord {
  id: number;
  name: string;
  age: number;
  sex: 'male' | 'female' | 'other';
  heightCm: number;
  weightKg: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
  goal: 'cut' | 'maintain' | 'lean_bulk';
  unit: 'kg' | 'lb';
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  fiberTarget: number;
  waterTargetMl: number;
  restTimerDefaultSec: number;
  updatedAt: string;
}

export interface ExerciseRecord {
  id: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  isCustom: boolean;
  isCardio: boolean;
}

export interface TemplateExercise {
  exerciseId: string;
  exerciseName: string;
  targetSets: number;
  targetReps: string;
  restSeconds: number;
}

export interface WorkoutTemplateRecord {
  id: string;
  name: string;
  description: string;
  category: string;
  exercises: TemplateExercise[];
}

const DEFAULT_EXERCISES: ExerciseRecord[] = [
  // Chest
  { id: 'ex-bench-press', name: 'Barbell Bench Press', muscleGroup: 'Chest', equipment: 'Barbell', isCustom: false, isCardio: false },
  { id: 'ex-incline-db-press', name: 'Incline Dumbbell Press', muscleGroup: 'Chest', equipment: 'Dumbbell', isCustom: false, isCardio: false },
  { id: 'ex-cable-fly', name: 'Cable Chest Fly', muscleGroup: 'Chest', equipment: 'Cable', isCustom: false, isCardio: false },
  { id: 'ex-dips', name: 'Weighted Dips', muscleGroup: 'Chest', equipment: 'Bodyweight', isCustom: false, isCardio: false },
  { id: 'ex-pushup', name: 'Push-Ups', muscleGroup: 'Chest', equipment: 'Bodyweight', isCustom: false, isCardio: false },
  { id: 'ex-chest-press-machine', name: 'Chest Press Machine', muscleGroup: 'Chest', equipment: 'Machine', isCustom: false, isCardio: false },

  // Back
  { id: 'ex-deadlift', name: 'Conventional Deadlift', muscleGroup: 'Back', equipment: 'Barbell', isCustom: false, isCardio: false },
  { id: 'ex-pullup', name: 'Pull-Ups', muscleGroup: 'Back', equipment: 'Bodyweight', isCustom: false, isCardio: false },
  { id: 'ex-barbell-row', name: 'Barbell Bent-Over Row', muscleGroup: 'Back', equipment: 'Barbell', isCustom: false, isCardio: false },
  { id: 'ex-lat-pulldown', name: 'Lat Pulldown', muscleGroup: 'Back', equipment: 'Cable', isCustom: false, isCardio: false },
  { id: 'ex-seated-cable-row', name: 'Seated Cable Row', muscleGroup: 'Back', equipment: 'Cable', isCustom: false, isCardio: false },
  { id: 'ex-db-row', name: 'Single-Arm Dumbbell Row', muscleGroup: 'Back', equipment: 'Dumbbell', isCustom: false, isCardio: false },
  { id: 'ex-face-pull', name: 'Face Pulls', muscleGroup: 'Back', equipment: 'Cable', isCustom: false, isCardio: false },

  // Legs
  { id: 'ex-back-squat', name: 'Barbell Back Squat', muscleGroup: 'Legs', equipment: 'Barbell', isCustom: false, isCardio: false },
  { id: 'ex-rdl', name: 'Romanian Deadlift (RDL)', muscleGroup: 'Legs', equipment: 'Barbell', isCustom: false, isCardio: false },
  { id: 'ex-leg-press', name: 'Leg Press', muscleGroup: 'Legs', equipment: 'Machine', isCustom: false, isCardio: false },
  { id: 'ex-bulgarian-split', name: 'Bulgarian Split Squat', muscleGroup: 'Legs', equipment: 'Dumbbell', isCustom: false, isCardio: false },
  { id: 'ex-leg-curl', name: 'Lying Leg Curl', muscleGroup: 'Legs', equipment: 'Machine', isCustom: false, isCardio: false },
  { id: 'ex-leg-extension', name: 'Leg Extension', muscleGroup: 'Legs', equipment: 'Machine', isCustom: false, isCardio: false },
  { id: 'ex-calf-raise', name: 'Standing Calf Raise', muscleGroup: 'Legs', equipment: 'Machine', isCustom: false, isCardio: false },
  { id: 'ex-hip-thrust', name: 'Barbell Hip Thrust', muscleGroup: 'Legs', equipment: 'Barbell', isCustom: false, isCardio: false },

  // Shoulders
  { id: 'ex-ohp', name: 'Overhead Press (Barbell)', muscleGroup: 'Shoulders', equipment: 'Barbell', isCustom: false, isCardio: false },
  { id: 'ex-db-shoulder-press', name: 'Seated Dumbbell Press', muscleGroup: 'Shoulders', equipment: 'Dumbbell', isCustom: false, isCardio: false },
  { id: 'ex-lateral-raise', name: 'Dumbbell Lateral Raise', muscleGroup: 'Shoulders', equipment: 'Dumbbell', isCustom: false, isCardio: false },
  { id: 'ex-rear-delt-fly', name: 'Rear Delt Fly', muscleGroup: 'Shoulders', equipment: 'Cable', isCustom: false, isCardio: false },

  // Arms
  { id: 'ex-barbell-curl', name: 'Barbell Bicep Curl', muscleGroup: 'Arms', equipment: 'Barbell', isCustom: false, isCardio: false },
  { id: 'ex-hammer-curl', name: 'Dumbbell Hammer Curl', muscleGroup: 'Arms', equipment: 'Dumbbell', isCustom: false, isCardio: false },
  { id: 'ex-incline-curl', name: 'Incline Dumbbell Curl', muscleGroup: 'Arms', equipment: 'Dumbbell', isCustom: false, isCardio: false },
  { id: 'ex-tricep-pushdown', name: 'Cable Tricep Pushdown', muscleGroup: 'Arms', equipment: 'Cable', isCustom: false, isCardio: false },
  { id: 'ex-skull-crusher', name: 'EZ-Bar Skull Crushers', muscleGroup: 'Arms', equipment: 'Barbell', isCustom: false, isCardio: false },
  { id: 'ex-overhead-tri-ext', name: 'Overhead Tricep Extension', muscleGroup: 'Arms', equipment: 'Cable', isCustom: false, isCardio: false },

  // Core
  { id: 'ex-hanging-leg-raise', name: 'Hanging Leg Raise', muscleGroup: 'Core', equipment: 'Bodyweight', isCustom: false, isCardio: false },
  { id: 'ex-cable-crunch', name: 'Cable Crunch', muscleGroup: 'Core', equipment: 'Cable', isCustom: false, isCardio: false },
  { id: 'ex-plank', name: 'Weighted Plank', muscleGroup: 'Core', equipment: 'Bodyweight', isCustom: false, isCardio: false },
  { id: 'ex-ab-wheel', name: 'Ab Wheel Rollout', muscleGroup: 'Core', equipment: 'Bodyweight', isCustom: false, isCardio: false },

  // Cardio
  { id: 'ex-running', name: 'Running (Treadmill / Outdoor)', muscleGroup: 'Cardio', equipment: 'Bodyweight', isCustom: false, isCardio: true },
  { id: 'ex-cycling', name: 'Stationary Cycling', muscleGroup: 'Cardio', equipment: 'Machine', isCustom: false, isCardio: true },
  { id: 'ex-rowing', name: 'Rowing Ergometer', muscleGroup: 'Cardio', equipment: 'Machine', isCustom: false, isCardio: true },
  { id: 'ex-incline-walk', name: 'Incline Treadmill Walk', muscleGroup: 'Cardio', equipment: 'Machine', isCustom: false, isCardio: true },
  { id: 'ex-stairmaster', name: 'Stair Climber', muscleGroup: 'Cardio', equipment: 'Machine', isCustom: false, isCardio: true },
];

const DEFAULT_TEMPLATES: WorkoutTemplateRecord[] = [
  {
    id: 'tpl-push',
    name: 'Push Day (Hypertrophy)',
    description: 'Chest, shoulders, and triceps focused session.',
    category: 'Strength',
    exercises: [
      { exerciseId: 'ex-bench-press', exerciseName: 'Barbell Bench Press', targetSets: 4, targetReps: '6–8', restSeconds: 150 },
      { exerciseId: 'ex-incline-db-press', exerciseName: 'Incline Dumbbell Press', targetSets: 3, targetReps: '8–10', restSeconds: 120 },
      { exerciseId: 'ex-db-shoulder-press', exerciseName: 'Seated Dumbbell Press', targetSets: 3, targetReps: '8–10', restSeconds: 120 },
      { exerciseId: 'ex-lateral-raise', exerciseName: 'Dumbbell Lateral Raise', targetSets: 4, targetReps: '12–15', restSeconds: 60 },
      { exerciseId: 'ex-tricep-pushdown', exerciseName: 'Cable Tricep Pushdown', targetSets: 3, targetReps: '10–12', restSeconds: 75 },
    ],
  },
  {
    id: 'tpl-pull',
    name: 'Pull Day (Back & Biceps)',
    description: 'Vertical and horizontal pulling plus arm isolation.',
    category: 'Strength',
    exercises: [
      { exerciseId: 'ex-pullup', exerciseName: 'Pull-Ups', targetSets: 4, targetReps: '6–10', restSeconds: 120 },
      { exerciseId: 'ex-barbell-row', exerciseName: 'Barbell Bent-Over Row', targetSets: 4, targetReps: '8–10', restSeconds: 120 },
      { exerciseId: 'ex-seated-cable-row', exerciseName: 'Seated Cable Row', targetSets: 3, targetReps: '10–12', restSeconds: 90 },
      { exerciseId: 'ex-face-pull', exerciseName: 'Face Pulls', targetSets: 3, targetReps: '12–15', restSeconds: 60 },
      { exerciseId: 'ex-hammer-curl', exerciseName: 'Dumbbell Hammer Curl', targetSets: 3, targetReps: '10–12', restSeconds: 60 },
    ],
  },
  {
    id: 'tpl-legs',
    name: 'Leg Day (Strength)',
    description: 'Squats, posterior chain hinge, quads, and calves.',
    category: 'Strength',
    exercises: [
      { exerciseId: 'ex-back-squat', exerciseName: 'Barbell Back Squat', targetSets: 4, targetReps: '5–8', restSeconds: 180 },
      { exerciseId: 'ex-rdl', exerciseName: 'Romanian Deadlift (RDL)', targetSets: 3, targetReps: '8–10', restSeconds: 150 },
      { exerciseId: 'ex-leg-press', exerciseName: 'Leg Press', targetSets: 3, targetReps: '10–12', restSeconds: 120 },
      { exerciseId: 'ex-leg-curl', exerciseName: 'Lying Leg Curl', targetSets: 3, targetReps: '10–12', restSeconds: 90 },
      { exerciseId: 'ex-calf-raise', exerciseName: 'Standing Calf Raise', targetSets: 4, targetReps: '12–15', restSeconds: 60 },
    ],
  },
  {
    id: 'tpl-upper',
    name: 'Upper Body Power',
    description: 'Balanced compound upper-body strength workout.',
    category: 'Strength',
    exercises: [
      { exerciseId: 'ex-bench-press', exerciseName: 'Barbell Bench Press', targetSets: 3, targetReps: '6–8', restSeconds: 150 },
      { exerciseId: 'ex-lat-pulldown', exerciseName: 'Lat Pulldown', targetSets: 3, targetReps: '8–10', restSeconds: 90 },
      { exerciseId: 'ex-ohp', exerciseName: 'Overhead Press (Barbell)', targetSets: 3, targetReps: '6–8', restSeconds: 120 },
      { exerciseId: 'ex-db-row', exerciseName: 'Single-Arm Dumbbell Row', targetSets: 3, targetReps: '10–12', restSeconds: 90 },
      { exerciseId: 'ex-barbell-curl', exerciseName: 'Barbell Bicep Curl', targetSets: 3, targetReps: '10–12', restSeconds: 60 },
    ],
  },
  {
    id: 'tpl-conditioning',
    name: 'Zone 2 Conditioning + Core',
    description: 'Low-impact aerobic base with trunk stability work.',
    category: 'Cardio',
    exercises: [
      { exerciseId: 'ex-incline-walk', exerciseName: 'Incline Treadmill Walk', targetSets: 1, targetReps: '30 min', restSeconds: 60 },
      { exerciseId: 'ex-hanging-leg-raise', exerciseName: 'Hanging Leg Raise', targetSets: 3, targetReps: '12–15', restSeconds: 60 },
      { exerciseId: 'ex-cable-crunch', exerciseName: 'Cable Crunch', targetSets: 3, targetReps: '15–20', restSeconds: 60 },
    ],
  },
];

let dbInstance: DatabaseSync | null = null;

export function getDbPath(): string {
  if (process.env.FORGEFUEL_DB_PATH) return process.env.FORGEFUEL_DB_PATH;
  return path.resolve(process.cwd(), 'data', 'forgefuel.db');
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const dbPath = getDbPath();
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  seedIfEmpty(db);
  dbInstance = db;
  return db;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL DEFAULT 'Athlete',
      age INTEGER NOT NULL DEFAULT 28,
      sex TEXT NOT NULL DEFAULT 'male',
      height_cm REAL NOT NULL DEFAULT 178,
      weight_kg REAL NOT NULL DEFAULT 78,
      activity_level TEXT NOT NULL DEFAULT 'moderate',
      goal TEXT NOT NULL DEFAULT 'lean_bulk',
      unit TEXT NOT NULL DEFAULT 'kg',
      calorie_target INTEGER NOT NULL DEFAULT 2650,
      protein_target INTEGER NOT NULL DEFAULT 165,
      carbs_target INTEGER NOT NULL DEFAULT 320,
      fat_target INTEGER NOT NULL DEFAULT 78,
      fiber_target INTEGER NOT NULL DEFAULT 36,
      water_target_ml INTEGER NOT NULL DEFAULT 3000,
      rest_timer_default_sec INTEGER NOT NULL DEFAULT 90,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS custom_foods (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      aliases_json TEXT NOT NULL DEFAULT '[]',
      category TEXT NOT NULL DEFAULT 'snack',
      cal_100g REAL NOT NULL,
      protein_100g REAL NOT NULL,
      carbs_100g REAL NOT NULL,
      fat_100g REAL NOT NULL,
      fiber_100g REAL NOT NULL DEFAULT 0,
      default_serving_grams REAL NOT NULL DEFAULT 100,
      default_unit_label TEXT NOT NULL DEFAULT 'serving',
      is_liquid INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meals (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      meal_type TEXT NOT NULL,
      title TEXT NOT NULL,
      raw_input TEXT,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS meal_items (
      id TEXT PRIMARY KEY,
      meal_id TEXT NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
      food_id TEXT,
      name TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit TEXT NOT NULL,
      grams REAL NOT NULL,
      calories REAL NOT NULL,
      protein REAL NOT NULL,
      carbs REAL NOT NULL,
      fat REAL NOT NULL,
      fiber REAL NOT NULL DEFAULT 0,
      per_100g_json TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_meals_date ON meals(date);
    CREATE INDEX IF NOT EXISTS idx_meal_items_meal ON meal_items(meal_id);

    CREATE TABLE IF NOT EXISTS water_logs (
      date TEXT PRIMARY KEY,
      amount_ml INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS weight_logs (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL UNIQUE,
      weight_kg REAL NOT NULL,
      note TEXT
    );

    CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      muscle_group TEXT NOT NULL,
      equipment TEXT NOT NULL,
      is_custom INTEGER NOT NULL DEFAULT 0,
      is_cardio INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS workout_templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Strength',
      exercises_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workouts (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      name TEXT NOT NULL,
      template_id TEXT,
      duration_min INTEGER NOT NULL DEFAULT 45,
      calories_burned INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      total_volume_kg REAL NOT NULL DEFAULT 0,
      total_sets INTEGER NOT NULL DEFAULT 0,
      pr_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workout_exercises (
      id TEXT PRIMARY KEY,
      workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
      exercise_id TEXT NOT NULL,
      exercise_name TEXT NOT NULL,
      muscle_group TEXT NOT NULL DEFAULT 'Other',
      is_cardio INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS workout_sets (
      id TEXT PRIMARY KEY,
      workout_exercise_id TEXT NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
      set_number INTEGER NOT NULL,
      set_type TEXT NOT NULL DEFAULT 'working',
      weight_kg REAL NOT NULL DEFAULT 0,
      reps INTEGER NOT NULL DEFAULT 0,
      rpe REAL,
      duration_min REAL,
      distance_km REAL,
      completed INTEGER NOT NULL DEFAULT 1,
      is_pr INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(date);
    CREATE INDEX IF NOT EXISTS idx_workout_exercises_workout ON workout_exercises(workout_id);
    CREATE INDEX IF NOT EXISTS idx_workout_sets_we ON workout_sets(workout_exercise_id);
  `);
}

function seedDefaults(db: DatabaseSync): void {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT OR IGNORE INTO profile (
      id, name, age, sex, height_cm, weight_kg, activity_level, goal, unit,
      calorie_target, protein_target, carbs_target, fat_target, fiber_target,
      water_target_ml, rest_timer_default_sec, updated_at
    ) VALUES (1, 'Alex Rivera', 28, 'male', 179, 78.2, 'moderate', 'lean_bulk', 'kg', 2650, 165, 315, 80, 36, 3000, 90, ?)
  `).run(now);

  const insertEx = db.prepare(`
    INSERT OR IGNORE INTO exercises (id, name, muscle_group, equipment, is_custom, is_cardio)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const ex of DEFAULT_EXERCISES) {
    insertEx.run(ex.id, ex.name, ex.muscleGroup, ex.equipment, ex.isCustom ? 1 : 0, ex.isCardio ? 1 : 0);
  }

  const insertTpl = db.prepare(`
    INSERT OR IGNORE INTO workout_templates (id, name, description, category, exercises_json)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const tpl of DEFAULT_TEMPLATES) {
    insertTpl.run(tpl.id, tpl.name, tpl.description, tpl.category, JSON.stringify(tpl.exercises));
  }
}

function seedIfEmpty(db: DatabaseSync): void {
  seedDefaults(db);
  const mealCount = (db.prepare('SELECT COUNT(*) as c FROM meals').get() as { c: number }).c;
  const workoutCount = (db.prepare('SELECT COUNT(*) as c FROM workouts').get() as { c: number }).c;
  if (mealCount === 0 && workoutCount === 0) {
    seedDemoData(db);
  }
}

export function seedDemoData(db: DatabaseSync): void {
  const today = getTodayIso();
  const insertMeal = db.prepare(`
    INSERT INTO meals (id, date, meal_type, title, raw_input, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertItem = db.prepare(`
    INSERT INTO meal_items (id, meal_id, food_id, name, quantity, unit, grams, calories, protein, carbs, fat, fiber, per_100g_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertWater = db.prepare(`INSERT OR REPLACE INTO water_logs (date, amount_ml) VALUES (?, ?)`);
  const insertWeight = db.prepare(`INSERT OR REPLACE INTO weight_logs (id, date, weight_kg, note) VALUES (?, ?, ?, ?)`);

  // Seed 14 days of realistic nutrition, hydration, and bodyweight logs
  const breakfastPresets = [
    {
      title: 'Eggs & Sourdough Toast',
      raw: '3 scrambled eggs, 2 slices sourdough toast, 1 tbsp butter, 1 banana',
      items: [
        { foodId: 'egg-whole', name: 'Whole Egg (Large)', qty: 3, unit: 'egg', grams: 150, cal: 215, p: 18.9, c: 1.1, f: 14.3, fib: 0 },
        { foodId: 'sourdough-bread', name: 'Sourdough Bread', qty: 2, unit: 'slice', grams: 90, cal: 247, p: 9.9, c: 45.9, f: 1.9, fib: 2.2 },
        { foodId: 'butter', name: 'Butter', qty: 1, unit: 'tbsp', grams: 14, cal: 100, p: 0.1, c: 0, f: 11.3, fib: 0 },
        { foodId: 'banana', name: 'Banana', qty: 1, unit: 'banana', grams: 118, cal: 105, p: 1.3, c: 26.9, f: 0.4, fib: 3.1 },
      ],
    },
    {
      title: 'Greek Yogurt Power Bowl',
      raw: '250g greek yogurt, 50g rolled oats, 80g blueberries, 1 tbsp honey, 1 tbsp peanut butter',
      items: [
        { foodId: 'greek-yogurt', name: 'Greek Yogurt (Plain, 0–2%)', qty: 250, unit: 'g', grams: 250, cal: 183, p: 25, c: 9, f: 4.8, fib: 0 },
        { foodId: 'oats', name: 'Rolled Oats (Dry)', qty: 50, unit: 'g', grams: 50, cal: 195, p: 8.5, c: 33.2, f: 3.5, fib: 5.3 },
        { foodId: 'blueberries', name: 'Blueberries', qty: 80, unit: 'g', grams: 80, cal: 46, p: 0.6, c: 11.6, f: 0.2, fib: 1.9 },
        { foodId: 'honey', name: 'Honey', qty: 1, unit: 'tbsp', grams: 21, cal: 64, p: 0.1, c: 17.3, f: 0, fib: 0 },
        { foodId: 'peanut-butter', name: 'Peanut Butter', qty: 1, unit: 'tbsp', grams: 16, cal: 94, p: 4, c: 3.2, f: 8, fib: 1 },
      ],
    },
  ];

  const lunchPresets = [
    {
      title: 'Chicken, Rice & Broccoli Bowl',
      raw: '200g grilled chicken breast, 220g white rice, 120g steamed broccoli, 1 tbsp olive oil',
      items: [
        { foodId: 'chicken-breast', name: 'Chicken Breast (Cooked)', qty: 200, unit: 'g', grams: 200, cal: 330, p: 62, c: 0, f: 7.2, fib: 0 },
        { foodId: 'white-rice', name: 'White Rice (Cooked)', qty: 220, unit: 'g', grams: 220, cal: 286, p: 5.9, c: 62, f: 0.7, fib: 0.9 },
        { foodId: 'broccoli', name: 'Broccoli (Steamed)', qty: 120, unit: 'g', grams: 120, cal: 42, p: 2.9, c: 8.6, f: 0.5, fib: 4 },
        { foodId: 'olive-oil', name: 'Extra Virgin Olive Oil', qty: 1, unit: 'tbsp', grams: 14, cal: 124, p: 0, c: 0, f: 14, fib: 0 },
      ],
    },
    {
      title: 'Chicken Burrito Bowl',
      raw: '1 chicken burrito bowl, half avocado',
      items: [
        { foodId: 'burrito-bowl', name: 'Chicken Burrito Bowl', qty: 1, unit: 'bowl', grams: 450, cal: 666, p: 44.1, c: 74.3, f: 21.6, fib: 13.1 },
        { foodId: 'avocado', name: 'Avocado', qty: 0.5, unit: 'half', grams: 75, cal: 120, p: 1.5, c: 6.4, f: 11, fib: 5 },
      ],
    },
  ];

  const dinnerPresets = [
    {
      title: 'Salmon & Sweet Potato Plate',
      raw: '190g baked salmon, 240g sweet potato, 100g asparagus, 1 tbsp olive oil',
      items: [
        { foodId: 'salmon', name: 'Atlantic Salmon (Cooked)', qty: 190, unit: 'g', grams: 190, cal: 395, p: 38, c: 0, f: 24.7, fib: 0 },
        { foodId: 'sweet-potato', name: 'Sweet Potato (Baked)', qty: 240, unit: 'g', grams: 240, cal: 216, p: 4.8, c: 49.7, f: 0.2, fib: 7.9 },
        { foodId: 'asparagus', name: 'Asparagus', qty: 100, unit: 'g', grams: 100, cal: 20, p: 2.2, c: 3.9, f: 0.1, fib: 2.1 },
        { foodId: 'olive-oil', name: 'Extra Virgin Olive Oil', qty: 1, unit: 'tbsp', grams: 14, cal: 124, p: 0, c: 0, f: 14, fib: 0 },
      ],
    },
    {
      title: 'Lean Beef Pasta',
      raw: '180g ground beef, 220g cooked pasta, 1 tbsp parmesan, 1 bowl mixed green salad',
      items: [
        { foodId: 'ground-beef-90', name: 'Ground Beef (90% Lean)', qty: 180, unit: 'g', grams: 180, cal: 391, p: 46.8, c: 0, f: 21.6, fib: 0 },
        { foodId: 'pasta', name: 'Pasta (Cooked)', qty: 220, unit: 'g', grams: 220, cal: 348, p: 12.8, c: 68, f: 2, fib: 4 },
        { foodId: 'parmesan', name: 'Parmesan Cheese (Grated)', qty: 15, unit: 'g', grams: 15, cal: 65, p: 5.7, c: 0.6, f: 4.4, fib: 0 },
        { foodId: 'salad', name: 'Mixed Green Salad', qty: 100, unit: 'g', grams: 100, cal: 20, p: 1.5, c: 3.6, f: 0.2, fib: 2 },
      ],
    },
  ];

  const snackPreset = {
    title: 'Post-Workout Whey Shake',
    raw: '1 scoop whey protein, 300ml almond milk, 1 apple',
    items: [
      { foodId: 'whey-protein', name: 'Whey Protein Powder', qty: 1, unit: 'scoop', grams: 30, cal: 120, p: 24, c: 2.4, f: 1.5, fib: 0 },
      { foodId: 'almond-milk', name: 'Almond Milk (Unsweetened)', qty: 300, unit: 'ml', grams: 300, cal: 45, p: 1.8, c: 1.8, f: 3.3, fib: 0.9 },
      { foodId: 'apple', name: 'Apple', qty: 1, unit: 'apple', grams: 182, cal: 95, p: 0.5, c: 25.1, f: 0.4, fib: 4.4 },
    ],
  };

  for (let daysAgo = 13; daysAgo >= 0; daysAgo--) {
    const date = shiftIsoDate(today, -daysAgo);
    const createdAt = `${date}T12:00:00.000Z`;
    const isToday = daysAgo === 0;

    // Slight natural daily variation
    const scale = isToday ? 1 : 0.88 + ((daysAgo * 17) % 24) / 100;
    const mealsToAdd: Array<{ type: MealType; preset: typeof breakfastPresets[number] }> = [
      { type: 'breakfast', preset: breakfastPresets[daysAgo % 2] },
      { type: 'lunch', preset: lunchPresets[(daysAgo + 1) % 2] },
      { type: 'snack', preset: snackPreset },
    ];
    // Leave dinner open on today so user can try logging dinner right away!
    if (!isToday) {
      mealsToAdd.push({ type: 'dinner', preset: dinnerPresets[daysAgo % 2] });
    }

    for (const m of mealsToAdd) {
      const mealId = newId('meal');
      insertMeal.run(mealId, date, m.type, m.preset.title, m.preset.raw, null, createdAt);
      for (const it of m.preset.items) {
        const g = Math.round(it.grams * scale);
        const factor = g / it.grams;
        const per100g = {
          calories: Math.round((it.cal / it.grams) * 100),
          protein: roundMacro((it.p / it.grams) * 100),
          carbs: roundMacro((it.c / it.grams) * 100),
          fat: roundMacro((it.f / it.grams) * 100),
          fiber: roundMacro((it.fib / it.grams) * 100),
        };
        insertItem.run(
          newId('mi'),
          mealId,
          it.foodId,
          it.name,
          it.unit === 'g' || it.unit === 'ml' ? g : it.qty,
          it.unit,
          g,
          Math.round(it.cal * factor),
          roundMacro(it.p * factor),
          roundMacro(it.c * factor),
          roundMacro(it.f * factor),
          roundMacro(it.fib * factor),
          JSON.stringify(per100g)
        );
      }
    }

    insertWater.run(date, isToday ? 1750 : 2250 + ((daysAgo * 250) % 1000));
    const weight = roundMacro(77.4 + (13 - daysAgo) * 0.06 + Math.sin(daysAgo) * 0.2);
    insertWeight.run(newId('wt'), date, weight, daysAgo === 0 ? 'Morning check-in' : null);
  }

  // Seed realistic training history over past 14 days (showing clear progression + PRs)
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
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  const seededWorkouts = [
    {
      daysAgo: 12,
      name: 'Push Day (Hypertrophy)',
      tpl: 'tpl-push',
      duration: 62,
      kcal: 380,
      exercises: [
        { id: 'ex-bench-press', name: 'Barbell Bench Press', mg: 'Chest', sets: [[80, 8, 8], [80, 8, 8.5], [82.5, 6, 9]] },
        { id: 'ex-incline-db-press', name: 'Incline Dumbbell Press', mg: 'Chest', sets: [[28, 10, 8], [28, 9, 8.5], [28, 8, 9]] },
        { id: 'ex-lateral-raise', name: 'Dumbbell Lateral Raise', mg: 'Shoulders', sets: [[10, 15, 8], [10, 14, 9], [10, 12, 9.5]] },
        { id: 'ex-tricep-pushdown', name: 'Cable Tricep Pushdown', mg: 'Arms', sets: [[25, 12, 8], [27.5, 10, 8.5], [27.5, 10, 9]] },
      ],
    },
    {
      daysAgo: 10,
      name: 'Pull Day (Back & Biceps)',
      tpl: 'tpl-pull',
      duration: 58,
      kcal: 350,
      exercises: [
        { id: 'ex-pullup', name: 'Pull-Ups', mg: 'Back', sets: [[78, 9, 8], [78, 8, 8.5], [78, 7, 9]] },
        { id: 'ex-barbell-row', name: 'Barbell Bent-Over Row', mg: 'Back', sets: [[70, 10, 8], [75, 8, 8.5], [75, 8, 9]] },
        { id: 'ex-face-pull', name: 'Face Pulls', mg: 'Back', sets: [[18, 15, 8], [20, 14, 8.5], [20, 12, 9]] },
        { id: 'ex-hammer-curl', name: 'Dumbbell Hammer Curl', mg: 'Arms', sets: [[14, 12, 8], [16, 10, 8.5], [16, 9, 9]] },
      ],
    },
    {
      daysAgo: 8,
      name: 'Leg Day (Strength)',
      tpl: 'tpl-legs',
      duration: 68,
      kcal: 470,
      exercises: [
        { id: 'ex-back-squat', name: 'Barbell Back Squat', mg: 'Legs', sets: [[105, 6, 8], [110, 6, 8.5], [110, 5, 9]] },
        { id: 'ex-rdl', name: 'Romanian Deadlift (RDL)', mg: 'Legs', sets: [[90, 8, 8], [95, 8, 8.5], [95, 8, 9]] },
        { id: 'ex-leg-press', name: 'Leg Press', mg: 'Legs', sets: [[180, 12, 8], [200, 10, 8.5], [200, 10, 9]] },
        { id: 'ex-calf-raise', name: 'Standing Calf Raise', mg: 'Legs', sets: [[70, 15, 8], [70, 14, 9], [70, 13, 9]] },
      ],
    },
    {
      daysAgo: 5,
      name: 'Push Day (Hypertrophy)',
      tpl: 'tpl-push',
      duration: 64,
      kcal: 405,
      exercises: [
        { id: 'ex-bench-press', name: 'Barbell Bench Press', mg: 'Chest', sets: [[82.5, 8, 8], [85, 7, 9], [85, 6, 9.5]], pr: true },
        { id: 'ex-incline-db-press', name: 'Incline Dumbbell Press', mg: 'Chest', sets: [[30, 9, 8], [30, 9, 8.5], [30, 8, 9]], pr: true },
        { id: 'ex-db-shoulder-press', name: 'Seated Dumbbell Press', mg: 'Shoulders', sets: [[24, 10, 8], [24, 9, 8.5], [24, 8, 9]] },
        { id: 'ex-lateral-raise', name: 'Dumbbell Lateral Raise', mg: 'Shoulders', sets: [[12, 14, 8.5], [12, 12, 9], [12, 12, 9.5]] },
        { id: 'ex-tricep-pushdown', name: 'Cable Tricep Pushdown', mg: 'Arms', sets: [[27.5, 12, 8], [30, 10, 9], [30, 10, 9]] },
      ],
    },
    {
      daysAgo: 3,
      name: 'Pull Day (Back & Biceps)',
      tpl: 'tpl-pull',
      duration: 60,
      kcal: 375,
      exercises: [
        { id: 'ex-pullup', name: 'Pull-Ups', mg: 'Back', sets: [[80, 9, 8], [80, 9, 8.5], [80, 8, 9]] },
        { id: 'ex-barbell-row', name: 'Barbell Bent-Over Row', mg: 'Back', sets: [[75, 10, 8], [80, 8, 8.5], [80, 8, 9]], pr: true },
        { id: 'ex-seated-cable-row', name: 'Seated Cable Row', mg: 'Back', sets: [[65, 10, 8], [67.5, 10, 8.5], [67.5, 9, 9]] },
        { id: 'ex-hammer-curl', name: 'Dumbbell Hammer Curl', mg: 'Arms', sets: [[16, 12, 8], [16, 11, 9], [16, 10, 9.5]] },
      ],
    },
    {
      daysAgo: 1,
      name: 'Leg Day (Strength)',
      tpl: 'tpl-legs',
      duration: 71,
      kcal: 495,
      exercises: [
        { id: 'ex-back-squat', name: 'Barbell Back Squat', mg: 'Legs', sets: [[110, 6, 8], [115, 6, 8.5], [117.5, 5, 9.5]], pr: true },
        { id: 'ex-rdl', name: 'Romanian Deadlift (RDL)', mg: 'Legs', sets: [[95, 9, 8], [100, 8, 8.5], [100, 8, 9]], pr: true },
        { id: 'ex-leg-press', name: 'Leg Press', mg: 'Legs', sets: [[200, 12, 8], [210, 10, 9], [210, 10, 9]] },
        { id: 'ex-leg-curl', name: 'Lying Leg Curl', mg: 'Legs', sets: [[45, 12, 8], [47.5, 10, 8.5], [47.5, 10, 9]] },
      ],
    },
  ];

  for (const w of seededWorkouts) {
    const date = shiftIsoDate(today, -w.daysAgo);
    const wId = newId('wk');
    let volume = 0;
    let totalSets = 0;
    let prCount = 0;
    for (const ex of w.exercises) {
      totalSets += ex.sets.length;
      for (const [wt, reps] of ex.sets) {
        volume += wt * reps;
      }
      if (ex.pr) prCount += 1;
    }

    insertWorkout.run(
      wId,
      date,
      w.name,
      w.tpl,
      w.duration,
      w.kcal,
      'Strong energy and clean tempo throughout.',
      Math.round(volume),
      totalSets,
      prCount,
      `${date}T17:30:00.000Z`
    );

    w.exercises.forEach((ex, idx) => {
      const weId = newId('we');
      insertWE.run(weId, wId, ex.id, ex.name, ex.mg, 0, idx);
      ex.sets.forEach(([wt, reps, rpe], sIdx) => {
        const isPr = ex.pr && sIdx === ex.sets.length - 1 ? 1 : 0;
        insertSet.run(newId('ws'), weId, sIdx + 1, 'working', wt, reps, rpe, null, null, isPr);
      });
    });
  }
}

export function clearAllData(db: DatabaseSync): void {
  db.exec(`
    DELETE FROM meal_items;
    DELETE FROM meals;
    DELETE FROM water_logs;
    DELETE FROM weight_logs;
    DELETE FROM workout_sets;
    DELETE FROM workout_exercises;
    DELETE FROM workouts;
    DELETE FROM custom_foods;
  `);
}

export function getCustomFoods(db: DatabaseSync): FoodItem[] {
  const rows = db.prepare('SELECT * FROM custom_foods ORDER BY name ASC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    aliases: JSON.parse(String(r.aliases_json || '[]')),
    category: (String(r.category) as FoodCategory) || 'snack',
    per100g: {
      calories: Number(r.cal_100g),
      protein: Number(r.protein_100g),
      carbs: Number(r.carbs_100g),
      fat: Number(r.fat_100g),
      fiber: Number(r.fiber_100g),
    },
    defaultServingGrams: Number(r.default_serving_grams),
    defaultUnitLabel: String(r.default_unit_label),
    isLiquid: Boolean(r.is_liquid),
    isCustom: true,
  }));
}

export function getProfile(db: DatabaseSync): ProfileRecord {
  const r = db.prepare('SELECT * FROM profile WHERE id = 1').get() as Record<string, unknown>;
  return {
    id: Number(r.id),
    name: String(r.name),
    age: Number(r.age),
    sex: r.sex as ProfileRecord['sex'],
    heightCm: Number(r.height_cm),
    weightKg: Number(r.weight_kg),
    activityLevel: r.activity_level as ProfileRecord['activityLevel'],
    goal: r.goal as ProfileRecord['goal'],
    unit: r.unit as ProfileRecord['unit'],
    calorieTarget: Number(r.calorie_target),
    proteinTarget: Number(r.protein_target),
    carbsTarget: Number(r.carbs_target),
    fatTarget: Number(r.fat_target),
    fiberTarget: Number(r.fiber_target),
    waterTargetMl: Number(r.water_target_ml),
    restTimerDefaultSec: Number(r.rest_timer_default_sec),
    updatedAt: String(r.updated_at),
  };
}
