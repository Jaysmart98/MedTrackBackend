const mongoose = require("mongoose");
const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    profilePicture: {
      type: String,
      default: "",
    },

    phoneNumber: {
      type: String,
      default: "",
      trim: true,
    },

    dateOfBirth: {
      type: Date,
      default: null,
    },

    timezone: {
      type: String,
      default: "Africa/Lagos",
    },

    theme: {
      type: String,
      enum: ["light", "dark"],
      default: "light",
    },

    notificationPreferences: {
      medicationReminders: {
        type: Boolean,
        default: true,
      },

      appointmentReminders: {
        type: Boolean,
        default: true,
      },

      healthUpdates: {
        type: Boolean,
        default: true,
      },
    },

    verified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const userModel = mongoose.model("MedTrack", userSchema);

module.exports = { userModel };
