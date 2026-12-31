const mongoose = require("mongoose");

const medicationLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedTrack",
      required: true,
    },

    medication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medication",
      required: true,
    },

    scheduledAt: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["taken", "missed", "skipped"],
      default: "missed",
    },

    takenAt: {
      type: Date,
      default: null,
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

medicationLogSchema.index({ user: 1, scheduledAt: -1 });

medicationLogSchema.index(
  { medication: 1, scheduledAt: 1 },
  { unique: true }
);

const medicationLogModel = mongoose.model(
  "MedicationLog",
  medicationLogSchema
);

module.exports = { medicationLogModel };