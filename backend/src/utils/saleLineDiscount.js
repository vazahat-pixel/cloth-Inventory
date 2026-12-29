/**
 * Single source of truth for retail line discounts.
 *
 * An offer (promoDiscount) replaces the manual discount, it is never added on top.
 * This is what the billing screen shows and what the customer pays. Without an
 * offer, the manual % and the OTP-approved extra % are added together.
 */
const toNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const round2 = (n) => Math.round((toNumber(n) + Number.EPSILON) * 100) / 100;

const clampPercent = (value) => Math.min(100, Math.max(0, toNumber(value)));

const computeLineDiscount = ({ rate, quantity, discount, extraDiscount, promoDiscount } = {}) => {
  const gross = toNumber(rate) * toNumber(quantity);
  const promo = Math.min(Math.max(0, toNumber(promoDiscount)), Math.max(0, gross));

  if (promo > 0) {
    return { gross, discount: 0, extraDiscount: 0, promoDiscount: promo, discountAmount: promo, lineTotal: gross - promo };
  }

  const manual = clampPercent(discount);
  const extra = Math.min(clampPercent(extraDiscount), 100 - manual);
  const discountAmount = (gross * (manual + extra)) / 100;
  return { gross, discount: manual, extraDiscount: extra, promoDiscount: 0, discountAmount, lineTotal: gross - discountAmount };
};

/** Amount actually charged for a saved line, tax included, before any bill-level discount. */
const savedLineNet = (item = {}) => {
  const total = Number(item.total);
  if (item.total !== undefined && item.total !== null && Number.isFinite(total)
    && (total > 0 || toNumber(item.discountAmount) > 0)) {
    return total;
  }
  return toNumber(item.rate) * toNumber(item.quantity);
};

/**
 * Discount % on MRP for every line of a saved sale.
 * Only real discounts count: line discount plus the line's share of the bill discount.
 * Exchange credit, credit notes and loyalty points are ways of paying, so they must
 * not inflate the percentage.
 */
const getSaleLineDiscountPercents = (sale = {}) => {
  const items = sale.items || [];
  const nets = items.map(savedLineNet);
  const netSum = nets.reduce((sum, n) => sum + n, 0);
  const billDiscount = Math.max(0, toNumber(sale.discount));

  return items.map((item, idx) => {
    const mrpGross = (toNumber(item.mrp) || toNumber(item.rate)) * toNumber(item.quantity);
    if (mrpGross <= 0) return round2(item.discount);
    const billShare = netSum > 0 ? (billDiscount * nets[idx]) / netSum : 0;
    return round2(clampPercent(((mrpGross - (nets[idx] - billShare)) / mrpGross) * 100));
  });
};

module.exports = { computeLineDiscount, getSaleLineDiscountPercents };
