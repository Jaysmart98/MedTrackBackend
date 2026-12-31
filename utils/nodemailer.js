const nodemailer = require("nodemailer");

// Create one reusable email transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.USER_EMAIL,
    pass: process.env.USER_PASS,
  },
});

// Reusable email layout
const emailTemplate = (title, message) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:30px;background:#f8f9fa;font-family:Arial,sans-serif;">
  <div style="max-width:550px;margin:auto;background:white;border-radius:15px;overflow:hidden;">
    <div style="background:#0d6efd;padding:25px;text-align:center;">
      <h1 style="color:white;margin:0;">MedTrack</h1>
    </div>
    <div style="padding:30px;">
      <h2 style="color:#212529;">${title}</h2>
      <p style="color:#555;font-size:16px;line-height:1.7;">
        ${message}
      </p>
      <p style="color:#888;font-size:13px;">
        This is an automated notification from MedTrack.
      </p>
    </div>
    <div style="background:#f8f9fa;padding:20px;text-align:center;color:#999;font-size:12px;">
      MedTrack Health Systems | Lagos, Nigeria
    </div>
  </div>
</body>
</html>
`;

// 1. Email verification
const MailVerification = async (email, username, link) => {
  const html = emailTemplate(
    `Welcome, ${username}!`,
    `Thank you for joining MedTrack. Please verify your email address by clicking
    <a href="${link}">here</a>.`
  );

  try {
    await transporter.sendMail({
      from: `"MedTrack Team" <${process.env.USER_EMAIL}>`,
      to: email,
      subject: `Verify your MedTrack account, ${username}`,
      html,
    });

    console.log("Verification email sent to:", email);
    return true;
  } catch (error) {
    console.error("Verification email error:", error.message);
    return false;
  }
};

// 2. Medication reminder
const sendMedicationReminder = async (email, username, medication) => {
  const html = emailTemplate(
    "Medication Reminder",
    `Hello ${username}, this is a reminder for your medication:
    <br><br>
    <strong>Medication:</strong> ${medication.name}
    <br>
    <strong>Dosage:</strong> ${medication.dosage}
    <br>
    <strong>Instructions:</strong> ${medication.instructions || "As directed by your healthcare professional"}`
  );

  try {
    await transporter.sendMail({
      from: `"MedTrack Team" <${process.env.USER_EMAIL}>`,
      to: email,
      subject: `Medication Reminder: ${medication.name}`,
      html,
    });

    console.log("Medication reminder sent to:", email);
    return true;
  } catch (error) {
    console.error("Medication reminder error:", error.message);
    return false;
  }
};

// 3. Appointment reminder
const sendAppointmentReminder = async (email, username, appointment) => {
  const html = emailTemplate(
    "Upcoming Appointment",
    `Hello ${username}, this is a reminder about your upcoming appointment:
    <br><br>
    <strong>Appointment:</strong> ${appointment.title}
    <br>
    <strong>Doctor:</strong> ${appointment.doctorName || "Not specified"}
    <br>
    <strong>Hospital:</strong> ${appointment.hospital || "Not specified"}
    <br>
    <strong>Date:</strong> ${new Date(appointment.appointmentDate).toLocaleString()}`
  );

  try {
    await transporter.sendMail({
      from: `"MedTrack Team" <${process.env.USER_EMAIL}>`,
      to: email,
      subject: `Appointment Reminder: ${appointment.title}`,
      html,
    });

    console.log("Appointment reminder sent to:", email);
    return true;
  } catch (error) {
    console.error("Appointment reminder error:", error.message);
    return false;
  }
};

module.exports = {
  MailVerification,
  sendMedicationReminder,
  sendAppointmentReminder,
};
