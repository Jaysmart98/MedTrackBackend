const mongoose = require("mongoose");

const { medicationModel } = require("../model/medication.model");
const { medicationLogModel } = require("../model/medicationLog.model");
const { reminderModel } = require("../model/reminder.model");

const {
  generateMedicationReminders,
} = require("../services/medicationReminder.service");

// Add medication
const AddMedication = async (req, res) => {
  try {
    const {
      name,
      dosage,
      instructions,
      frequency,
      times,
      daysOfWeek,
      startDate,
      endDate,
      pillsRemaining,
      lowStockThreshold,
      reminderEnabled,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof dosage !== "string" ||
      !dosage.trim() ||
      !startDate
    ) {
      return res.status(400).json({
        message: "Medication name, dosage and start date are required",
        status: false,
      });
    }

    const validFrequencies = [
      "daily",
      "weekly",
      "specific_days",
      "as_needed",
    ];

    if (frequency && !validFrequencies.includes(frequency)) {
      return res.status(400).json({
        message: "Invalid medication frequency",
        status: false,
      });
    }

    const medication = await medicationModel.create({
      user: req.user._id,
      name: name.trim(),
      dosage: dosage.trim(),
      instructions,
      frequency,
      times,
      daysOfWeek,
      startDate,
      endDate,
      pillsRemaining,
      lowStockThreshold,
      reminderEnabled,
    });

    let remindersCreated = 0;
    let reminderGenerationWarning = null;

    try {
      remindersCreated = await generateMedicationReminders(
        medication,
        req.user
      );
    } catch (reminderError) {
      reminderGenerationWarning = reminderError.message;

      console.error(
        "Medication reminder generation failed:",
        reminderError.message
      );
    }

    return res.status(201).json({
      message: "Medication added successfully",
      status: true,
      medication,
      remindersCreated,
      reminderGenerationWarning,
    });
  } catch (error) {
    console.error("Add medication error:", error.message);

    return res.status(500).json({
      message: "Unable to add medication",
      status: false,
    });
  }
};

// Get all medications belonging to the logged-in user
const GetMedications = async (req, res) => {
  try {
    const medications = await medicationModel
      .find({ user: req.user._id })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Medications retrieved successfully",
      status: true,
      medications,
    });
  } catch (error) {
    console.error("Get medications error:", error.message);

    return res.status(500).json({
      message: "Unable to retrieve medications",
      status: false,
    });
  }
};

// Get one medication
const GetMedication = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid medication ID",
        status: false,
      });
    }

    const medication = await medicationModel.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!medication) {
      return res.status(404).json({
        message: "Medication not found",
        status: false,
      });
    }

    return res.status(200).json({
      message: "Medication retrieved successfully",
      status: true,
      medication,
    });
  } catch (error) {
    console.error("Get medication error:", error.message);

    return res.status(500).json({
      message: "Unable to retrieve medication",
      status: false,
    });
  }
};

// Update medication
const UpdateMedication = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid medication ID",
        status: false,
      });
    }

    const allowedFields = [
      "name",
      "dosage",
      "instructions",
      "frequency",
      "times",
      "daysOfWeek",
      "startDate",
      "endDate",
      "pillsRemaining",
      "lowStockThreshold",
      "reminderEnabled",
      "isActive",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid medication information provided",
        status: false,
      });
    }

    if (
      updates.name !== undefined &&
      (typeof updates.name !== "string" || !updates.name.trim())
    ) {
      return res.status(400).json({
        message: "Medication name cannot be empty",
        status: false,
      });
    }

    if (
      updates.dosage !== undefined &&
      (typeof updates.dosage !== "string" || !updates.dosage.trim())
    ) {
      return res.status(400).json({
        message: "Medication dosage cannot be empty",
        status: false,
      });
    }

    if (
      updates.frequency !== undefined &&
      !["daily", "weekly", "specific_days", "as_needed"].includes(
        updates.frequency
      )
    ) {
      return res.status(400).json({
        message: "Invalid medication frequency",
        status: false,
      });
    }

    if (updates.name !== undefined) {
      updates.name = updates.name.trim();
    }

    if (updates.dosage !== undefined) {
      updates.dosage = updates.dosage.trim();
    }

    const medication = await medicationModel.findOneAndUpdate(
      {
        _id: id,
        user: req.user._id,
      },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!medication) {
      return res.status(404).json({
        message: "Medication not found",
        status: false,
      });
    }

    let remindersCreated = 0;
    let reminderGenerationWarning = null;

    try {
      remindersCreated = await generateMedicationReminders(
        medication,
        req.user
      );
    } catch (reminderError) {
      reminderGenerationWarning = reminderError.message;

      console.error(
        "Medication reminder regeneration failed:",
        reminderError.message
      );
    }

    return res.status(200).json({
      message: "Medication updated successfully",
      status: true,
      medication,
      remindersCreated,
      reminderGenerationWarning,
    });
  } catch (error) {
    console.error("Update medication error:", error.message);

    return res.status(500).json({
      message: "Unable to update medication",
      status: false,
    });
  }
};

// Delete medication
const DeleteMedication = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid medication ID",
        status: false,
      });
    }

    const medication = await medicationModel.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!medication) {
      return res.status(404).json({
        message: "Medication not found",
        status: false,
      });
    }

    await Promise.all([
      medicationLogModel.deleteMany({
        medication: medication._id,
        user: req.user._id,
      }),

      reminderModel.deleteMany({
        medication: medication._id,
        user: req.user._id,
      }),
    ]);

    return res.status(200).json({
      message: "Medication and associated records deleted successfully",
      status: true,
    });
  } catch (error) {
    console.error("Delete medication error:", error.message);

    return res.status(500).json({
      message: "Unable to delete medication",
      status: false,
    });
  }
};

module.exports = { AddMedication, GetMedications, GetMedication, UpdateMedication, DeleteMedication,};
