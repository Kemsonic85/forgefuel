import type {
  AnalyticsData,
  DashboardData,
  Exercise,
  FoodItem,
  Meal,
  MealItem,
  MealType,
  ParseMealResult,
  Profile,
  WeightEntry,
  Workout,
  WorkoutExercise,
  WorkoutTemplate,
} from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore non-JSON error
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getDashboard: (date: string) => request<DashboardData>(`/api/dashboard?date=${encodeURIComponent(date)}`),
  getProfile: () => request<Profile>('/api/profile'),
  updateProfile: (payload: Partial<Profile> & { recalculateTargets?: boolean }) =>
    request<Profile>('/api/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  parseMeal: (text: string) =>
    request<ParseMealResult>('/api/macros/parse', { method: 'POST', body: JSON.stringify({ text }) }),

  searchFoods: (q: string) =>
    request<{ items: FoodItem[]; customCount: number }>(`/api/foods?q=${encodeURIComponent(q)}`),
  createFood: (payload: {
    name: string;
    category: string;
    caloriesPerServing: number;
    proteinPerServing: number;
    carbsPerServing: number;
    fatPerServing: number;
    fiberPerServing: number;
    servingGrams: number;
    unitLabel: string;
  }) => request<FoodItem>('/api/foods', { method: 'POST', body: JSON.stringify(payload) }),

  getMeals: (date: string) => request<{ date: string; meals: Meal[] }>(`/api/meals?date=${encodeURIComponent(date)}`),
  createMeal: (payload: {
    date: string;
    mealType: MealType;
    title: string;
    rawInput?: string | null;
    notes?: string | null;
    items: MealItem[];
  }) => request<Meal>('/api/meals', { method: 'POST', body: JSON.stringify(payload) }),
  deleteMeal: (id: string) => request<{ deleted: boolean }>(`/api/meals/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  updateWater: (date: string, deltaMl?: number, amountMl?: number) =>
    request<{ date: string; amountMl: number }>('/api/water', {
      method: 'POST',
      body: JSON.stringify({ date, deltaMl, amountMl }),
    }),

  getWeights: () => request<{ items: WeightEntry[] }>('/api/weights'),
  logWeight: (date: string, weightKg: number, note?: string) =>
    request<WeightEntry>('/api/weights', { method: 'POST', body: JSON.stringify({ date, weightKg, note }) }),

  getExercises: () => request<{ items: Exercise[] }>('/api/exercises'),
  createExercise: (payload: { name: string; muscleGroup: string; equipment: string; isCardio: boolean }) =>
    request<Exercise>('/api/exercises', { method: 'POST', body: JSON.stringify(payload) }),

  getTemplates: () => request<{ items: WorkoutTemplate[] }>('/api/templates'),
  createTemplate: (payload: {
    name: string;
    description: string;
    category: string;
    exercises: WorkoutTemplate['exercises'];
  }) => request<WorkoutTemplate>('/api/templates', { method: 'POST', body: JSON.stringify(payload) }),
  deleteTemplate: (id: string) =>
    request<{ deleted: boolean }>(`/api/templates/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getWorkouts: (limit = 30) => request<{ items: Workout[] }>(`/api/workouts?limit=${limit}`),
  createWorkout: (payload: {
    date: string;
    name: string;
    templateId?: string | null;
    durationMin: number;
    caloriesBurned?: number;
    notes?: string | null;
    exercises: WorkoutExercise[];
  }) => request<Workout>('/api/workouts', { method: 'POST', body: JSON.stringify(payload) }),
  deleteWorkout: (id: string) =>
    request<{ deleted: boolean }>(`/api/workouts/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getAnalytics: (range = 14) => request<AnalyticsData>(`/api/analytics?range=${range}`),

  resetDemo: () => request<{ ok: boolean; message: string }>('/api/settings/reset-demo', { method: 'POST' }),
  clearAll: () => request<{ ok: boolean; message: string }>('/api/settings/clear-all', { method: 'POST' }),
};
