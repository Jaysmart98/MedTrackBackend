const mongoose = require("mongoose");

const medicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedTrack",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    dosage: {
      type: String,
      required: true,
      trim: true,
    },

    instructions: {
      type: String,
      trim: true,
      default: "",
    },

    frequency: {
      type: String,
      enum: ["daily", "weekly", "specific_days", "as_needed"],
      default: "daily",
    },

    times: {
      type: [String],
      default: [],
    },

    daysOfWeek: {
      type: [Number],
      default: [],
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      default: null,
    },

    pillsRemaining: {
      type: Number,
      min: 0,
      default: 0,
    },

    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 5,
    },

    reminderEnabled: {
      type: Boolean,
      default: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

medicationSchema.index({ user: 1, isActive: 1 });

const medicationModel = mongoose.model(
  "Medication",
  medicationSchema
);

module.exports = { medicationModel };