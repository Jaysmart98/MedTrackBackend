const express = require("express");
const medicationRouter = express.Router();

const Authtoken = require("../middleware/sessionservice");

const {
  AddMedication,
  GetMedications,
  GetMedication,
  UpdateMedication,
  DeleteMedication,
} = require("../controller/medication.controller");

// Add a medication
medicationRouter.post("/", Authtoken, AddMedication);

// Get all medications
medicationRouter.get("/", Authtoken, GetMedications);

// Get one medication
medicationRouter.get("/:id", Authtoken, GetMedication);

// Update a medication
medicationRouter.patch("/:id", Authtoken, UpdateMedication);

// Delete a medication
medicationRouter.delete("/:id", Authtoken, DeleteMedication);

module.exports = medicationRouter;
