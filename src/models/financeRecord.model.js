const mongoose = require('mongoose');

const financeRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true },
);

financeRecordSchema.index({ userId: 1, date: -1 });
financeRecordSchema.index({ userId: 1, category: 1 });
financeRecordSchema.index({ userId: 1, date: -1, category: 1 });

module.exports = mongoose.model('FinanceRecord', financeRecordSchema);
