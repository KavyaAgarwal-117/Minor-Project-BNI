const express = require("express");
const Model = require("../models/circleModel");
const MeetingModel = require("../models/meetingModel");
const NotificationModel = require("../models/notificationModel");
const verifyToken = require("../middleware/auth");

const router = express.Router();

// Create new circle
router.post("/add", verifyToken, async (req, res) => {
  try {
    const adminId = req.user?._id || req.body.admin;
    const circleData = {
      ...req.body,
      admin: adminId,
      // Admin is also included in circle members
      members: Array.isArray(req.body.members) && req.body.members.length > 0
        ? Array.from(new Set([...req.body.members, adminId]))
        : [adminId],
    };

    const newCircle = new Model(circleData);
    const result = await newCircle.save();
    const populated = await Model.findById(result._id)
      .populate("admin", "name email")
      .populate("members", "name email");

    res.status(200).json(populated);
  } catch (err) {
    console.error("Error creating circle:", err);
    res.status(500).json({ message: "Failed to create circle", error: err.message });
  }
});

// Get all circles
router.get("/getall", verifyToken, async (req, res) => {
  try {
    const result = await Model.find()
      .populate("admin", "name email")
      .populate("members", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(result);
  } catch (err) {
    console.error("Error getting all circles:", err);
    res.status(500).json({ message: "Failed to fetch circles", error: err.message });
  }
});

// Get circles joined by the current user
router.get("/getjoined", verifyToken, async (req, res) => {
  try {
    const userId = req.user._id;
    const result = await Model.find({ members: userId })
      .populate("admin", "name email")
      .populate("members", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(result);
  } catch (err) {
    console.error("Error getting joined circles:", err);
    res.status(500).json({ message: "Failed to fetch joined circles", error: err.message });
  }
});

// Get circle by ID
router.get("/getbyid/:id", verifyToken, async (req, res) => {
  try {
    const result = await Model.findById(req.params.id)
      .populate("admin", "name email")
      .populate("members", "name email");

    if (!result) {
      return res.status(404).json({ message: "Circle not found" });
    }

    res.status(200).json(result);
  } catch (err) {
    console.error("Error getting circle by ID:", err);
    res.status(500).json({ message: "Failed to fetch circle", error: err.message });
  }
});

// Join a circle
router.post("/join/:id", verifyToken, async (req, res) => {
  try {
    const circleId = req.params.id;
    const userId = req.user._id;

    const circle = await Model.findById(circleId);
    if (!circle) {
      return res.status(404).json({ message: "Circle not found" });
    }

    const updatedCircle = await Model.findByIdAndUpdate(
      circleId,
      { $addToSet: { members: userId } },
      { new: true }
    )
      .populate("admin", "name email")
      .populate("members", "name email");

    res.status(200).json({
      message: `Successfully joined ${updatedCircle.name}`,
      circle: updatedCircle,
    });
  } catch (err) {
    console.error("Error joining circle:", err);
    res.status(500).json({ message: "Failed to join circle", error: err.message });
  }
});

// Leave a circle
router.post("/leave/:id", verifyToken, async (req, res) => {
  try {
    const circleId = req.params.id;
    const userId = req.user._id;

    const circle = await Model.findById(circleId);
    if (!circle) {
      return res.status(404).json({ message: "Circle not found" });
    }

    // Admin check: if admin leaves, check if that's desired or warn
    const adminId = circle.admin ? (circle.admin._id || circle.admin).toString() : null;
    if (adminId && adminId === userId.toString()) {
      return res.status(400).json({
        message: "Circle admin cannot leave their own circle. You can delete the circle instead.",
      });
    }

    const updatedCircle = await Model.findByIdAndUpdate(
      circleId,
      { $pull: { members: userId } },
      { new: true }
    )
      .populate("admin", "name email")
      .populate("members", "name email");

    res.status(200).json({
      message: `Successfully left ${circle.name}`,
      circle: updatedCircle,
    });
  } catch (err) {
    console.error("Error leaving circle:", err);
    res.status(500).json({ message: "Failed to leave circle", error: err.message });
  }
});

// Update circle details
router.put("/update/:id", verifyToken, async (req, res) => {
  try {
    const circle = await Model.findById(req.params.id);
    if (!circle) {
      return res.status(404).json({ message: "Circle not found" });
    }

    const adminId = circle.admin ? (circle.admin._id || circle.admin).toString() : null;
    if (!adminId || adminId !== req.user._id.toString()) {
      return res.status(403).json({ message: "Forbidden: Only circle admin can update circle details" });
    }

    const updated = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate("admin", "name email")
      .populate("members", "name email");

    res.status(200).json(updated);
  } catch (err) {
    console.error("Error updating circle:", err);
    res.status(500).json({ message: "Failed to update circle", error: err.message });
  }
});

// Delete circle
router.delete("/delete/:id", verifyToken, async (req, res) => {
  try {
    const circle = await Model.findById(req.params.id);
    if (!circle) {
      return res.status(404).json({ message: "Circle not found" });
    }

    const adminId = circle.admin ? (circle.admin._id || circle.admin).toString() : null;
    if (!adminId || adminId !== req.user._id.toString()) {
      return res.status(403).json({ message: "Forbidden: Only circle admin can delete this circle" });
    }

    await Model.findByIdAndDelete(req.params.id);
    // Delete all meetings and notifications in this circle
    await MeetingModel.deleteMany({ circle: req.params.id });
    await NotificationModel.deleteMany({ circle: req.params.id });

    res.status(200).json({ message: "Circle, meetings, and notifications deleted successfully" });
  } catch (err) {
    console.error("Error deleting circle:", err);
    res.status(500).json({ message: "Failed to delete circle", error: err.message });
  }
});

module.exports = router;
