const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedTrack",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    doctorName: {
      type: String,
      trim: true,
      default: "",
    },

    hospital: {
      type: String,
      trim: true,
      default: "",
    },

    appointmentType: {
      type: String,
      enum: [
        "checkup",
        "consultation",
        "follow-up",
        "test",
        "vaccination",
        "other",
      ],
      default: "other",
    },

    appointmentDate: {
      type: Date,
      required: true,
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },

    reminderEnabled: {
      type: Boolean,
      default: true,
    },

    status: {
      type: String,
      enum: ["upcoming", "completed", "cancelled"],
      default: "upcoming",
    },
  },
  {
    timestamps: true,
  }
);

// Helps retrieve appointments in date order for each user.
appointmentSchema.index({ user: 1, appointmentDate: 1 });

const appointmentModel = mongoose.model(
  "Appointment",
  appointmentSchema
);

module.exports = { appointmentModel };