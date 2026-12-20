export type FoodCategory =
  | 'protein'
  | 'carbs'
  | 'fats'
  | 'dairy'
  | 'fruit'
  | 'vegetable'
  | 'legume'
  | 'supplement'
  | 'beverage'
  | 'meal'
  | 'snack';

export interface FoodItem {
  id: string;
  name: string;
  aliases: string[];
  category: FoodCategory;
  /** Nutrition per 100g (or 100ml for liquids) */
  per100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
  /** Default serving weight in grams/ml when user omits a unit */
  defaultServingGrams: number;
  defaultUnitLabel: string;
  /** Grams per unit alias (e.g., slice, cup, tbsp, piece, scoop, bowl, egg, can, bottle) */
  unitWeights?: Record<string, number>;
  isLiquid?: boolean;
  isCustom?: boolean;
}

const f = (
  id: string,
  name: string,
  category: FoodCategory,
  calories: number,
  protein: number,
  carbs: number,
  fat: number,
  fiber: number,
  defaultServingGrams: number,
  defaultUnitLabel: string,
  aliases: string[] = [],
  unitWeights: Record<string, number> = {},
  isLiquid = false
): FoodItem => ({
  id,
  name,
  aliases,
  category,
  per100g: { calories, protein, carbs, fat, fiber },
  defaultServingGrams,
  defaultUnitLabel,
  unitWeights,
  isLiquid,
});

export const NUTRITION_DATABASE: FoodItem[] = [
  // PROTEINS — Poultry, Meat, Fish, Eggs, Plant
  f('chicken-breast', 'Chicken Breast (Cooked)', 'protein', 165, 31, 0, 3.6, 0, 150, 'breast', ['chicken', 'grilled chicken', 'roasted chicken', 'baked chicken', 'chicken fillet', 'chicken breast'], { breast: 170, piece: 150, fillet: 160, cup: 140 }),
  f('chicken-thigh', 'Chicken Thigh (Cooked, Skinless)', 'protein', 209, 26, 0, 10.9, 0, 130, 'thigh', ['chicken thighs', 'boneless chicken thigh', 'dark meat chicken'], { thigh: 120, piece: 120, cup: 140 }),
  f('turkey-breast', 'Turkey Breast (Lean)', 'protein', 135, 30, 0, 1, 0, 120, 'serving', ['turkey', 'deli turkey', 'sliced turkey', 'roast turkey'], { slice: 28, cup: 140 }),
  f('ground-turkey', 'Ground Turkey (93% Lean)', 'protein', 176, 22, 0, 9.4, 0, 150, 'serving', ['turkey mince', 'minced turkey'], { cup: 140, patty: 113 }),
  f('ground-beef-90', 'Ground Beef (90% Lean)', 'protein', 217, 26, 0, 12, 0, 150, 'serving', ['ground beef', 'beef mince', 'minced beef', 'lean beef', 'beef'], { patty: 113, cup: 140 }),
  f('ribeye-steak', 'Ribeye Steak', 'protein', 291, 24, 0, 21, 0, 225, 'steak', ['ribeye', 'steak', 'beef steak'], { steak: 225 }),
  f('sirloin-steak', 'Sirloin Steak (Lean)', 'protein', 183, 27, 0, 8, 0, 200, 'steak', ['sirloin', 'top sirloin', 'flank steak', 'strip steak'], { steak: 200 }),
  f('pork-tenderloin', 'Pork Tenderloin (Cooked)', 'protein', 143, 26, 0, 3.5, 0, 150, 'serving', ['pork', 'pork loin', 'pork chop'], { chop: 140 }),
  f('bacon', 'Bacon (Cooked)', 'protein', 541, 37, 1.4, 42, 0, 24, 'slice', ['crispy bacon', 'streaky bacon', 'pork bacon'], { slice: 8, strip: 8, piece: 8 }),
  f('turkey-bacon', 'Turkey Bacon', 'protein', 218, 17, 1.5, 16, 0, 28, 'slice', ['lean bacon'], { slice: 14, strip: 14 }),
  f('ham', 'Deli Ham (Lean)', 'protein', 122, 20, 1.5, 3.8, 0, 56, 'serving', ['sliced ham', 'prosciutto', 'honey ham'], { slice: 28 }),
  f('salmon', 'Atlantic Salmon (Cooked)', 'protein', 208, 20, 0, 13, 0, 170, 'fillet', ['salmon', 'grilled salmon', 'baked salmon', 'salmon fillet', 'smoked salmon'], { fillet: 170, piece: 150, slice: 30 }),
  f('tuna-canned', 'Tuna (Canned in Water)', 'protein', 116, 26, 0, 0.8, 0, 140, 'can', ['tuna', 'canned tuna', 'tuna fish'], { can: 140, pouch: 74, cup: 154 }),
  f('cod', 'Cod Fillet (Cooked)', 'protein', 105, 23, 0, 0.9, 0, 170, 'fillet', ['white fish', 'tilapia', 'haddock', 'halibut'], { fillet: 170 }),
  f('shrimp', 'Shrimp (Cooked)', 'protein', 99, 24, 0.2, 0.3, 0, 120, 'serving', ['prawns', 'grilled shrimp'], { piece: 10, shrimp: 10, cup: 145 }),
  f('egg-whole', 'Whole Egg (Large)', 'protein', 143, 12.6, 0.7, 9.5, 0, 50, 'egg', ['egg', 'eggs', 'scrambled egg', 'scrambled eggs', 'boiled egg', 'hard boiled egg', 'fried egg', 'poached egg', 'soft boiled egg'], { egg: 50, large: 50, piece: 50, medium: 44, small: 38 }),
  f('egg-white', 'Egg Whites', 'protein', 52, 10.9, 0.7, 0.2, 0, 100, 'serving', ['egg white', 'liquid egg whites'], { egg: 33, cup: 243, tbsp: 15 }),
  f('tofu', 'Firm Tofu', 'protein', 144, 15.8, 3.9, 8.7, 2.3, 150, 'serving', ['extra firm tofu', 'bean curd', 'grilled tofu'], { block: 350, cup: 126, slice: 50 }),
  f('tempeh', 'Tempeh', 'protein', 193, 20.3, 7.6, 10.8, 5, 100, 'serving', ['grilled tempeh'], { cup: 166 }),
  f('edamame', 'Edamame (Shelled)', 'protein', 121, 12, 8.9, 5.2, 5.2, 100, 'cup', ['soybeans', 'steamed edamame'], { cup: 155 }),
  f('seitan', 'Seitan', 'protein', 142, 28, 5, 0.7, 0.5, 100, 'serving', ['wheat gluten meat'], { slice: 35 }),

  // DAIRY & ALTERNATIVES
  f('greek-yogurt', 'Greek Yogurt (Plain, 0–2%)', 'dairy', 73, 10, 3.6, 1.9, 0, 170, 'cup', ['yogurt', 'plain greek yogurt', 'nonfat greek yogurt', 'low fat greek yogurt', 'skyr'], { cup: 200, container: 170, tub: 170, tbsp: 15 }),
  f('greek-yogurt-full', 'Greek Yogurt (Whole Milk)', 'dairy', 97, 9, 4, 5, 0, 170, 'cup', ['full fat greek yogurt', 'whole milk yogurt'], { cup: 200, tbsp: 15 }),
  f('cottage-cheese', 'Cottage Cheese (Low-Fat 2%)', 'dairy', 84, 11.1, 4.3, 2.3, 0, 150, 'cup', ['cottage cheese', 'low fat cottage cheese'], { cup: 226, tbsp: 15 }),
  f('milk-whole', 'Whole Milk', 'dairy', 61, 3.2, 4.8, 3.3, 0, 240, 'cup', ['milk', 'full fat milk'], { cup: 240, glass: 240, tbsp: 15 }, true),
  f('milk-skim', 'Skim / Nonfat Milk', 'dairy', 34, 3.4, 5, 0.1, 0, 240, 'cup', ['skim milk', 'nonfat milk', 'fat free milk', '1% milk', 'semi skimmed milk'], { cup: 240, glass: 240, tbsp: 15 }, true),
  f('almond-milk', 'Almond Milk (Unsweetened)', 'dairy', 15, 0.6, 0.6, 1.1, 0.3, 240, 'cup', ['unsweetened almond milk', 'almond milk'], { cup: 240, glass: 240 }, true),
  f('oat-milk', 'Oat Milk', 'dairy', 47, 1, 6.7, 1.5, 0.8, 240, 'cup', ['oat milk', 'barista oat milk'], { cup: 240, glass: 240 }, true),
  f('soy-milk', 'Soy Milk (Unsweetened)', 'dairy', 33, 3.3, 1.6, 1.6, 0.6, 240, 'cup', ['soy milk', 'soya milk'], { cup: 240, glass: 240 }, true),
  f('cheddar', 'Cheddar Cheese', 'dairy', 403, 25, 1.3, 33, 0, 28, 'slice', ['cheese', 'cheddar', 'shredded cheese', 'sliced cheese'], { slice: 28, cup: 113, tbsp: 10 }),
  f('mozzarella', 'Mozzarella Cheese (Part-Skim)', 'dairy', 280, 28, 3.1, 17, 0, 28, 'slice', ['mozzarella', 'fresh mozzarella'], { slice: 28, cup: 112, ball: 28 }),
  f('parmesan', 'Parmesan Cheese (Grated)', 'dairy', 431, 38, 4.1, 29, 0, 15, 'tbsp', ['parmesan', 'parm', 'parmigiano'], { tbsp: 10, tsp: 3.5, cup: 100 }),
  f('feta', 'Feta Cheese', 'dairy', 264, 14, 4.1, 21, 0, 28, 'serving', ['feta', 'crumbled feta'], { tbsp: 15, cup: 150 }),
  f('cream-cheese', 'Cream Cheese', 'dairy', 342, 6, 4.1, 34, 0, 28, 'tbsp', ['philadelphia', 'cream cheese'], { tbsp: 15, tsp: 5 }),
  f('sour-cream', 'Sour Cream', 'dairy', 193, 2.1, 2.9, 19.4, 0, 30, 'tbsp', ['creme fraiche'], { tbsp: 15, tsp: 5, cup: 230 }),

  // CARBS — Grains, Rice, Pasta, Bread, Potatoes
  f('white-rice', 'White Rice (Cooked)', 'carbs', 130, 2.7, 28.2, 0.3, 0.4, 158, 'cup', ['rice', 'jasmine rice', 'basmati rice', 'steamed rice', 'cooked rice', 'white rice'], { cup: 158, bowl: 200, tbsp: 15 }),
  f('brown-rice', 'Brown Rice (Cooked)', 'carbs', 112, 2.6, 23.5, 0.9, 1.8, 195, 'cup', ['brown rice', 'whole grain rice'], { cup: 195, bowl: 220 }),
  f('oats', 'Rolled Oats (Dry)', 'carbs', 389, 16.9, 66.3, 6.9, 10.6, 50, 'serving', ['oatmeal', 'oats', 'porridge oats', 'quick oats', 'steel cut oats'], { cup: 80, tbsp: 10, scoop: 40, bowl: 60 }),
  f('quinoa', 'Quinoa (Cooked)', 'carbs', 120, 4.4, 21.3, 1.9, 2.8, 185, 'cup', ['cooked quinoa'], { cup: 185, bowl: 200 }),
  f('pasta', 'Pasta (Cooked)', 'carbs', 158, 5.8, 30.9, 0.9, 1.8, 140, 'cup', ['spaghetti', 'penne', 'noodles', 'cooked pasta', 'macaroni', 'linguine', 'fettuccine'], { cup: 140, bowl: 220 }),
  f('whole-wheat-pasta', 'Whole Wheat Pasta (Cooked)', 'carbs', 124, 5.3, 26.5, 0.5, 4.5, 140, 'cup', ['brown pasta', 'whole grain pasta'], { cup: 140, bowl: 220 }),
  f('sourdough-bread', 'Sourdough Bread', 'carbs', 274, 11, 51, 2.1, 2.4, 45, 'slice', ['sourdough', 'sourdough toast', 'artisan bread', 'toast', 'bread'], { slice: 45, piece: 45 }),
  f('whole-wheat-bread', 'Whole Wheat Bread', 'carbs', 247, 13, 41, 3.4, 6.9, 32, 'slice', ['wheat bread', 'whole grain bread', 'brown bread', 'wholemeal bread', 'whole wheat toast'], { slice: 32, piece: 32 }),
  f('white-bread', 'White Bread', 'carbs', 265, 9, 49, 3.2, 2.7, 28, 'slice', ['white toast', 'sandwich bread'], { slice: 28, piece: 28 }),
  f('bagel', 'Plain Bagel', 'carbs', 257, 10, 50, 1.5, 2.3, 98, 'bagel', ['bagel', 'everything bagel', 'sesame bagel'], { bagel: 98, piece: 98, half: 49 }),
  f('english-muffin', 'English Muffin', 'carbs', 235, 8.7, 46, 1.8, 2.9, 57, 'muffin', ['english muffin'], { muffin: 57, piece: 57 }),
  f('tortilla-flour', 'Flour Tortilla (Large)', 'carbs', 304, 8.2, 50, 7.6, 3.1, 64, 'tortilla', ['tortilla', 'wrap', 'burrito wrap', 'flour wrap'], { tortilla: 64, wrap: 64, piece: 64 }),
  f('potato', 'Potato (Baked / Boiled)', 'carbs', 93, 2.5, 21.2, 0.1, 2.2, 173, 'potato', ['potato', 'potatoes', 'baked potato', 'boiled potato', 'russet potato', 'white potato', 'mashed potato'], { potato: 173, medium: 173, large: 250, small: 120, cup: 156 }),
  f('sweet-potato', 'Sweet Potato (Baked)', 'carbs', 90, 2, 20.7, 0.1, 3.3, 150, 'potato', ['sweet potato', 'sweet potatoes', 'yam'], { potato: 150, medium: 150, large: 200, cup: 200 }),
  f('french-fries', 'French Fries', 'carbs', 312, 3.4, 41, 15, 3.8, 120, 'serving', ['fries', 'chips', 'potato fries'], { cup: 117 }),
  f('granola', 'Granola', 'carbs', 471, 10, 64, 20, 7, 45, 'serving', ['crunchy granola', 'muesli'], { cup: 110, tbsp: 12 }),
  f('rice-cake', 'Rice Cake (Plain)', 'carbs', 387, 8.2, 81.5, 2.8, 4.2, 9, 'cake', ['rice cake', 'rice cakes'], { cake: 9, piece: 9 }),
  f('couscous', 'Couscous (Cooked)', 'carbs', 112, 3.8, 23.2, 0.2, 1.4, 157, 'cup', ['couscous'], { cup: 157 }),
  f('pancake', 'Pancake (Plain)', 'carbs', 227, 6.4, 28.3, 9.7, 1.4, 75, 'pancake', ['pancakes', 'protein pancake'], { pancake: 75, piece: 75 }),
  f('waffle', 'Waffle', 'carbs', 291, 7.9, 32.9, 14.1, 1.7, 75, 'waffle', ['waffles'], { waffle: 75, piece: 75 }),
  f('honey', 'Honey', 'carbs', 304, 0.3, 82.4, 0, 0.2, 21, 'tbsp', ['raw honey', 'maple syrup', 'syrup'], { tbsp: 21, tsp: 7, cup: 340 }),
  f('jam', 'Fruit Jam / Preserves', 'carbs', 250, 0.4, 65, 0.1, 1, 20, 'tbsp', ['jelly', 'strawberry jam', 'marmalade'], { tbsp: 20, tsp: 7 }),

  // LEGUMES
  f('black-beans', 'Black Beans (Cooked)', 'legume', 132, 8.9, 23.7, 0.5, 8.7, 172, 'cup', ['beans', 'black bean', 'pinto beans', 'kidney beans'], { cup: 172, tbsp: 15, can: 240 }),
  f('chickpeas', 'Chickpeas (Cooked)', 'legume', 164, 8.9, 27.4, 2.6, 7.6, 164, 'cup', ['garbanzo beans', 'garbanzos'], { cup: 164, can: 240 }),
  f('lentils', 'Lentils (Cooked)', 'legume', 116, 9, 20.1, 0.4, 7.9, 198, 'cup', ['red lentils', 'green lentils', 'brown lentils'], { cup: 198 }),
  f('hummus', 'Hummus', 'legume', 166, 7.9, 14.3, 9.6, 6, 30, 'tbsp', ['chickpea dip'], { tbsp: 15, cup: 246 }),

  // HEALTHY FATS, NUTS, SEEDS, OILS
  f('olive-oil', 'Extra Virgin Olive Oil', 'fats', 884, 0, 0, 100, 0, 14, 'tbsp', ['olive oil', 'oil', 'cooking oil', 'avocado oil', 'coconut oil'], { tbsp: 14, tsp: 4.7, cup: 216 }, true),
  f('butter', 'Butter', 'fats', 717, 0.9, 0.1, 81, 0, 14, 'tbsp', ['salted butter', 'unsalted butter', 'ghee'], { tbsp: 14, tsp: 5, pat: 5 }),
  f('avocado', 'Avocado', 'fats', 160, 2, 8.5, 14.7, 6.7, 150, 'avocado', ['avocados', 'avo', 'guacamole', 'guac'], { avocado: 150, whole: 150, half: 75, tbsp: 15, cup: 150, slice: 20 }),
  f('peanut-butter', 'Peanut Butter', 'fats', 588, 25, 20, 50, 6, 16, 'tbsp', ['pb', 'natural peanut butter', 'crunchy peanut butter'], { tbsp: 16, tsp: 5.5, cup: 258 }),
  f('almond-butter', 'Almond Butter', 'fats', 614, 21, 19, 56, 10, 16, 'tbsp', ['nut butter'], { tbsp: 16, tsp: 5.5 }),
  f('almonds', 'Almonds', 'fats', 579, 21.2, 21.6, 49.9, 12.5, 28, 'serving', ['raw almonds', 'roasted almonds', 'almond'], { cup: 143, handful: 28, tbsp: 9 }),
  f('walnuts', 'Walnuts', 'fats', 654, 15.2, 13.7, 65.2, 6.7, 28, 'serving', ['walnut', 'pecans'], { cup: 117, handful: 28 }),
  f('cashews', 'Cashews', 'fats', 553, 18.2, 30.2, 43.9, 3.3, 28, 'serving', ['roasted cashews', 'peanuts', 'mixed nuts'], { cup: 137, handful: 28 }),
  f('chia-seeds', 'Chia Seeds', 'fats', 486, 16.5, 42.1, 30.7, 34.4, 12, 'tbsp', ['chia', 'flaxseed', 'flax seeds'], { tbsp: 12, tsp: 4 }),
  f('mayo', 'Mayonnaise', 'fats', 680, 1, 0.6, 75, 0, 14, 'tbsp', ['mayo'], { tbsp: 14, tsp: 5 }),
  f('pesto', 'Basil Pesto', 'fats', 416, 4.5, 6.2, 41, 1.5, 20, 'tbsp', ['pesto sauce'], { tbsp: 16 }),

  // FRUITS
  f('banana', 'Banana', 'fruit', 89, 1.1, 22.8, 0.3, 2.6, 118, 'banana', ['bananas'], { banana: 118, medium: 118, large: 136, small: 101, piece: 118, cup: 150 }),
  f('apple', 'Apple', 'fruit', 52, 0.3, 13.8, 0.2, 2.4, 182, 'apple', ['apples', 'gala apple', 'green apple', 'fuji apple'], { apple: 182, medium: 182, large: 223, small: 149, piece: 182 }),
  f('blueberries', 'Blueberries', 'fruit', 57, 0.7, 14.5, 0.3, 2.4, 100, 'cup', ['blueberry', 'berries', 'mixed berries', 'raspberries', 'blackberries'], { cup: 148, handful: 50 }),
  f('strawberries', 'Strawberries', 'fruit', 32, 0.7, 7.7, 0.3, 2, 100, 'cup', ['strawberry'], { cup: 152, berry: 12, piece: 12 }),
  f('orange', 'Orange', 'fruit', 47, 0.9, 11.8, 0.1, 2.4, 131, 'orange', ['oranges', 'mandarin', 'clementine', 'tangerine'], { orange: 131, piece: 131 }),
  f('grapes', 'Grapes', 'fruit', 69, 0.7, 18.1, 0.2, 0.9, 100, 'cup', ['red grapes', 'green grapes'], { cup: 151 }),
  f('mango', 'Mango', 'fruit', 60, 0.8, 15, 0.4, 1.6, 165, 'cup', ['mangoes'], { cup: 165, piece: 200 }),
  f('pineapple', 'Pineapple', 'fruit', 50, 0.5, 13.1, 0.1, 1.4, 165, 'cup', ['fresh pineapple'], { cup: 165, slice: 84 }),
  f('watermelon', 'Watermelon', 'fruit', 30, 0.6, 7.6, 0.2, 0.4, 152, 'cup', ['melon'], { cup: 152, slice: 280 }),
  f('dates', 'Medjool Dates', 'fruit', 277, 1.8, 75, 0.2, 6.7, 24, 'date', ['date', 'medjool date'], { date: 24, piece: 24 }),
  f('raisins', 'Raisins', 'fruit', 299, 3.1, 79.2, 0.5, 3.7, 40, 'serving', ['dried fruit'], { tbsp: 10, cup: 145 }),

  // VEGETABLES
  f('broccoli', 'Broccoli (Steamed)', 'vegetable', 35, 2.4, 7.2, 0.4, 3.3, 100, 'cup', ['steamed broccoli', 'roasted broccoli', 'brocolli'], { cup: 91, floret: 20 }),
  f('spinach', 'Spinach (Raw)', 'vegetable', 23, 2.9, 3.6, 0.4, 2.2, 60, 'cup', ['baby spinach', 'sauteed spinach', 'leafy greens', 'kale'], { cup: 30, handful: 25 }),
  f('salad', 'Mixed Green Salad', 'vegetable', 20, 1.5, 3.6, 0.2, 2.0, 100, 'bowl', ['side salad', 'green salad', 'lettuce', 'arugula', 'romaine', 'mixed greens'], { cup: 55, bowl: 120 }),
  f('tomato', 'Tomato', 'vegetable', 18, 0.9, 3.9, 0.2, 1.2, 123, 'tomato', ['tomatoes', 'cherry tomatoes'], { tomato: 123, piece: 123, slice: 20, cup: 149 }),
  f('cucumber', 'Cucumber', 'vegetable', 15, 0.7, 3.6, 0.1, 0.5, 100, 'cup', ['cucumbers'], { cup: 104, piece: 200, slice: 10 }),
  f('bell-pepper', 'Bell Pepper', 'vegetable', 31, 1, 6, 0.3, 2.1, 119, 'pepper', ['red pepper', 'green pepper', 'yellow pepper', 'capsicum', 'peppers'], { pepper: 119, piece: 119, cup: 149 }),
  f('carrot', 'Carrots', 'vegetable', 41, 0.9, 9.6, 0.2, 2.8, 78, 'carrot', ['carrot', 'baby carrots'], { carrot: 61, cup: 128 }),
  f('onion', 'Onion', 'vegetable', 40, 1.1, 9.3, 0.1, 1.7, 110, 'onion', ['red onion', 'white onion', 'onions'], { onion: 110, cup: 160, tbsp: 10 }),
  f('mushrooms', 'Mushrooms', 'vegetable', 22, 3.1, 3.3, 0.3, 1, 70, 'cup', ['mushroom', 'cremini', 'button mushrooms'], { cup: 70 }),
  f('asparagus', 'Asparagus', 'vegetable', 20, 2.2, 3.9, 0.1, 2.1, 100, 'serving', ['grilled asparagus'], { spear: 16, cup: 134 }),
  f('zucchini', 'Zucchini (Courgette)', 'vegetable', 17, 1.2, 3.1, 0.3, 1, 124, 'cup', ['courgette'], { cup: 124, piece: 196 }),
  f('green-beans', 'Green Beans', 'vegetable', 31, 1.8, 7, 0.2, 2.7, 100, 'cup', ['string beans'], { cup: 100 }),
  f('corn', 'Sweet Corn', 'vegetable', 96, 3.4, 21, 1.5, 2.4, 100, 'cup', ['corn kernels'], { cup: 154, ear: 90 }),
  f('salsa', 'Salsa', 'vegetable', 29, 1.4, 6.4, 0.2, 1.5, 32, 'tbsp', ['pico de gallo', 'tomato salsa'], { tbsp: 16, cup: 260 }),

  // SUPPLEMENTS
  f('whey-protein', 'Whey Protein Powder', 'supplement', 400, 80, 8, 5, 0, 30, 'scoop', ['whey', 'protein powder', 'protein shake', 'whey isolate', 'protein scoop', 'whey protein'], { scoop: 30, serving: 30, tbsp: 10 }),
  f('casein-protein', 'Casein Protein Powder', 'supplement', 367, 76, 8, 3, 1, 33, 'scoop', ['casein'], { scoop: 33, serving: 33 }),
  f('plant-protein', 'Plant Protein Powder', 'supplement', 380, 70, 10, 6, 4, 34, 'scoop', ['vegan protein', 'pea protein'], { scoop: 34, serving: 34 }),
  f('protein-bar', 'Protein Bar', 'supplement', 350, 33, 35, 11, 8, 60, 'bar', ['protein bars', 'quest bar', 'built bar'], { bar: 60, piece: 60 }),
  f('creatine', 'Creatine Monohydrate', 'supplement', 0, 0, 0, 0, 0, 5, 'scoop', ['creatine'], { scoop: 5, tsp: 5, serving: 5 }),

  // BEVERAGES
  f('black-coffee', 'Black Coffee', 'beverage', 1, 0.1, 0, 0, 0, 240, 'cup', ['coffee', 'espresso', 'americano', 'drip coffee', 'filter coffee'], { cup: 240, mug: 300, shot: 30, glass: 240 }, true),
  f('latte', 'Caffè Latte (Whole Milk)', 'beverage', 54, 2.8, 4.5, 2.8, 0, 350, 'cup', ['latte', 'flat white', 'cappuccino', 'iced latte'], { cup: 350, tall: 350, grande: 470, venti: 590, glass: 350 }, true),
  f('matcha-latte', 'Matcha Latte', 'beverage', 45, 2.1, 6.2, 1.4, 0.4, 350, 'cup', ['matcha'], { cup: 350 }, true),
  f('green-tea', 'Green Tea (Unsweetened)', 'beverage', 1, 0, 0.2, 0, 0, 240, 'cup', ['tea', 'black tea', 'herbal tea', 'iced tea'], { cup: 240, mug: 300 }, true),
  f('orange-juice', 'Orange Juice', 'beverage', 45, 0.7, 10.4, 0.2, 0.2, 240, 'glass', ['oj', 'juice', 'apple juice'], { cup: 240, glass: 240 }, true),
  f('electrolyte-drink', 'Sports / Electrolyte Drink', 'beverage', 24, 0, 6, 0, 0, 500, 'bottle', ['gatorade', 'powerade', 'sports drink'], { bottle: 500, cup: 240 }, true),
  f('cola', 'Cola / Regular Soda', 'beverage', 42, 0, 10.6, 0, 0, 355, 'can', ['coke', 'soda', 'coca cola', 'pepsi', 'sprite'], { can: 355, bottle: 500, glass: 240 }, true),
  f('diet-soda', 'Diet / Zero Soda', 'beverage', 0, 0, 0, 0, 0, 355, 'can', ['coke zero', 'diet coke', 'zero soda', 'sparkling water', 'water'], { can: 355, bottle: 500, glass: 240 }, true),
  f('beer', 'Beer (Regular Lager)', 'beverage', 43, 0.5, 3.6, 0, 0, 355, 'can', ['lager', 'ale', 'ipa', 'pint'], { can: 355, bottle: 355, pint: 473, glass: 355 }, true),
  f('wine', 'Wine (Red / White)', 'beverage', 85, 0.1, 2.6, 0, 0, 150, 'glass', ['red wine', 'white wine', 'rose'], { glass: 150, bottle: 750 }, true),

  // SNACKS & COMMON PREPARED MEALS
  f('dark-chocolate', 'Dark Chocolate (70–85%)', 'snack', 598, 7.8, 46, 42.6, 11, 28, 'serving', ['chocolate', 'dark choc'], { square: 10, piece: 10, bar: 100 }),
  f('popcorn', 'Popcorn (Air-Popped)', 'snack', 387, 13, 78, 4.5, 14.5, 30, 'serving', ['pop corn'], { cup: 8, bag: 28 }),
  f('tortilla-chips', 'Tortilla Chips', 'snack', 498, 7, 63, 24, 5, 28, 'serving', ['corn chips', 'nachos', 'potato chips', 'crisps'], { handful: 28, cup: 28 }),
  f('burrito-bowl', 'Chicken Burrito Bowl', 'meal', 148, 9.8, 16.5, 4.8, 2.9, 450, 'bowl', ['burrito bowl', 'chipotle bowl', 'chicken rice bowl'], { bowl: 450, serving: 450 }),
  f('chicken-burrito', 'Chicken Burrito', 'meal', 195, 10.5, 22, 7.1, 2.6, 380, 'burrito', ['burrito', 'chicken wrap'], { burrito: 380, wrap: 280, piece: 380 }),
  f('burger', 'Beef Burger (with Bun)', 'meal', 254, 14, 24, 11, 1.5, 200, 'burger', ['hamburger', 'cheeseburger', 'beef burger'], { burger: 200, piece: 200 }),
  f('pizza-slice', 'Cheese / Pepperoni Pizza', 'meal', 266, 11, 33, 10, 2.3, 110, 'slice', ['pizza', 'pepperoni pizza', 'cheese pizza'], { slice: 110, piece: 110 }),
  f('sushi-roll', 'Sushi Roll (Salmon / Tuna)', 'meal', 155, 7.2, 23, 3.8, 1.4, 200, 'roll', ['sushi', 'maki roll', 'california roll', 'salmon roll'], { roll: 200, piece: 33 }),
  f('caesar-salad', 'Chicken Caesar Salad', 'meal', 142, 9.5, 5.5, 9.2, 1.4, 300, 'bowl', ['caesar salad'], { bowl: 300, serving: 300 }),
  f('pho', 'Beef Pho Noodle Soup', 'meal', 78, 5.5, 9.5, 1.8, 0.7, 550, 'bowl', ['pho', 'noodle soup', 'ramen'], { bowl: 550 }),
  f('pad-thai', 'Chicken Pad Thai', 'meal', 175, 8.2, 21.5, 6.4, 1.5, 350, 'plate', ['pad thai'], { plate: 350, bowl: 350 }),
  f('poke-bowl', 'Salmon Poke Bowl', 'meal', 155, 9.6, 17, 5.2, 2.1, 400, 'bowl', ['poke bowl', 'poke'], { bowl: 400 }),
  f('protein-smoothie', 'Protein Smoothie', 'meal', 82, 7.8, 9.5, 1.5, 1.6, 400, 'cup', ['smoothie', 'shake'], { cup: 400, glass: 400, bottle: 450 }),
  f('avocado-toast', 'Avocado Toast (1 slice)', 'meal', 235, 6.5, 23, 13.5, 5.5, 110, 'slice', ['avo toast'], { slice: 110, piece: 110 }),
  f('turkey-sandwich', 'Turkey Sandwich', 'meal', 210, 14, 24, 6.2, 2.8, 190, 'sandwich', ['sandwich', 'chicken sandwich', 'club sandwich'], { sandwich: 190, half: 95 }),
];

export function searchFoods(query: string, customFoods: FoodItem[] = [], limit = 20): FoodItem[] {
  const all = [...customFoods, ...NUTRITION_DATABASE];
  const q = query.trim().toLowerCase();
  if (!q) return all.slice(0, limit);

  const scored = all
    .map((item) => {
      const name = item.name.toLowerCase();
      let score = 0;
      if (name === q) score = 100;
      else if (name.startsWith(q)) score = 80;
      else if (item.aliases.some((a) => a.toLowerCase() === q)) score = 90;
      else if (item.aliases.some((a) => a.toLowerCase().startsWith(q))) score = 70;
      else if (name.includes(q)) score = 55;
      else if (item.aliases.some((a) => a.toLowerCase().includes(q))) score = 45;
      else {
        const tokens = q.split(/\s+/).filter(Boolean);
        const hay = `${name} ${item.aliases.join(' ').toLowerCase()} ${item.category}`;
        const hits = tokens.filter((t) => hay.includes(t)).length;
        if (hits > 0) score = (hits / tokens.length) * 35;
      }
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));

  return scored.slice(0, limit).map((x) => x.item);
}
