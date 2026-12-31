const { reminderModel } = require("../model/reminder.model");

const DAYS_TO_SCHEDULE = 30;

// Convert a date and time in a user's timezone into a UTC Date.
const localTimeToUTC = (year, month, day, time, timezone) => {
  const [hours, minutes] = time.split(":").map(Number);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error(`Invalid medication time: ${time}`);
  }

  const desiredUTC = Date.UTC(year, month - 1, day, hours, minutes);
  let result = desiredUTC;

  // Adjust the UTC value until it represents the requested local time.
  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(result));

    const values = {};
    for (const part of parts) {
      values[part.type] = part.value;
    }

    const representedUTC = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute)
    );

    result += desiredUTC - representedUTC;
  }

  return new Date(result);
};

const generateMedicationReminders = async (medication, user) => {
  if (!medication || !user) {
    throw new Error("Medication and user are required");
  }

  // Cancel old pending reminders before generating a new schedule.
  await reminderModel.updateMany(
    {
      medication: medication._id,
      user: user._id,
      type: "medication",
      status: "pending",
      scheduledAt: { $gt: new Date() },
    },
    { $set: { status: "cancelled" } }
  );

  if (
    !medication.reminderEnabled ||
    !medication.isActive ||
    medication.frequency === "as_needed" ||
    !medication.times?.length
  ) {
    return;
  }

  const timezone = user.timezone || "Africa/Lagos";

  // Validate the timezone.
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    throw new Error("Invalid user timezone");
  }

  const now = new Date();
  const startDate = new Date(medication.startDate);
  const endDate = medication.endDate
    ? new Date(medication.endDate)
    : null;

  const startParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(startDate);

  const startValues = {};
  for (const part of startParts) {
    startValues[part.type] = part.value;
  }

  const startDay = new Date(
    Date.UTC(
      Number(startValues.year),
      Number(startValues.month) - 1,
      Number(startValues.day)
    )
  );

  const reminders = [];

  const todayParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  
  const todayValues = {};
  for (const part of todayParts) {
    todayValues[part.type] = part.value;
  }
  
  const today = new Date(Date.UTC(
    Number(todayValues.year),
    Number(todayValues.month) - 1,
    Number(todayValues.day)
  ));
  
  const firstDay = today > startDay ? today : startDay;
  
  for (let offset = 0; offset < DAYS_TO_SCHEDULE; offset++) {
    const calendarDay = new Date(firstDay);
    calendarDay.setUTCDate(calendarDay.getUTCDate() + offset);
  
    const daysSinceStart = Math.round(
      (calendarDay - startDay) / (24 * 60 * 60 * 1000)
    );

    const year = calendarDay.getUTCFullYear();
    const month = calendarDay.getUTCMonth() + 1;
    const day = calendarDay.getUTCDate();

    // JavaScript day numbering: Sunday = 0, Saturday = 6.
    const dayOfWeek = calendarDay.getUTCDay();

    if (
      medication.frequency === "specific_days" &&
      !medication.daysOfWeek.includes(dayOfWeek)
    ) {
      continue;
    }

    if (
      medication.frequency === "weekly" &&
      daysSinceStart % 7 !== 0
    ) {
      continue;
    }

    for (const time of medication.times) {
      const scheduledAt = localTimeToUTC(
        year,
        month,
        day,
        time,
        timezone
      );

      if (scheduledAt <= now) continue;

      if (endDate && scheduledAt > endDate) continue;

      reminders.push({
        user: user._id,
        medication: medication._id,
        type: "medication",
        title: `Medication reminder: ${medication.name}`,
        message: `Time to take ${medication.name} (${medication.dosage}).`,
        scheduledAt,
        status: "pending",
      });
    }
  }

  if (reminders.length > 0) {
    await reminderModel.insertMany(reminders, { ordered: false });
  }

  return reminders.length;
};

module.exports = { generateMedicationReminders };
