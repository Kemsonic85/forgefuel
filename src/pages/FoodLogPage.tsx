import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Database,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  FoodItem,
  Meal,
  MealItem,
  MealType,
  ParsedFoodEntry,
  Profile,
} from '../types';
import { formatDateHeading, mealTypeLabel, round1 } from '../lib/format';
import { Modal } from '../components/Modal';
import { MacroBar } from '../components/MacroRing';

const EXAMPLE_MEALS = [
  '3 scrambled eggs, 2 slices sourdough toast, 1 tbsp butter, 1 banana',
  '200g grilled chicken breast, 1 cup white rice, 1 cup broccoli, 1 tbsp olive oil',
  '1 scoop whey protein, 300ml almond milk, 60g oats, 80g blueberries',
  '1 chicken burrito bowl, half avocado, diet coke',
];

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export function FoodLogPage({
  date,
  profile,
  meals,
  initialMealType,
  pendingParseText,
  onClearPendingParse,
  onRefresh,
  notify,
}: {
  date: string;
  profile: Profile;
  meals: Meal[];
  initialMealType: MealType;
  pendingParseText: string | null;
  onClearPendingParse: () => void;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error', text: string) => void;
}) {
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [mealTitle, setMealTitle] = useState('');
  const [inputText, setInputText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsedItems, setParsedItems] = useState<ParsedFoodEntry[]>([]);
  const [lastRawInput, setLastRawInput] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Food search & custom food modals
  const [searchOpen, setSearchOpen] = useState(false);
  const [foodQuery, setFoodQuery] = useState('');
  const [foodResults, setFoodResults] = useState<FoodItem[]>([]);
  const [searching, setSearching] = useState(false);

  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customForm, setCustomForm] = useState({
    name: '',
    category: 'snack',
    servingGrams: 100,
    unitLabel: 'serving',
    caloriesPerServing: 200,
    proteinPerServing: 15,
    carbsPerServing: 20,
    fatPerServing: 7,
    fiberPerServing: 2,
  });

  useEffect(() => {
    setMealType(initialMealType);
  }, [initialMealType]);

  const handleAnalyze = async (textOverride?: string) => {
    const text = (textOverride ?? inputText).trim();
    if (!text) return;
    setParsing(true);
    try {
      const res = await api.parseMeal(text);
      setParsedItems(res.items);
      setLastRawInput(text);
      if (!mealTitle.trim()) {
        const firstTwo = res.items
          .slice(0, 2)
          .map((i) => i.name.replace(/\s*\([^)]*\)/g, ''))
          .join(' & ');
        setMealTitle(firstTwo || 'Logged Meal');
      }
      if (res.unrecognized.length > 0) {
        notify('error', `Matched ${res.items.length - res.unrecognized.length} items. Review ${res.unrecognized.length} unmatched.`);
      } else {
        notify('success', `Recognized ${res.items.length} food item${res.items.length === 1 ? '' : 's'}!`);
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to parse meal');
    } finally {
      setParsing(false);
    }
  };

  useEffect(() => {
    if (pendingParseText) {
      setInputText(pendingParseText);
      void handleAnalyze(pendingParseText);
      onClearPendingParse();
    }
  }, [pendingParseText]);

  useEffect(() => {
    if (!searchOpen) return;
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.searchFoods(foodQuery);
        if (!cancelled) setFoodResults(res.items);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchOpen, foodQuery]);

  const draftTotals = useMemo(
    () =>
      parsedItems.reduce(
        (acc, it) => ({
          calories: Math.round(acc.calories + it.calories),
          protein: round1(acc.protein + it.protein),
          carbs: round1(acc.carbs + it.carbs),
          fat: round1(acc.fat + it.fat),
          fiber: round1(acc.fiber + it.fiber),
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
      ),
    [parsedItems]
  );

  const dayTotals = useMemo(
    () =>
      meals.reduce(
        (acc, m) => ({
          calories: Math.round(acc.calories + m.totals.calories),
          protein: round1(acc.protein + m.totals.protein),
          carbs: round1(acc.carbs + m.totals.carbs),
          fat: round1(acc.fat + m.totals.fat),
          fiber: round1(acc.fiber + m.totals.fiber),
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
      ),
    [meals]
  );

  const updateItemGrams = (id: string, grams: number) => {
    const safeG = Math.max(1, Math.min(5000, grams || 0));
    setParsedItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const hasBase = it.per100g.calories > 0 || it.per100g.protein > 0 || it.per100g.carbs > 0 || it.per100g.fat > 0;
        if (!hasBase) return { ...it, grams: safeG };
        const factor = safeG / 100;
        return {
          ...it,
          grams: safeG,
          quantity: safeG,
          unit: 'g',
          calories: Math.round(it.per100g.calories * factor),
          protein: round1(it.per100g.protein * factor),
          carbs: round1(it.per100g.carbs * factor),
          fat: round1(it.per100g.fat * factor),
          fiber: round1(it.per100g.fiber * factor),
        };
      })
    );
  };

  const updateItemField = (id: string, field: 'calories' | 'protein' | 'carbs' | 'fat' | 'name', value: string | number) => {
    setParsedItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        if (field === 'name') return { ...it, name: String(value) };
        const num = Math.max(0, Number(value) || 0);
        return { ...it, [field]: num, matched: true };
      })
    );
  };

  const swapAlternative = (entryId: string, altFoodId: string) => {
    const entry = parsedItems.find((i) => i.id === entryId);
    const alt = entry?.alternatives.find((a) => a.foodId === altFoodId);
    if (!entry || !alt) return;
    const factor = 100 / Math.max(1, alt.grams);
    setParsedItems((prev) =>
      prev.map((it) =>
        it.id === entryId
          ? {
              ...it,
              foodId: alt.foodId,
              name: alt.name,
              grams: alt.grams,
              calories: alt.calories,
              protein: alt.protein,
              carbs: alt.carbs,
              fat: alt.fat,
              fiber: alt.fiber,
              confidence: 'high',
              matched: true,
              per100g: {
                calories: Math.round(alt.calories * factor),
                protein: round1(alt.protein * factor),
                carbs: round1(alt.carbs * factor),
                fat: round1(alt.fat * factor),
                fiber: round1(alt.fiber * factor),
              },
            }
          : it
      )
    );
  };

  const addFoodFromSearch = (food: FoodItem) => {
    const g = food.defaultServingGrams;
    const factor = g / 100;
    const newItem: ParsedFoodEntry = {
      id: `db-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      rawText: food.name,
      foodId: food.id,
      name: food.name,
      quantity: 1,
      unit: food.defaultUnitLabel,
      grams: g,
      calories: Math.round(food.per100g.calories * factor),
      protein: round1(food.per100g.protein * factor),
      carbs: round1(food.per100g.carbs * factor),
      fat: round1(food.per100g.fat * factor),
      fiber: round1(food.per100g.fiber * factor),
      confidence: 'high',
      matched: true,
      per100g: { ...food.per100g },
      alternatives: [],
    };
    setParsedItems((prev) => [...prev, newItem]);
    if (!mealTitle.trim()) setMealTitle(food.name.replace(/\s*\([^)]*\)/g, ''));
    setSearchOpen(false);
    notify('success', `Added ${food.name} to meal draft`);
  };

  const handleSaveMeal = async () => {
    if (parsedItems.length === 0) return;
    setSaving(true);
    try {
      const items: MealItem[] = parsedItems.map((it) => ({
        foodId: it.foodId,
        name: it.name,
        quantity: it.quantity,
        unit: it.unit,
        grams: Math.max(1, it.grams),
        calories: it.calories,
        protein: it.protein,
        carbs: it.carbs,
        fat: it.fat,
        fiber: it.fiber,
        per100g: it.per100g,
      }));
      await api.createMeal({
        date,
        mealType,
        title: mealTitle.trim() || mealTypeLabel(mealType),
        rawInput: lastRawInput || null,
        items,
      });
      setParsedItems([]);
      setInputText('');
      setMealTitle('');
      setLastRawInput('');
      setPhotoPreview(null);
      await onRefresh();
      notify('success', `Logged ${mealTypeLabel(mealType)} (${draftTotals.calories} kcal)`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save meal');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customForm.name.trim()) return;
    try {
      const created = await api.createFood(customForm);
      addFoodFromSearch(created);
      setCustomModalOpen(false);
      setCustomForm({
        name: '',
        category: 'snack',
        servingGrams: 100,
        unitLabel: 'serving',
        caloriesPerServing: 200,
        proteinPerServing: 15,
        carbsPerServing: 20,
        fatPerServing: 7,
        fiberPerServing: 2,
      });
      notify('success', `Saved "${created.name}" to your food library`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save custom food');
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);

    // Helpful filename cue if descriptive (never faking vision AI)
    const hint = file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b(img|photo|image|dsc|\d+)\b/gi, '')
      .trim();
    if (hint.length >= 3 && !inputText.trim()) {
      setInputText(hint);
    }
  };

  const handleDeleteMeal = async (id: string, title: string) => {
    try {
      await api.deleteMeal(id);
      await onRefresh();
      notify('success', `Removed "${title}"`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete meal');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            {formatDateHeading(date)} Nutrition
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold sm:text-3xl">Food Log & Macro Recognition</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition hover:bg-[var(--surface-hover)]"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <Search className="h-3.5 w-3.5" /> Browse Food DB
          </button>
          <button
            type="button"
            onClick={() => setCustomModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition hover:bg-[var(--surface-hover)]"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <Plus className="h-3.5 w-3.5" /> Custom Food
          </button>
        </div>
      </div>

      {/* Compact Daily Progress Strip */}
      <section className="card grid grid-cols-2 gap-4 p-4 sm:grid-cols-5" aria-label="Daily nutrition totals">
        <div className="col-span-2 flex flex-col justify-center sm:col-span-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
            Calories
          </span>
          <p className="tabular text-xl font-extrabold">
            {dayTotals.calories}
            <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {' '}
              / {profile.calorieTarget}
            </span>
          </p>
        </div>
        <MacroBar label="Protein" value={dayTotals.protein} target={profile.proteinTarget} color="var(--protein)" />
        <MacroBar label="Carbs" value={dayTotals.carbs} target={profile.carbsTarget} color="var(--carbs)" />
        <MacroBar label="Fat" value={dayTotals.fat} target={profile.fatTarget} color="var(--fat)" />
        <MacroBar label="Fiber" value={dayTotals.fiber} target={profile.fiberTarget} color="var(--fiber)" />
      </section>

      {/* Natural Language Macro Analyzer Card */}
      <section className="card p-5" aria-label="Smart meal parser">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold">Describe your meal</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Instant offline parser recognizes portions, units, fractions & cooking methods.
              </p>
            </div>
          </div>

          {/* Meal Type Segmented Control */}
          <div
            className="flex rounded-xl border p-0.5"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            role="tablist"
            aria-label="Meal type"
          >
            {MEAL_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={mealType === type}
                onClick={() => setMealType(type)}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold transition"
                style={{
                  backgroundColor: mealType === type ? 'var(--surface)' : 'transparent',
                  color: mealType === type ? 'var(--accent)' : 'var(--text-secondary)',
                  boxShadow: mealType === type ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                {mealTypeLabel(type)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-9">
            <label htmlFor="meal-nlp-input" className="sr-only">
              Meal description
            </label>
            <textarea
              id="meal-nlp-input"
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  void handleAnalyze();
                }
              }}
              placeholder="e.g. 200g grilled chicken breast, 150g white rice, 1 cup steamed broccoli, 1 tbsp olive oil"
              className="w-full resize-none rounded-xl border bg-transparent p-3.5 text-sm outline-none transition focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Quick try:
              </span>
              {EXAMPLE_MEALS.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setInputText(ex);
                    void handleAnalyze(ex);
                  }}
                  className="max-w-[230px] truncate rounded-full border px-2.5 py-1 text-[11px] font-medium transition hover:border-[var(--accent)]"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-secondary)' }}
                  title={ex}
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          {/* Photo Attach Box */}
          <div className="lg:col-span-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
              aria-label="Upload meal photo reference"
            />
            {photoPreview ? (
              <div className="relative h-full min-h-[112px] overflow-hidden rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                <img src={photoPreview} alt="Uploaded meal preview" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotoPreview(null)}
                  className="absolute right-1.5 top-1.5 rounded-lg bg-black/65 px-2 py-1 text-[10px] font-bold text-white"
                >
                  Remove
                </button>
                <p className="absolute inset-x-0 bottom-0 bg-black/65 px-2 py-1 text-[10px] text-white">
                  Photo saved as reference; type foods to recognize macros.
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-full min-h-[112px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed p-3 text-center transition hover:border-[var(--accent)]"
                style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg)' }}
              >
                <Camera className="h-5 w-5" style={{ color: 'var(--accent)' }} />
                <span className="text-xs font-semibold">Attach Meal Photo</span>
                <span className="text-[10px] leading-tight" style={{ color: 'var(--text-muted)' }}>
                  Visual reference (describe foods for local macro match)
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Tip: Press <kbd className="rounded border px-1 py-0.5 text-[10px]" style={{ borderColor: 'var(--border)' }}>Ctrl</kbd>+
            <kbd className="rounded border px-1 py-0.5 text-[10px]" style={{ borderColor: 'var(--border)' }}>Enter</kbd> to analyze
          </span>
          <button
            type="button"
            disabled={parsing || !inputText.trim()}
            onClick={() => void handleAnalyze()}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            {parsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {parsing ? 'Analyzing...' : 'Recognize Macros'}
          </button>
        </div>

        {/* Parsed Draft Review */}
        {parsedItems.length > 0 && (
          <div
            className="mt-5 rounded-xl border p-4"
            style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg)' }}
          >
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-1 flex-col gap-1 sm:max-w-sm">
                <label htmlFor="meal-title-input" className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                  Meal Title
                </label>
                <input
                  id="meal-title-input"
                  type="text"
                  value={mealTitle}
                  onChange={(e) => setMealTitle(e.target.value)}
                  className="rounded-lg border px-3 py-1.5 text-sm font-semibold outline-none focus:border-[var(--accent)]"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="tabular rounded-lg px-2.5 py-1.5 font-extrabold" style={{ backgroundColor: 'var(--surface)' }}>
                  {draftTotals.calories} kcal
                </span>
                <span className="tabular font-bold" style={{ color: 'var(--protein)' }}>
                  P {draftTotals.protein}g
                </span>
                <span className="tabular font-bold" style={{ color: 'var(--carbs)' }}>
                  C {draftTotals.carbs}g
                </span>
                <span className="tabular font-bold" style={{ color: 'var(--fat)' }}>
                  F {draftTotals.fat}g
                </span>
                <span className="tabular font-bold" style={{ color: 'var(--fiber)' }}>
                  Fib {draftTotals.fiber}g
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {parsedItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border p-3"
                  style={{ backgroundColor: 'var(--surface)', borderColor: item.matched ? 'var(--border)' : 'var(--carbs)' }}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateItemField(item.id, 'name', e.target.value)}
                          className="min-w-[160px] flex-1 bg-transparent text-sm font-bold outline-none"
                          aria-label="Food name"
                        />
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                          style={{
                            backgroundColor:
                              !item.matched || item.confidence === 'low'
                                ? 'var(--carbs-soft)'
                                : item.confidence === 'high'
                                ? 'var(--fiber-soft)'
                                : 'var(--protein-soft)',
                            color:
                              !item.matched || item.confidence === 'low'
                                ? 'var(--carbs)'
                                : item.confidence === 'high'
                                ? 'var(--fiber)'
                                : 'var(--protein)',
                          }}
                        >
                          {!item.matched ? (
                            <>
                              <AlertTriangle className="h-2.5 w-2.5" /> Unmatched
                            </>
                          ) : (
                            item.confidence
                          )}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        From: &ldquo;{item.rawText}&rdquo;
                      </p>
                    </div>

                    <div className="grid grid-cols-5 items-end gap-2 sm:flex sm:items-center">
                      <label className="flex flex-col text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        Grams
                        <input
                          type="number"
                          min={1}
                          value={item.grams}
                          onChange={(e) => updateItemGrams(item.id, Number(e.target.value))}
                          className="tabular mt-0.5 w-16 rounded-lg border bg-transparent px-2 py-1 text-xs font-bold outline-none focus:border-[var(--accent)]"
                          style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                        />
                      </label>
                      <label className="flex flex-col text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        kcal
                        <input
                          type="number"
                          min={0}
                          value={item.calories}
                          onChange={(e) => updateItemField(item.id, 'calories', e.target.value)}
                          className="tabular mt-0.5 w-16 rounded-lg border bg-transparent px-2 py-1 text-xs font-bold outline-none focus:border-[var(--accent)]"
                          style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                        />
                      </label>
                      <label className="flex flex-col text-[10px] font-semibold" style={{ color: 'var(--protein)' }}>
                        P (g)
                        <input
                          type="number"
                          min={0}
                          step="0.1"
                          value={item.protein}
                          onChange={(e) => updateItemField(item.id, 'protein', e.target.value)}
                          className="tabular mt-0.5 w-14 rounded-lg border bg-transparent px-2 py-1 text-xs font-bold outline-none focus:border-[var(--protein)]"
                          style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                        />
                      </label>
                      <label className="flex flex-col text-[10px] font-semibold" style={{ color: 'var(--carbs)' }}>
                        C (g)
                        <input
                          type="number"
                          min={0}
                          step="0.1"
                          value={item.carbs}
                          onChange={(e) => updateItemField(item.id, 'carbs', e.target.value)}
                          className="tabular mt-0.5 w-14 rounded-lg border bg-transparent px-2 py-1 text-xs font-bold outline-none focus:border-[var(--carbs)]"
                          style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                        />
                      </label>
                      <label className="flex flex-col text-[10px] font-semibold" style={{ color: 'var(--fat)' }}>
                        F (g)
                        <input
                          type="number"
                          min={0}
                          step="0.1"
                          value={item.fat}
                          onChange={(e) => updateItemField(item.id, 'fat', e.target.value)}
                          className="tabular mt-0.5 w-14 rounded-lg border bg-transparent px-2 py-1 text-xs font-bold outline-none focus:border-[var(--fat)]"
                          style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setParsedItems((prev) => prev.filter((x) => x.id !== item.id))}
                        className="hidden rounded-lg p-1.5 opacity-60 transition hover:bg-[var(--fat-soft)] hover:text-[var(--fat)] hover:opacity-100 sm:block"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {item.alternatives.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t pt-2" style={{ borderColor: 'var(--border)' }}>
                      <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        Swap match:
                      </span>
                      {item.alternatives.map((alt) => (
                        <button
                          key={alt.foodId}
                          type="button"
                          onClick={() => swapAlternative(item.id, alt.foodId)}
                          className="rounded-full border px-2 py-0.5 text-[10px] font-semibold transition hover:border-[var(--accent)]"
                          style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                        >
                          {alt.name} ({alt.calories} kcal)
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition hover:bg-[var(--surface)]"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <Database className="h-3.5 w-3.5" /> Add Another Food
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setParsedItems([]);
                    setMealTitle('');
                  }}
                  className="rounded-xl px-3 py-2 text-xs font-semibold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Clear Draft
                </button>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveMeal}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <Check className="h-4 w-4" />
                {saving ? 'Saving...' : `Log to ${mealTypeLabel(mealType)}`}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Logged Meals for Selected Date */}
      <section className="space-y-4" aria-label="Logged meals history">
        {MEAL_TYPES.map((type) => {
          const bucket = meals.filter((m) => m.mealType === type);
          const cal = bucket.reduce((s, m) => s + m.totals.calories, 0);
          return (
            <div key={type} className="card p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base font-bold">{mealTypeLabel(type)}</h3>
                  <span className="tabular rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}>
                    {cal} kcal
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMealType(type);
                    document.getElementById('meal-nlp-input')?.focus();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition hover:bg-[var(--surface-muted)]"
                  style={{ color: 'var(--accent)' }}
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>

              {bucket.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  No {mealTypeLabel(type).toLowerCase()} logged for {formatDateHeading(date).toLowerCase()}.
                </p>
              ) : (
                <div className="space-y-3">
                  {bucket.map((meal) => (
                    <div
                      key={meal.id}
                      className="rounded-xl border p-3.5"
                      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold">{meal.title}</p>
                          <p className="tabular mt-0.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                            <strong>{meal.totals.calories} kcal</strong> ·{' '}
                            <span style={{ color: 'var(--protein)' }}>P {meal.totals.protein}g</span> ·{' '}
                            <span style={{ color: 'var(--carbs)' }}>C {meal.totals.carbs}g</span> ·{' '}
                            <span style={{ color: 'var(--fat)' }}>F {meal.totals.fat}g</span> ·{' '}
                            <span style={{ color: 'var(--fiber)' }}>Fib {meal.totals.fiber}g</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteMeal(meal.id, meal.title)}
                          className="rounded-lg p-1.5 opacity-60 transition hover:bg-[var(--fat-soft)] hover:text-[var(--fat)] hover:opacity-100"
                          aria-label={`Delete ${meal.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-2.5 divide-y border-t" style={{ borderColor: 'var(--border)' }}>
                        {meal.items.map((it, idx) => (
                          <div key={it.id ?? idx} className="flex items-center justify-between py-1.5 text-xs" style={{ borderColor: 'var(--border)' }}>
                            <span className="truncate pr-2">
                              {it.name}{' '}
                              <span className="tabular" style={{ color: 'var(--text-muted)' }}>
                                ({Math.round(it.grams)}g)
                              </span>
                            </span>
                            <span className="tabular shrink-0" style={{ color: 'var(--text-secondary)' }}>
                              {Math.round(it.calories)} kcal · P {round1(it.protein)} C {round1(it.carbs)} F {round1(it.fat)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Food Database Search Modal */}
      <Modal open={searchOpen} title="Search Nutrition Database" onClose={() => setSearchOpen(false)} wide>
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={foodQuery}
              onChange={(e) => setFoodQuery(e.target.value)}
              placeholder="Search chicken, oats, avocado, whey..."
              autoFocus
              className="w-full rounded-xl border bg-transparent py-2.5 pl-9 pr-4 text-sm outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </div>
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {searching ? (
              <p className="py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                Searching foods...
              </p>
            ) : foodResults.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm font-semibold">No matching food found</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setCustomForm((f) => ({ ...f, name: foodQuery }));
                    setCustomModalOpen(true);
                  }}
                  className="mt-2 text-xs font-bold hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  + Create &ldquo;{foodQuery}&rdquo; as a custom food
                </button>
              </div>
            ) : (
              foodResults.map((food) => {
                const factor = food.defaultServingGrams / 100;
                return (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => addFoodFromSearch(food)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition hover:border-[var(--accent)]"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">
                        {food.name}{' '}
                        {food.isCustom && (
                          <span className="ml-1 rounded px-1.5 py-0.5 text-[10px]" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}>
                            Custom
                          </span>
                        )}
                      </p>
                      <p className="tabular text-xs" style={{ color: 'var(--text-muted)' }}>
                        Per {food.defaultServingGrams}g ({food.defaultUnitLabel}) · P {round1(food.per100g.protein * factor)}g · C{' '}
                        {round1(food.per100g.carbs * factor)}g · F {round1(food.per100g.fat * factor)}g
                      </p>
                    </div>
                    <span className="tabular shrink-0 text-xs font-extrabold" style={{ color: 'var(--accent)' }}>
                      {Math.round(food.per100g.calories * factor)} kcal +
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </Modal>

      {/* Custom Food Modal */}
      <Modal open={customModalOpen} title="Add Custom Food" onClose={() => setCustomModalOpen(false)}>
        <form onSubmit={handleCreateCustomFood} className="space-y-3.5">
          <div>
            <label htmlFor="cf-name" className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Food Name
            </label>
            <input
              id="cf-name"
              required
              type="text"
              value={customForm.name}
              onChange={(e) => setCustomForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Homemade Protein Pancake"
              className="mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)' }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Serving Weight (g)
              <input
                type="number"
                required
                min={1}
                value={customForm.servingGrams}
                onChange={(e) => setCustomForm((f) => ({ ...f, servingGrams: Number(e.target.value) }))}
                className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                style={{ borderColor: 'var(--border)' }}
              />
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Unit Label
              <input
                type="text"
                required
                value={customForm.unitLabel}
                onChange={(e) => setCustomForm((f) => ({ ...f, unitLabel: e.target.value }))}
                className="mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                style={{ borderColor: 'var(--border)' }}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Calories (kcal)
              <input
                type="number"
                min={0}
                value={customForm.caloriesPerServing}
                onChange={(e) => setCustomForm((f) => ({ ...f, caloriesPerServing: Number(e.target.value) }))}
                className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                style={{ borderColor: 'var(--border)' }}
              />
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--protein)' }}>
              Protein (g)
              <input
                type="number"
                min={0}
                step="0.1"
                value={customForm.proteinPerServing}
                onChange={(e) => setCustomForm((f) => ({ ...f, proteinPerServing: Number(e.target.value) }))}
                className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--protein)]"
                style={{ borderColor: 'var(--border)' }}
              />
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--carbs)' }}>
              Carbs (g)
              <input
                type="number"
                min={0}
                step="0.1"
                value={customForm.carbsPerServing}
                onChange={(e) => setCustomForm((f) => ({ ...f, carbsPerServing: Number(e.target.value) }))}
                className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--carbs)]"
                style={{ borderColor: 'var(--border)' }}
              />
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--fat)' }}>
              Fat (g)
              <input
                type="number"
                min={0}
                step="0.1"
                value={customForm.fatPerServing}
                onChange={(e) => setCustomForm((f) => ({ ...f, fatPerServing: Number(e.target.value) }))}
                className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--fat)]"
                style={{ borderColor: 'var(--border)' }}
              />
            </label>
            <label className="text-xs font-semibold" style={{ color: 'var(--fiber)' }}>
              Fiber (g)
              <input
                type="number"
                min={0}
                step="0.1"
                value={customForm.fiberPerServing}
                onChange={(e) => setCustomForm((f) => ({ ...f, fiberPerServing: Number(e.target.value) }))}
                className="tabular mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--fiber)]"
                style={{ borderColor: 'var(--border)' }}
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCustomModalOpen(false)} className="rounded-xl px-4 py-2 text-xs font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl px-5 py-2 text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Save & Add to Meal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
