export type Sex = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type GoalType = 'cut' | 'maintain' | 'lean_bulk';
export type WeightUnit = 'kg' | 'lb';

export interface MacroTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9,
};

export function calculateBMR(params: {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
}): number {
  const base = 10 * params.weightKg + 6.25 * params.heightCm - 5 * params.age;
  if (params.sex === 'male') return Math.round(base + 5);
  if (params.sex === 'female') return Math.round(base - 161);
  return Math.round(base - 78);
}

export function calculateTDEE(params: {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  activityLevel: ActivityLevel;
}): number {
  const bmr = calculateBMR(params);
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[params.activityLevel]);
}

export function calculateRecommendedTargets(params: {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  activityLevel: ActivityLevel;
  goal: GoalType;
}): { bmr: number; tdee: number; targets: MacroTargets } {
  const bmr = calculateBMR(params);
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[params.activityLevel]);

  let calories = tdee;
  let proteinPerKg = 2.0;
  let fatShare = 0.25;

  if (params.goal === 'cut') {
    calories = Math.max(1200, Math.round(tdee - 450));
    proteinPerKg = 2.2;
    fatShare = 0.24;
  } else if (params.goal === 'lean_bulk') {
    calories = Math.round(tdee + 250);
    proteinPerKg = 1.9;
    fatShare = 0.25;
  }

  const protein = Math.round(params.weightKg * proteinPerKg);
  const fat = Math.max(40, Math.round((calories * fatShare) / 9));
  const remainingCalories = Math.max(200, calories - protein * 4 - fat * 9);
  const carbs = Math.round(remainingCalories / 4);
  const fiber = Math.max(25, Math.round((calories / 1000) * 14));

  return {
    bmr,
    tdee,
    targets: {
      calories,
      protein,
      carbs,
      fat,
      fiber,
    },
  };
}

export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  const e1rm = weightKg * (1 + Math.min(reps, 20) / 30);
  return Math.round(e1rm * 10) / 10;
}

export function kgToLb(kg: number): number {
  return Math.round(kg * 2.20462262 * 10) / 10;
}

export function lbToKg(lb: number): number {
  return Math.round((lb / 2.20462262) * 100) / 100;
}

export function roundMacro(value: number): number {
  return Math.round(value * 10) / 10;
}

export function getTodayIso(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftIsoDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getTodayIso(dt);
}
