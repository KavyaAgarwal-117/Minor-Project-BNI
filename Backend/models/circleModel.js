const { Schema, model, Types } = require("mongoose");

const mySchema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    admin: { type: Types.ObjectId, ref: "users", required: true },
    members: [{ type: Types.ObjectId, ref: "users" }],
  },
  { timestamps: true },
);

module.exports = model("circle", mySchema);

