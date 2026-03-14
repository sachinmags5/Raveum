const mongoose = require('mongoose');

const investmentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  propertyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: [true, 'Property ID is required']
  },
  shares: {
    type: Number,
    required: [true, 'Number of shares is required'],
    min: 1
  },
  investedAmount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['active', 'cancelled', 'distributed'],
    default: 'active'
  }
}, {
  timestamps: true
});

// Compound index for querying investments by user or property
investmentSchema.index({ userId: 1, propertyId: 1 });
investmentSchema.index({ propertyId: 1, status: 1 });

module.exports = mongoose.model('Investment', investmentSchema);
