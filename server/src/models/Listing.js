import mongoose from 'mongoose';

export const LISTING_CATEGORIES = [
  'CPU',
  'GPU',
  'Motherboard',
  'RAM',
  'PSU',
  'Storage'
];

export const LISTING_CONDITIONS = ['Like New', 'Used - Good', 'Used - Fair'];

export const MEMORY_TYPES = ['DDR4', 'DDR5', 'GDDR6', 'GDDR6X', 'N/A'];

export const LISTING_STATUSES = ['available', 'reserved', 'sold', 'removed'];

const listingSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller ID is required'],
      index: true
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters']
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: LISTING_CATEGORIES,
        message: 'Invalid hardware category'
      }
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true
    },
    condition: {
      type: String,
      required: [true, 'Condition is required'],
      enum: {
        values: LISTING_CONDITIONS,
        message: 'Condition must be Like New, Used - Good, or Used - Fair'
      }
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [500, 'Price must be at least 500 PKR']
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    specs: {
      socket: {
        type: String,
        trim: true,
        uppercase: true,
        default: ''
      },
      memoryType: {
        type: String,
        enum: {
          values: MEMORY_TYPES,
          message: 'Invalid memory type'
        },
        default: 'N/A'
      },
      capacityGB: {
        type: Number,
        min: [1, 'Capacity must be at least 1 GB']
      },
      tdpWatts: {
        type: Number,
        min: [0, 'TDP cannot be negative'],
        default: 0
      },
      wattage: {
        type: Number,
        min: [0, 'Wattage cannot be negative'],
        default: 0
      },
      performanceScore: {
        type: Number,
        min: [1, 'Performance score must be at least 1'],
        max: [100, 'Performance score cannot exceed 100'],
        default: 50
      }
    },
    status: {
      type: String,
      enum: {
        values: LISTING_STATUSES,
        message: 'Invalid listing status'
      },
      default: 'available'
    }
  },
  {
    timestamps: true,
    collection: 'listings'
  }
);

listingSchema.index({ category: 1, status: 1, price: 1 });

const Listing = mongoose.model('Listing', listingSchema);

export default Listing;
