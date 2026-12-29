const { calculateGST, getFallbackHsn } = require('../../services/gst.service');

const toNumber = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
};
const round2 = (n) => Math.round((toNumber(n) + Number.EPSILON) * 100) / 100;
const normalizeGst = (value) => String(value || '').trim().toUpperCase();

const toParty = (entity = {}) => ({
    name: entity.name || '',
    gstNumber: normalizeGst(entity.gstNumber),
    phone: entity.managerPhone || entity.contactPhone || '',
    address: entity.location?.address || '',
    city: entity.location?.city || '',
    state: entity.location?.state || '',
    pincode: entity.location?.pincode || '',
});

/**
 * Builds the bill for a store -> warehouse return. Pure function: no DB access.
 *
 * Same rule as warehouse -> store dispatch: same GSTIN on both sides gives a challan
 * without tax, otherwise GST is charged (CGST+SGST within a state, IGST across states).
 *
 * @param {Array} lines [{ variantId, qty, item, variant, dispatchLine }]
 *   dispatchLine is the latest transfer line that sent this variant to the store, so
 *   goods go back at the rate at which they came.
 */
const buildReturnBill = ({ store, warehouse, lines }) => {
    const from = toParty(store);
    const to = toParty(warehouse);
    const isSameEntity = from.gstNumber !== '' && from.gstNumber === to.gstNumber;
    const isIntraState = from.state.trim().toLowerCase() === to.state.trim().toLowerCase();
    const transferDiscountPct = toNumber(store?.transferDiscountPct);

    const items = lines.map(({ variantId, qty, item, variant, dispatchLine }) => {
        const itemName = item?.itemName || 'Returned Item';
        const sku = variant?.sku || variant?.barcode || item?.itemCode || dispatchLine?.barcode || '';

        let mrp;
        let rate;
        if (dispatchLine && toNumber(dispatchLine.rate) > 0) {
            rate = round2(dispatchLine.rate);
            mrp = toNumber(dispatchLine.mrp) || toNumber(variant?.mrp) || rate;
        } else {
            mrp = toNumber(variant?.mrp) || toNumber(item?.mrp) || toNumber(item?.salePrice);
            rate = round2(mrp * (1 - transferDiscountPct / 100));
        }
        if (mrp <= 0) {
            throw new Error(`Cannot make the bill: no transfer rate or MRP found for "${itemName}" (${sku || variantId}). Set its MRP in Garment Master first.`);
        }

        const gstPercent = isSameEntity
            ? 0
            : toNumber(dispatchLine?.taxPercentage) || toNumber(item?.gstPercent) || toNumber(item?.hsCodeId?.gstPercent);
        const taxableAmount = round2(rate * toNumber(qty));
        const gst = calculateGST(taxableAmount, gstPercent, isIntraState ? 'CGST_SGST' : 'IGST');

        const masterHsn = String(item?.hsCodeId?.code || '').trim();
        return {
            variantId,
            itemName,
            sku,
            size: variant?.size || '',
            hsnCode: masterHsn && masterHsn.toUpperCase() !== 'N/A' ? masterHsn : getFallbackHsn('', itemName),
            qty: toNumber(qty),
            mrp: round2(mrp),
            rate,
            discountPercent: round2(Math.max(0, (1 - rate / mrp) * 100)),
            gstPercent,
            taxableAmount,
            cgst: gst.cgst,
            sgst: gst.sgst,
            igst: gst.igst,
            total: round2(taxableAmount + gst.totalTax),
        };
    });

    const sum = (key) => round2(items.reduce((acc, line) => acc + line[key], 0));
    return {
        billType: isSameEntity ? 'CHALLAN' : 'GST_BILL',
        from,
        to,
        items,
        totalQty: items.reduce((acc, line) => acc + line.qty, 0),
        taxableAmount: sum('taxableAmount'),
        cgst: sum('cgst'),
        sgst: sum('sgst'),
        igst: sum('igst'),
        grandTotal: sum('total'),
    };
};

module.exports = { buildReturnBill };
