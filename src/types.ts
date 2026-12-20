export type Sex = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type GoalType = 'cut' | 'maintain' | 'lean_bulk';
export type WeightUnit = 'kg' | 'lb';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface Profile {
  id: number;
  name: string;
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
  unit: WeightUnit;
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  fiberTarget: number;
  waterTargetMl: number;
  restTimerDefaultSec: number;
  bmr?: number;
  tdee?: number;
  recommendedTargets?: MacroTotals;
}

export interface FoodItem {
  id: string;
  name: string;
  aliases?: string[];
  category: string;
  per100g: MacroTotals;
  defaultServingGrams: number;
  defaultUnitLabel: string;
  isLiquid?: boolean;
  isCustom?: boolean;
}

export interface ParsedFoodEntry {
  id: string;
  rawText: string;
  foodId: string | null;
  name: string;
  quantity: number;
  unit: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  confidence: 'high' | 'medium' | 'low';
  matched: boolean;
  per100g: MacroTotals;
  alternatives: Array<{
    foodId: string;
    name: string;
    grams: number;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  }>;
}

export interface ParseMealResult {
  input: string;
  items: ParsedFoodEntry[];
  unrecognized: string[];
  totals: MacroTotals & { grams: number };
  engine: string;
}

export interface MealItem {
  id?: string;
  foodId?: string | null;
  name: string;
  quantity: number;
  unit: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  per100g?: MacroTotals | null;
}

export interface Meal {
  id: string;
  date: string;
  mealType: MealType;
  title: string;
  rawInput: string | null;
  notes: string | null;
  createdAt: string;
  items: MealItem[];
  totals: MacroTotals;
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  isCustom: boolean;
  isCardio: boolean;
  stats: {
    lastWeightKg: number;
    lastReps: number;
    lastDate: string;
    bestE1rm: number;
  } | null;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  exercises: Array<{
    exerciseId: string;
    exerciseName: string;
    targetSets: number;
    targetReps: string;
    restSeconds: number;
  }>;
}

export interface WorkoutSet {
  id?: string;
  setNumber: number;
  setType: 'warmup' | 'working' | 'drop' | 'failure';
  weightKg: number;
  reps: number;
  rpe: number | null;
  durationMin: number | null;
  distanceKm: number | null;
  completed: boolean;
  isPr?: boolean;
}

export interface WorkoutExercise {
  id?: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
  isCardio: boolean;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  date: string;
  name: string;
  templateId: string | null;
  durationMin: number;
  caloriesBurned: number;
  notes: string | null;
  totalVolumeKg: number;
  totalSets: number;
  prCount: number;
  createdAt: string;
  exercises: WorkoutExercise[];
}

export interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
  note: string | null;
}

export interface DashboardData {
  date: string;
  profile: Profile;
  totals: MacroTotals;
  trainingCaloriesBurned: number;
  trainingVolumeKg: number;
  waterMl: number;
  meals: Meal[];
  workouts: Workout[];
  recentWeights: WeightEntry[];
  loggingStreak: number;
  workoutsThisWeek: number;
  weekActivity: Array<{
    date: string;
    trained: boolean;
    loggedMeal: boolean;
  }>;
}

export interface AnalyticsData {
  range: number;
  targets: MacroTotals;
  summary: {
    loggedDays: number;
    avg: MacroTotals;
    totalWorkouts: number;
    totalVolumeKg: number;
  };
  daily: Array<{
    date: string;
    label: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    volumeKg: number;
    caloriesBurned: number;
    sessions: number;
  }>;
  muscleDistribution: Array<{ muscleGroup: string; sets: number }>;
  weightTrend: Array<{ date: string; weightKg: number }>;
  strengthProgression: Array<{
    exerciseId: string;
    exerciseName: string;
    points: Array<{ date: string; label: string; maxWeight: number; e1rm: number }>;
  }>;
}

export type PageId = 'dashboard' | 'food' | 'training' | 'progress' | 'settings';
