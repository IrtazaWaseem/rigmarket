import mongoose from 'mongoose';

export const OFFER_STATUSES = ['pending', 'accepted', 'rejected', 'withdrawn'];

const offerSchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: [true, 'Listing ID is required'],
      index: true
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Buyer ID is required'],
      index: true
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller ID is required'],
      index: true
    },
    offeredPrice: {
      type: Number,
      required: [true, 'Offered price is required'],
      min: [100, 'Offered price must be at least 100 PKR']
    },
    message: {
      type: String,
      trim: true,
      maxlength: [300, 'Message cannot exceed 300 characters'],
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: OFFER_STATUSES,
        message: 'Offer status must be pending, accepted, rejected, or withdrawn'
      },
      default: 'pending'
    },
    respondedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'offers'
  }
);

offerSchema.index({ listingId: 1, status: 1 });
offerSchema.index(
  { listingId: 1, buyerId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'pending' }
  }
);

const Offer = mongoose.model('Offer', offerSchema);

export default Offer;
