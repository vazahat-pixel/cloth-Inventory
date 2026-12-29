/**
 * Line discount rules for retail bills. Mirrors backend/src/utils/saleLineDiscount.js:
 * an offer replaces the manual discount, it is never added on top.
 */
const toNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const round2 = (n) => Math.round((toNumber(n) + Number.EPSILON) * 100) / 100;

const clampPercent = (value) => Math.min(100, Math.max(0, toNumber(value)));

/**
 * @param {Object} line billing line
 * @param {number} livePromoDiscount offer amount evaluated right now for this line
 */
export const resolveLineDiscount = (line = {}, livePromoDiscount = 0) => {
  const gross = toNumber(line.quantity) * toNumber(line.rate);
  // A line loaded from a saved bill keeps the discount it was sold with. Today's offers
  // must not change an old bill.
  const promoAmount = line.isSavedLine
    ? toNumber(line.savedPromoPerUnit) * toNumber(line.quantity)
    : toNumber(livePromoDiscount);
  const promo = Math.min(Math.max(0, promoAmount), Math.max(0, gross));

  if (promo > 0) {
    return { gross, discount: 0, extraDiscount: 0, manualAmount: 0, promoAmount: promo, net: Math.max(0, gross - promo) };
  }

  const discount = clampPercent(line.discount);
  const extraDiscount = Math.min(clampPercent(line.extraDiscount), 100 - discount);
  const manualAmount = (gross * (discount + extraDiscount)) / 100;
  return { gross, discount, extraDiscount, manualAmount, promoAmount: 0, net: Math.max(0, gross - manualAmount) };
};

/** Discount fields for the edit form, taken from a saved bill line. */
export const getSavedLineDiscountFields = (item = {}) => {
  const quantity = toNumber(item.quantity);
  const promo = toNumber(item.promoDiscount);
  if (promo > 0 && quantity > 0) {
    // discountAmount is everything taken off this line when the bill was saved.
    const savedTotal = toNumber(item.discountAmount) || promo;
    return { isSavedLine: true, savedPromoPerUnit: savedTotal / quantity, discount: 0, extraDiscount: 0 };
  }
  return {
    isSavedLine: true,
    savedPromoPerUnit: 0,
    discount: toNumber(item.discount),
    extraDiscount: toNumber(item.extraDiscount),
  };
};

/** Value for the "Disc %" box: the saved offer as a percentage, or the manual %. */
export const getDisplayDiscountPercent = (line = {}) => {
  if (line.isSavedLine && toNumber(line.savedPromoPerUnit) > 0 && toNumber(line.rate) > 0) {
    return round2((toNumber(line.savedPromoPerUnit) / toNumber(line.rate)) * 100);
  }
  return line.discount;
};

/** Discount % on MRP for each line of a saved sale. Same formula as the GST report. */
export const getSaleLineDiscountPercents = (sale = {}) => {
  const items = sale.items || [];
  const isTransfer = String(sale.type || '').toUpperCase() === 'INTERNAL_SALE';
  const nets = items.map((item) => {
    const base = toNumber(item.rate) * toNumber(item.quantity);
    if (isTransfer) return base; // transfer totals have GST added on top
    const total = toNumber(item.total);
    return total > 0 || toNumber(item.discountAmount) > 0 ? total : base;
  });
  const netSum = nets.reduce((sum, n) => sum + n, 0);
  const billDiscount = Math.max(0, toNumber(sale.discount));

  return items.map((item, idx) => {
    const mrpGross = (toNumber(item.mrp) || toNumber(item.rate)) * toNumber(item.quantity);
    if (mrpGross <= 0) return round2(item.discount);
    const billShare = netSum > 0 ? (billDiscount * nets[idx]) / netSum : 0;
    return round2(clampPercent(((mrpGross - (nets[idx] - billShare)) / mrpGross) * 100));
  });
};
