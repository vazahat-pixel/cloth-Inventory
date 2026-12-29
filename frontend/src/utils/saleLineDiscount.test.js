import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getDisplayDiscountPercent,
  getSaleLineDiscountPercents,
  getSavedLineDiscountFields,
  resolveLineDiscount,
} from './saleLineDiscount.js';

describe('resolveLineDiscount', () => {
  it('does not add a manual discount on top of an offer', () => {
    const d = resolveLineDiscount({ quantity: 1, rate: 1000, discount: 10 }, 700);
    assert.equal(d.net, 300);
    assert.equal(d.discount, 0);
  });

  it('adds manual and extra discount when there is no offer', () => {
    assert.equal(resolveLineDiscount({ quantity: 2, rate: 1000, discount: 70, extraDiscount: 10 }).net, 400);
  });

  it('keeps the saved discount of an old bill when the live offer has changed', () => {
    const saved = { quantity: 1, rate: 1000, ...getSavedLineDiscountFields({ quantity: 1, promoDiscount: 800, discountAmount: 800 }) };
    assert.equal(resolveLineDiscount(saved, 700).net, 200);
    assert.equal(getDisplayDiscountPercent(saved), 80);
  });

  it('shows old bills that were saved with offer + manual at their full saved discount', () => {
    const saved = { quantity: 1, rate: 1000, ...getSavedLineDiscountFields({ quantity: 1, promoDiscount: 700, discount: 10, discountAmount: 800 }) };
    assert.equal(getDisplayDiscountPercent(saved), 80);
  });

  it('scales the saved offer with quantity', () => {
    const saved = { rate: 1000, ...getSavedLineDiscountFields({ quantity: 2, promoDiscount: 1400, discountAmount: 1400 }), quantity: 3 };
    assert.equal(resolveLineDiscount(saved).net, 900);
  });
});

describe('getSaleLineDiscountPercents', () => {
  it('ignores exchange credit but counts the bill discount', () => {
    const items = [{ quantity: 1, mrp: 1000, rate: 1000, total: 300, discountAmount: 700 }];
    assert.deepEqual(getSaleLineDiscountPercents({ items, grandTotal: 200, exchangeAdjustment: 100 }), [70]);
    assert.deepEqual(getSaleLineDiscountPercents({ items, discount: 100, grandTotal: 200 }), [80]);
  });
});
