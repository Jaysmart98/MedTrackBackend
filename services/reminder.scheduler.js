const cron = require("node-cron");

const { reminderModel } = require("../model/reminder.model");
const { MailVerification, sendMedicationReminder, sendAppointmentReminder } = require("../utils/nodemailer");

// Prevent overlapping scheduler runs in the same server process.
let isProcessing = false;

const processDueReminders = async () => {
  if (isProcessing) return;

  isProcessing = true;

  try {
    let reminder;

    // Claim and process due reminders one at a time.
    while (true) {
      reminder = await reminderModel
        .findOneAndUpdate(
          {
            status: "pending",
            scheduledAt: { $lte: new Date() },
          },
          {
            $set: { status: "processing" },
          },
          {
            new: true,
            sort: { scheduledAt: 1 },
          }
        )
        .populate("user")
        .populate("medication")
        .populate("appointment");

      if (!reminder) break;

      try {
        const user = reminder.user;

        if (!user || !user.email || !user.verified) {
          throw new Error("User not found, email unavailable, or email not verified");
        }

        let emailSent = false;

        if (reminder.type === "medication") {
          if (!reminder.medication) {
            throw new Error("Medication associated with reminder was not found");
          }

          emailSent = await sendMedicationReminder(
            user.email,
            user.username,
            reminder.medication
          );
        } else if (reminder.type === "appointment") {
          if (!reminder.appointment) {
            throw new Error("Appointment associated with reminder was not found");
          }

          emailSent = await sendAppointmentReminder(
            user.email,
            user.username,
            reminder.appointment
          );
        } else {
          throw new Error("Unsupported reminder type");
        }

        if (!emailSent) {
          throw new Error("Email could not be sent");
        }

        await reminderModel.findByIdAndUpdate(reminder._id, {
          $set: {
            status: "sent",
            sentAt: new Date(),
            errorMessage: "",
          },
        });

        console.log(`Reminder sent successfully: ${reminder._id}`);
      } catch (error) {
        await reminderModel.findByIdAndUpdate(reminder._id, {
          $set: {
            status: "failed",
            errorMessage: error.message,
          },
        });

        console.error(
          `Reminder failed (${reminder._id}):`,
          error.message
        );
      }
    }
  } catch (error) {
    console.error("Reminder scheduler error:", error.message);
  } finally {
    isProcessing = false;
  }
};

// Run the scheduler every minute.
const startReminderScheduler = () => {
  console.log("MedTrack reminder scheduler started.");

  // Check immediately when the server starts.
  processDueReminders();

  // Then check every minute.
  cron.schedule("* * * * *", () => {
    processDueReminders();
  });
};

module.exports = { startReminderScheduler, processDueReminders };
