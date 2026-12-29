const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { buildReturnBill } = require('../modules/stockReturn/stockReturnBill');

const party = (gstNumber, state) => ({ name: 'X', gstNumber, location: { state } });
const line = (extra = {}) => ({
  variantId: 'v1', qty: 2,
  item: { itemName: 'SHIRT', gstPercent: 5 },
  variant: { sku: 'S1', mrp: 1000 },
  ...extra,
});

describe('buildReturnBill', () => {
  it('makes a challan without tax when both sides have the same GSTIN', () => {
    const bill = buildReturnBill({ store: party('06abc ', 'Haryana'), warehouse: party('06ABC', 'Haryana'), lines: [line()] });
    assert.equal(bill.billType, 'CHALLAN');
    assert.equal(bill.grandTotal, 2000);
    assert.equal(bill.cgst + bill.sgst + bill.igst, 0);
  });

  it('uses the last transfer rate and IGST across states', () => {
    const bill = buildReturnBill({
      store: party('09ABC', 'Uttar Pradesh'), warehouse: party('06ABC', 'Haryana'),
      lines: [line({ dispatchLine: { rate: 400, mrp: 1000, taxPercentage: 5 } })],
    });
    assert.equal(bill.billType, 'GST_BILL');
    assert.equal(bill.taxableAmount, 800);
    assert.equal(bill.igst, 40);
    assert.equal(bill.grandTotal, 840);
    assert.equal(bill.items[0].discountPercent, 60);
  });

  it('falls back to MRP less the store discount, with CGST and SGST in the same state', () => {
    const bill = buildReturnBill({
      store: { ...party('06ABC', 'Haryana'), transferDiscountPct: 50 }, warehouse: party('06XYZ', 'haryana'), lines: [line()],
    });
    assert.equal(bill.taxableAmount, 1000);
    assert.equal(bill.cgst, 25);
    assert.equal(bill.sgst, 25);
  });

  it('refuses a bill with no price instead of billing at zero', () => {
    assert.throws(() => buildReturnBill({
      store: party('A', 'x'), warehouse: party('B', 'x'), lines: [line({ variant: { mrp: 0 } })],
    }), /MRP/);
  });
});
