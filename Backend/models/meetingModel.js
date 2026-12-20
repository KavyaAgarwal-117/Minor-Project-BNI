const { Schema, model, Types } = require("mongoose");

const meetingSchema = new Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: "" },
    meetingType: {
      type: String,
      enum: ["online", "offline"],
      required: true,
    },
    date: { type: String, required: true }, // Format: YYYY-MM-DD
    time: { type: String, required: true }, // Format: HH:MM (24h or AM/PM)
    link: { type: String, default: "" },    // For online meetings (e.g. Google Meet / Zoom link)
    location: { type: String, default: "" },// For offline meetings (e.g. Venue / Room / Address)
    circle: {
      type: Types.ObjectId,
      ref: "circle",
      required: true,
    },
    scheduledBy: {
      type: Types.ObjectId,
      ref: "users",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = model("meetings", meetingSchema);

