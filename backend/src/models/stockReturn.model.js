const mongoose = require('mongoose');
const { DispatchStatus } = require('../core/enums');

const stockReturnItemSchema = new mongoose.Schema({
    variantId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    qty: {
        type: Number,
        required: true,
        min: 1
    }
}, { _id: false });

const billPartySchema = new mongoose.Schema({
    name: String,
    gstNumber: String,
    phone: String,
    address: String,
    city: String,
    state: String,
    pincode: String
}, { _id: false });

// Snapshot of the return bill. Once made it never changes, even if rates change later.
const stockReturnBillSchema = new mongoose.Schema({
    billNumber: { type: String, required: true },
    billDate: { type: Date, required: true },
    billType: { type: String, enum: ['CHALLAN', 'GST_BILL'], required: true },
    from: billPartySchema,
    to: billPartySchema,
    items: [new mongoose.Schema({
        variantId: mongoose.Schema.Types.ObjectId,
        itemName: String,
        sku: String,
        size: String,
        hsnCode: String,
        qty: Number,
        mrp: Number,
        rate: Number,
        discountPercent: Number,
        gstPercent: Number,
        taxableAmount: Number,
        cgst: Number,
        sgst: Number,
        igst: Number,
        total: Number
    }, { _id: false })],
    totalQty: Number,
    taxableAmount: Number,
    cgst: Number,
    sgst: Number,
    igst: Number,
    grandTotal: Number,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { _id: false });

const stockReturnSchema = new mongoose.Schema(
    {
        returnNumber: {
            type: String,
            unique: true,
            required: true
        },
        sourceStoreId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Store',
            required: true
        },
        destinationWarehouseId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Warehouse',
            required: true
        },
        items: [stockReturnItemSchema],
        status: {
            type: String,
            enum: Object.values(DispatchStatus),
            default: DispatchStatus.PENDING
        },
        reason: {
            type: String,
            trim: true
        },
        initiatedAt: {
            type: Date,
            default: Date.now
        },
        receivedAt: {
            type: Date
        },
        bill: {
            type: stockReturnBillSchema,
            default: undefined
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    { timestamps: true }
);

stockReturnSchema.index({ returnNumber: 1 });
stockReturnSchema.index({ sourceStoreId: 1 });
stockReturnSchema.index({ destinationWarehouseId: 1 });
stockReturnSchema.index({ status: 1 });

module.exports = mongoose.model('StockReturn', stockReturnSchema);
