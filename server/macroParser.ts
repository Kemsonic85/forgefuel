import { FoodItem, NUTRITION_DATABASE } from './nutritionDb.js';
import { roundMacro } from './metrics.js';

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
  /** Per 100g reference so UI can live-recalculate when user edits grams/qty */
  per100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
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
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    grams: number;
  };
  engine: 'builtin-nlp';
}

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
  half: 0.5,
  quarter: 0.25,
  couple: 2,
  dozen: 12,
};

const UNIT_ALIASES: Record<string, string> = {
  g: 'g',
  gr: 'g',
  gram: 'g',
  grams: 'g',
  kg: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  oz: 'oz',
  ounce: 'oz',
  ounces: 'oz',
  lb: 'lb',
  lbs: 'lb',
  pound: 'lb',
  pounds: 'lb',
  ml: 'ml',
  milliliter: 'ml',
  milliliters: 'ml',
  l: 'l',
  liter: 'l',
  liters: 'l',
  cup: 'cup',
  cups: 'cup',
  tbsp: 'tbsp',
  tbs: 'tbsp',
  tablespoon: 'tbsp',
  tablespoons: 'tbsp',
  tsp: 'tsp',
  teaspoon: 'tsp',
  teaspoons: 'tsp',
  slice: 'slice',
  slices: 'slice',
  scoop: 'scoop',
  scoops: 'scoop',
  piece: 'piece',
  pieces: 'piece',
  pc: 'piece',
  pcs: 'piece',
  bowl: 'bowl',
  bowls: 'bowl',
  plate: 'plate',
  plates: 'plate',
  can: 'can',
  cans: 'can',
  bottle: 'bottle',
  bottles: 'bottle',
  glass: 'glass',
  glasses: 'glass',
  mug: 'mug',
  mugs: 'mug',
  handful: 'handful',
  handfuls: 'handful',
  serving: 'serving',
  servings: 'serving',
  strip: 'strip',
  strips: 'strip',
  fillet: 'fillet',
  fillets: 'fillet',
  breast: 'breast',
  breasts: 'breast',
  thigh: 'thigh',
  thighs: 'thigh',
  steak: 'steak',
  steaks: 'steak',
  patty: 'patty',
  patties: 'patty',
  egg: 'egg',
  eggs: 'egg',
  bar: 'bar',
  bars: 'bar',
  block: 'block',
  bagel: 'bagel',
  bagels: 'bagel',
  tortilla: 'tortilla',
  tortillas: 'tortilla',
  wrap: 'wrap',
  wraps: 'wrap',
  muffin: 'muffin',
  muffins: 'muffin',
  pancake: 'pancake',
  pancakes: 'pancake',
  waffle: 'waffle',
  waffles: 'waffle',
  sandwich: 'sandwich',
  sandwiches: 'sandwich',
  roll: 'roll',
  rolls: 'roll',
  burrito: 'burrito',
  burritos: 'burrito',
  burger: 'burger',
  burgers: 'burger',
  shot: 'shot',
  shots: 'shot',
  pint: 'pint',
  pints: 'pint',
  square: 'square',
  squares: 'square',
  date: 'date',
  dates: 'date',
  half: 'half',
  whole: 'whole',
  large: 'large',
  medium: 'medium',
  small: 'small',
  container: 'container',
  tub: 'tub',
  pouch: 'pouch',
  spear: 'spear',
  spears: 'spear',
  floret: 'floret',
  florets: 'floret',
  cake: 'cake',
  cakes: 'cake',
  chop: 'chop',
  chops: 'chop',
  tall: 'tall',
  grande: 'grande',
  venti: 'venti',
};

const GENERIC_UNIT_GRAMS: Record<string, number> = {
  g: 1,
  ml: 1,
  kg: 1000,
  l: 1000,
  oz: 28.35,
  lb: 453.6,
  cup: 200,
  tbsp: 15,
  tsp: 5,
  glass: 240,
  mug: 280,
  bottle: 500,
  can: 355,
  bowl: 280,
  plate: 320,
  slice: 32,
  piece: 60,
  scoop: 30,
  handful: 30,
  serving: 100,
};

const NOISE_WORDS = new Set([
  'of',
  'the',
  'with',
  'plus',
  'some',
  'fresh',
  'organic',
  'homemade',
  'raw',
  'cooked',
  'steamed',
  'roasted',
  'grilled',
  'baked',
  'boiled',
  'pan',
  'seared',
  'style',
  'warm',
  'cold',
  'hot',
  'iced',
  'just',
  'about',
  'around',
  'approx',
  'approximately',
  'extra',
  'my',
  'had',
  'ate',
  'for',
  'breakfast',
  'lunch',
  'dinner',
  'snack',
]);

function splitMealInput(input: string): string[] {
  const normalized = input
    .replace(/\r?\n/g, ',')
    .replace(/[;+•|]/g, ',')
    .replace(/\s*&\s*/g, ',')
    .replace(/\s+\band\b\s+/gi, ',')
    .replace(/\s+\bwith\b\s+/gi, ',')
    .replace(/\s+\bplus\b\s+/gi, ',');

  return normalized
    .split(',')
    .map((s) => s.trim().replace(/^[-*•\d.)]+\s+(?=[a-zA-Z])/, (match) => {
      // Keep leading numbers that are quantities (like "2 eggs"), only strip bullets or "1. eggs"
      if (/^[-*•]/.test(match) || /\d+\)\s/.test(match) || /\d+\.\s/.test(match)) {
        return '';
      }
      return match;
    }))
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
}

function parseFractionOrNumber(token: string): number | null {
  const lower = token.toLowerCase();
  if (NUMBER_WORDS[lower] !== undefined) return NUMBER_WORDS[lower];
  if (/^\d+\/\d+$/.test(lower)) {
    const [num, den] = lower.split('/').map(Number);
    if (den === 0) return null;
    return num / den;
  }
  const num = Number(lower);
  if (Number.isFinite(num) && num > 0) return num;
  return null;
}

function extractQuantityAndUnit(chunk: string): {
  quantity: number;
  unit: string | null;
  foodQuery: string;
  explicitUnit: boolean;
} {
  let working = chunk.trim();

  // Handle compact forms like "200g chicken" or "16oz steak" or "300ml milk"
  const compactMatch = working.match(/^(\d+(?:\.\d+)?)\s*(g|gr|kg|oz|lbs?|ml|l)\b\s*(?:of\s+)?(.+)$/i);
  if (compactMatch) {
    const qty = Number(compactMatch[1]);
    const unit = UNIT_ALIASES[compactMatch[2].toLowerCase()] ?? compactMatch[2].toLowerCase();
    return { quantity: qty, unit, foodQuery: compactMatch[3].trim(), explicitUnit: true };
  }

  // Handle trailing compact forms like "chicken breast 200g" or "Greek yogurt 170g"
  const trailingCompact = working.match(/^(.+?)\s+(\d+(?:\.\d+)?)\s*(g|gr|kg|oz|lbs?|ml|l|cups?|tbsp|tsp|slices?|scoops?|eggs?)\b$/i);
  if (trailingCompact) {
    const qty = Number(trailingCompact[2]);
    const unit = UNIT_ALIASES[trailingCompact[3].toLowerCase()] ?? trailingCompact[3].toLowerCase();
    return { quantity: qty, unit, foodQuery: trailingCompact[1].trim(), explicitUnit: true };
  }

  const tokens = working.split(/\s+/);
  let idx = 0;
  let quantity = 1;
  let foundQty = false;

  // Support "1 1/2 cups oats"
  const first = parseFractionOrNumber(tokens[0] ?? '');
  if (first !== null) {
    quantity = first;
    foundQty = true;
    idx = 1;
    if (tokens[1] && /^\d+\/\d+$/.test(tokens[1])) {
      const second = parseFractionOrNumber(tokens[1]);
      if (second !== null) {
        quantity += second;
        idx = 2;
      }
    }
  }

  // Check optional size modifier like "large", "medium", "small"
  let unit: string | null = null;
  let explicitUnit = false;
  const candidate = tokens[idx]?.toLowerCase().replace(/[.,]+$/, '');
  if (candidate && UNIT_ALIASES[candidate]) {
    unit = UNIT_ALIASES[candidate];
    explicitUnit = true;
    idx += 1;
    if (tokens[idx]?.toLowerCase() === 'of') {
      idx += 1;
    }
  } else if (candidate === 'of') {
    idx += 1;
  }

  let foodQuery = tokens.slice(idx).join(' ').trim();
  // Edge case: "2 eggs" where "eggs" got eaten as unit
  if (!foodQuery && unit) {
    foodQuery = unit;
    unit = foundQty ? unit : null;
  }

  return {
    quantity: Math.max(0.1, Math.round(quantity * 100) / 100),
    unit,
    foodQuery: foodQuery || chunk.trim(),
    explicitUnit,
  };
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[b.length];
}

function normalizeQuery(q: string): string {
  return q
    .toLowerCase()
    .replace(/[^a-z0-9\s%]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function singularize(word: string): string {
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith('oes') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('s') && word.length > 3 && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

function scoreFoodMatch(rawQuery: string, food: FoodItem): number {
  const q = normalizeQuery(rawQuery);
  if (!q) return 0;
  const qWords = q.split(' ').filter((w) => !NOISE_WORDS.has(w));
  const cleanQ = (qWords.length > 0 ? qWords : q.split(' ')).join(' ');
  const cleanSing = (qWords.length > 0 ? qWords : q.split(' ')).map(singularize).join(' ');

  const candidates = [food.name.toLowerCase().replace(/\s*\([^)]*\)/g, '').trim(), ...food.aliases.map((a) => a.toLowerCase())];

  let best = 0;

  for (const cand of candidates) {
    if (cand === q || cand === cleanQ || cand === cleanSing) {
      best = Math.max(best, 100);
    } else if (cand === singularize(cleanQ)) {
      best = Math.max(best, 98);
    } else if (q.includes(cand) && cand.length >= 4) {
      // Exact alias contained inside phrase (e.g. "grilled chicken breast" contains "chicken breast")
      best = Math.max(best, 84 + Math.min(12, cand.length * 0.6));
    } else if (cand.includes(cleanQ) && cleanQ.length >= 3) {
      best = Math.max(best, 78 + (cleanQ.length / cand.length) * 12);
    }
  }

  if (best >= 90) return best;

  // Token overlap + typo tolerance
  const hayTokens = normalizeQuery(`${food.name} ${food.aliases.join(' ')}`)
    .split(' ')
    .filter((w) => w.length >= 2)
    .map(singularize);

  const queryTokens = (qWords.length > 0 ? qWords : q.split(' ')).filter((w) => w.length >= 2).map(singularize);
  if (queryTokens.length === 0) return best;

  let matchedTokens = 0;
  for (const qt of queryTokens) {
    if (hayTokens.includes(qt)) {
      matchedTokens += 1;
    } else if (qt.length >= 4) {
      const fuzzy = hayTokens.some((ht) => ht.length >= 4 && levenshtein(qt, ht) <= 1);
      if (fuzzy) matchedTokens += 0.85;
    }
  }

  const tokenScore = (matchedTokens / queryTokens.length) * 72;
  return Math.max(best, tokenScore);
}

function computeGrams(food: FoodItem, quantity: number, unit: string | null): { grams: number; unitLabel: string } {
  if (!unit) {
    return {
      grams: Math.round(quantity * food.defaultServingGrams),
      unitLabel: food.defaultUnitLabel,
    };
  }

  if (unit === 'g' || unit === 'ml') {
    return { grams: Math.round(quantity), unitLabel: food.isLiquid ? 'ml' : 'g' };
  }
  if (unit === 'kg' || unit === 'l') {
    return { grams: Math.round(quantity * 1000), unitLabel: food.isLiquid ? 'ml' : 'g' };
  }
  if (unit === 'oz') {
    return { grams: Math.round(quantity * 28.35), unitLabel: 'oz' };
  }
  if (unit === 'lb') {
    return { grams: Math.round(quantity * 453.6), unitLabel: 'lb' };
  }

  const unitWeight = food.unitWeights?.[unit];
  if (unitWeight) {
    return { grams: Math.round(quantity * unitWeight), unitLabel: unit };
  }

  // Size modifiers when no specific entry
  if (unit === 'large') return { grams: Math.round(quantity * food.defaultServingGrams * 1.25), unitLabel: 'large' };
  if (unit === 'medium') return { grams: Math.round(quantity * food.defaultServingGrams), unitLabel: 'medium' };
  if (unit === 'small') return { grams: Math.round(quantity * food.defaultServingGrams * 0.78), unitLabel: 'small' };

  if (GENERIC_UNIT_GRAMS[unit]) {
    return { grams: Math.round(quantity * GENERIC_UNIT_GRAMS[unit]), unitLabel: unit };
  }

  return {
    grams: Math.round(quantity * food.defaultServingGrams),
    unitLabel: food.defaultUnitLabel,
  };
}

function scaleNutrition(per100g: FoodItem['per100g'], grams: number) {
  const factor = Math.max(0, grams) / 100;
  return {
    calories: Math.round(per100g.calories * factor),
    protein: roundMacro(per100g.protein * factor),
    carbs: roundMacro(per100g.carbs * factor),
    fat: roundMacro(per100g.fat * factor),
    fiber: roundMacro(per100g.fiber * factor),
  };
}

export function parseMealText(input: string, customFoods: FoodItem[] = []): ParseMealResult {
  const chunks = splitMealInput(input);
  const catalog = [...customFoods, ...NUTRITION_DATABASE];
  const items: ParsedFoodEntry[] = [];
  const unrecognized: string[] = [];

  for (let i = 0; i < chunks.length; i++) {
    const raw = chunks[i];
    const { quantity, unit, foodQuery } = extractQuantityAndUnit(raw);

    // Special case: "2 scrambled eggs" might have unit="egg" and foodQuery="scrambled egg" or raw contains "egg"
    const searchPhrase = `${foodQuery}`;

    const ranked = catalog
      .map((food) => ({
        food,
        score: Math.max(scoreFoodMatch(searchPhrase, food), scoreFoodMatch(raw, food) * 0.96),
      }))
      .filter((r) => r.score >= 30)
      .sort((a, b) => b.score - a.score);

    const best = ranked[0];
    if (!best) {
      unrecognized.push(raw);
      items.push({
        id: `parsed-${Date.now()}-${i}`,
        rawText: raw,
        foodId: null,
        name: raw.charAt(0).toUpperCase() + raw.slice(1),
        quantity,
        unit: unit ?? 'serving',
        grams: unit === 'g' || unit === 'ml' ? Math.round(quantity) : 100,
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fiber: 0,
        confidence: 'low',
        matched: false,
        per100g: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
        alternatives: [],
      });
      continue;
    }

    const { grams, unitLabel } = computeGrams(best.food, quantity, unit);
    const macros = scaleNutrition(best.food.per100g, grams);
    const confidence: ParsedFoodEntry['confidence'] =
      best.score >= 78 ? 'high' : best.score >= 52 ? 'medium' : 'low';

    const alternatives = ranked.slice(1, 4).map((alt) => {
      const altGrams = computeGrams(alt.food, quantity, unit).grams;
      const altMacros = scaleNutrition(alt.food.per100g, altGrams);
      return {
        foodId: alt.food.id,
        name: alt.food.name,
        grams: altGrams,
        ...altMacros,
      };
    });

    items.push({
      id: `parsed-${Date.now()}-${i}`,
      rawText: raw,
      foodId: best.food.id,
      name: best.food.name,
      quantity,
      unit: unitLabel,
      grams,
      ...macros,
      confidence,
      matched: true,
      per100g: { ...best.food.per100g },
      alternatives,
    });
  }

  const totals = items.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: roundMacro(acc.protein + item.protein),
      carbs: roundMacro(acc.carbs + item.carbs),
      fat: roundMacro(acc.fat + item.fat),
      fiber: roundMacro(acc.fiber + item.fiber),
      grams: acc.grams + item.grams,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, grams: 0 }
  );

  return {
    input,
    items,
    unrecognized,
    totals,
    engine: 'builtin-nlp',
  };
}
