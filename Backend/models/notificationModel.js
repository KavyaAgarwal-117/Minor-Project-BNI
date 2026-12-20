const { Schema, model, Types } = require("mongoose");

const notificationSchema = new Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    category: {
      type: String,
      enum: ["announcement", "reminder", "general", "urgent"],
      default: "announcement",
    },
    circle: {
      type: Types.ObjectId,
      ref: "circle",
      required: true,
    },
    postedBy: {
      type: Types.ObjectId,
      ref: "users",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = model("notifications", notificationSchema);

