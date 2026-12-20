import type { MealType, WeightUnit } from '../types';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftIsoDate(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatDateHeading(iso: string): string {
  const today = getTodayIso();
  if (iso === today) return 'Today';
  if (iso === shiftIsoDate(today, -1)) return 'Yesterday';
  if (iso === shiftIsoDate(today, 1)) return 'Tomorrow';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatShortDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, { weekday: 'narrow' });
}

export function displayWeight(weightKg: number, unit: WeightUnit): number {
  if (unit === 'lb') return Math.round(weightKg * 2.20462262 * 10) / 10;
  return Math.round(weightKg * 10) / 10;
}

export function toKg(value: number, unit: WeightUnit): number {
  if (unit === 'lb') return Math.round((value / 2.20462262) * 100) / 100;
  return value;
}

export function formatVolume(volumeKg: number, unit: WeightUnit): string {
  const val = unit === 'lb' ? Math.round(volumeKg * 2.20462262) : Math.round(volumeKg);
  return `${val.toLocaleString()} ${unit}`;
}

export function mealTypeLabel(type: MealType): string {
  switch (type) {
    case 'breakfast':
      return 'Breakfast';
    case 'lunch':
      return 'Lunch';
    case 'dinner':
      return 'Dinner';
    case 'snack':
      return 'Snacks';
  }
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
