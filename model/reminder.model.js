const mongoose = require("mongoose");

const reminderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedTrack",
      required: true,
    },

    type: {
      type: String,
      enum: ["medication", "appointment"],
      required: true,
    },

    medication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medication",
      default: null,
    },

    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      trim: true,
      default: "",
    },

    scheduledAt: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "processing", "sent", "failed", "cancelled"],
      default: "pending",
    },

    sentAt: {
      type: Date,
      default: null,
    },

    errorMessage: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Helps the reminder scheduler find due reminders.
reminderSchema.index({ status: 1, scheduledAt: 1 });

// Helps retrieve a user's reminders.
reminderSchema.index({ user: 1, scheduledAt: -1 });

reminderSchema.index(
  { medication: 1, scheduledAt: 1 },
  {
    unique: true,
    partialFilterExpression: {
      type: "medication",
      medication: { $type: "objectId" },
    },
  }
);

const reminderModel = mongoose.model("Reminder", reminderSchema);

module.exports = { reminderModel };