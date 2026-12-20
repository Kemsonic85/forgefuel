import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseMealText } from '../macroParser.js';
import type { FoodItem } from '../nutritionDb.js';

describe('parseMealText', () => {
  it('recognizes multi-item meals with varied units and separators', () => {
    const res = parseMealText('200g grilled chicken breast, 1 cup white rice and 1 tbsp olive oil');
    assert.equal(res.items.length, 3);
    assert.equal(res.unrecognized.length, 0);

    const chicken = res.items[0];
    assert.equal(chicken.foodId, 'chicken-breast');
    assert.equal(chicken.grams, 200);
    assert.ok(chicken.protein >= 60, `Expected high protein for 200g chicken, got ${chicken.protein}`);

    const rice = res.items[1];
    assert.equal(rice.foodId, 'white-rice');
    assert.ok(rice.carbs >= 40);

    const oil = res.items[2];
    assert.equal(oil.foodId, 'olive-oil');
    assert.ok(oil.fat >= 12);

    assert.equal(res.totals.calories, chicken.calories + rice.calories + oil.calories);
  });

  it('handles fractions, number words, and natural breakfast phrasing', () => {
    const res = parseMealText('3 scrambled eggs, 2 slices sourdough toast, half avocado, a banana');
    assert.equal(res.items.length, 4);
    assert.equal(res.items[0].foodId, 'egg-whole');
    assert.equal(res.items[0].grams, 150);
    assert.equal(res.items[1].foodId, 'sourdough-bread');
    assert.equal(res.items[2].foodId, 'avocado');
    assert.equal(res.items[2].grams, 75);
    assert.equal(res.items[3].foodId, 'banana');
  });

  it('handles trailing compact units and typos', () => {
    const res = parseMealText('greek yogurt 250g, 100g brocolli');
    assert.equal(res.items.length, 2);
    assert.equal(res.items[0].foodId, 'greek-yogurt');
    assert.equal(res.items[0].grams, 250);
    assert.equal(res.items[1].foodId, 'broccoli');
    assert.equal(res.items[1].grams, 100);
  });

  it('prioritizes user custom foods when matched', () => {
    const custom: FoodItem[] = [
      {
        id: 'custom-pancake',
        name: 'Homemade Protein Pancake',
        aliases: ['protein pancake mix'],
        category: 'meal',
        per100g: { calories: 250, protein: 25, carbs: 28, fat: 4, fiber: 3 },
        defaultServingGrams: 120,
        defaultUnitLabel: 'pancake',
        unitWeights: { pancake: 120 },
        isCustom: true,
      },
    ];
    const res = parseMealText('120g homemade protein pancake', custom);
    assert.equal(res.items[0].foodId, 'custom-pancake');
    assert.equal(res.items[0].calories, 300);
    assert.equal(res.items[0].protein, 30);
  });

  it('matches whole salmon instead of sushi roll for "200g salmon"', () => {
    const res = parseMealText('200g salmon, 1 sweet potato, 1 cup broccoli');
    assert.equal(res.items.length, 3);
    assert.equal(res.items[0].foodId, 'salmon');
    assert.equal(res.items[0].grams, 200);
    assert.equal(res.items[0].protein, 40);
    assert.equal(res.items[1].foodId, 'sweet-potato');
    assert.equal(res.items[2].foodId, 'broccoli');
  });

  it('marks completely unknown items as unrecognized without crashing', () => {
    const res = parseMealText('100g xyzzyqwertymysteryfood');
    assert.equal(res.items.length, 1);
    assert.equal(res.items[0].matched, false);
    assert.equal(res.unrecognized.length, 1);
    assert.equal(res.totals.calories, 0);
  });
});
