import mongoose from 'mongoose';

export const BOTTLENECK_STATUSES = [
  'Balanced',
  'Minor CPU Bottleneck',
  'Severe CPU Bottleneck',
  'Minor GPU Bottleneck',
  'Severe GPU Bottleneck',
  'Incomplete Build'
];

const savedBuildSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true
    },
    buildName: {
      type: String,
      required: [true, 'Build name is required'],
      trim: true,
      maxlength: [80, 'Build name cannot exceed 80 characters']
    },
    listingIds: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Listing',
          required: true
        }
      ],
      required: [true, 'Listing IDs are required'],
      validate: {
        validator: (ids) => Array.isArray(ids) && ids.length >= 2 && ids.length <= 6,
        message: 'A saved build must contain between 2 and 6 listings'
      }
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
      min: [0, 'Total price cannot be negative']
    },
    compatibilityReport: {
      isCompatible: {
        type: Boolean,
        required: [true, 'Compatibility status is required']
      },
      estimatedWattage: {
        type: Number,
        required: [true, 'Estimated wattage is required'],
        min: [0, 'Estimated wattage cannot be negative']
      },
      recommendedPsuWatts: {
        type: Number,
        required: [true, 'Recommended PSU wattage is required'],
        min: [0, 'Recommended PSU wattage cannot be negative']
      },
      bottleneckStatus: {
        type: String,
        required: [true, 'Bottleneck status is required'],
        enum: {
          values: BOTTLENECK_STATUSES,
          message: 'Invalid bottleneck status'
        }
      },
      issues: {
        type: [{ type: String }],
        default: []
      },
      warnings: {
        type: [{ type: String }],
        default: []
      }
    }
  },
  {
    timestamps: true,
    collection: 'savedbuilds'
  }
);

const SavedBuild = mongoose.model('SavedBuild', savedBuildSchema);

export default SavedBuild;
