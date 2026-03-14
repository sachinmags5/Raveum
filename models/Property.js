const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Property name is required'],
    trim: true,
    maxlength: 200
  },
  location: {
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true }
  },
  description: {
    type: String,
    maxlength: 2000
  },
  totalShares: {
    type: Number,
    required: [true, 'Total shares is required'],
    min: 1
  },
  availableShares: {
    type: Number,
    required: true,
    min: 0
  },
  pricePerShare: {
    type: Number,
    required: [true, 'Price per share is required'],
    min: 0.01
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'funded', 'closed'],
    default: 'draft'
  },
  expectedReturn: {
    type: Number,
    min: 0,
    max: 100
  },
  fundingDeadline: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

propertySchema.virtual('fundingProgress').get(function() {
  return ((this.totalShares - this.availableShares) / this.totalShares * 100).toFixed(2);
});

module.exports = mongoose.model('Property', propertySchema);
