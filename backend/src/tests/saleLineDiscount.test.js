const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { computeLineDiscount, getSaleLineDiscountPercents } = require('../utils/saleLineDiscount');

describe('computeLineDiscount', () => {
  it('charges a 70% offer with a manual 10% as 70%, not 80%', () => {
    const d = computeLineDiscount({ rate: 1000, quantity: 1, discount: 10, promoDiscount: 700 });
    assert.equal(d.lineTotal, 300);
    assert.equal(d.discount, 0);
    assert.equal(d.discountAmount, 700);
  });

  it('charges manual 70% plus approved extra 10% as 80%', () => {
    const d = computeLineDiscount({ rate: 1000, quantity: 2, discount: 70, extraDiscount: 10 });
    assert.equal(d.lineTotal, 400);
    assert.equal(d.extraDiscount, 10);
  });

  it('never goes below zero', () => {
    assert.equal(computeLineDiscount({ rate: 100, quantity: 1, discount: 90, extraDiscount: 50 }).lineTotal, 0);
    assert.equal(computeLineDiscount({ rate: 100, quantity: 1, promoDiscount: 500 }).lineTotal, 0);
  });
});

describe('getSaleLineDiscountPercents', () => {
  const items = [{ quantity: 1, mrp: 1000, rate: 1000, total: 300, discountAmount: 700 }];

  it('is not inflated by exchange credit', () => {
    assert.deepEqual(getSaleLineDiscountPercents({ items, grandTotal: 200, exchangeAdjustment: 100 }), [70]);
  });

  it('includes the bill discount and measures against MRP', () => {
    assert.deepEqual(getSaleLineDiscountPercents({ items, discount: 100 }), [80]);
    assert.deepEqual(getSaleLineDiscountPercents({ items: [{ quantity: 1, mrp: 1000, rate: 500, total: 250, discountAmount: 250 }] }), [75]);
  });

  it('shows a fully free line as 100%', () => {
    assert.deepEqual(getSaleLineDiscountPercents({ items: [{ quantity: 1, mrp: 500, rate: 500, total: 0, discountAmount: 500 }] }), [100]);
  });
});
