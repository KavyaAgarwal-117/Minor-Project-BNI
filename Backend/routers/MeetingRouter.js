const express = require("express");
const MeetingModel = require("../models/meetingModel");
const CircleModel = require("../models/circleModel");
const verifyToken = require("../middleware/auth");

const router = express.Router();

/**
 * Schedule a meeting (Online or Offline) in a circle.
 * Only the circle admin is allowed to schedule meetings.
 */
router.post("/schedule", verifyToken, async (req, res) => {
  try {
    const { title, description, meetingType, date, time, link, location, circleId } = req.body;

    if (!title || !meetingType || !date || !time || !circleId) {
      return res.status(400).json({
        message: "Title, meeting type, date, time, and circleId are required.",
      });
    }

    if (!["online", "offline"].includes(meetingType)) {
      return res.status(400).json({
        message: "Meeting type must be either 'online' or 'offline'.",
      });
    }

    if (meetingType === "online" && (!link || !link.trim())) {
      return res.status(400).json({
        message: "A meeting link is required for online meetings.",
      });
    }

    if (meetingType === "offline" && (!location || !location.trim())) {
      return res.status(400).json({
        message: "A location or venue is required for offline meetings.",
      });
    }

    // Check circle existence and admin authorization
    const circle = await CircleModel.findById(circleId);
    if (!circle) {
      return res.status(404).json({ message: "Circle not found." });
    }

    const adminId = circle.admin ? (circle.admin._id || circle.admin).toString() : null;
    if (!adminId || adminId !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Forbidden: Only the circle admin can schedule meetings in this circle.",
      });
    }

    const newMeeting = new MeetingModel({
      title: title.trim(),
      description: description ? description.trim() : "",
      meetingType,
      date,
      time,
      link: meetingType === "online" ? link.trim() : "",
      location: meetingType === "offline" ? location.trim() : "",
      circle: circleId,
      scheduledBy: req.user._id,
    });

    const savedMeeting = await newMeeting.save();
    const populatedMeeting = await MeetingModel.findById(savedMeeting._id).populate(
      "scheduledBy",
      "name email"
    );

    return res.status(201).json({
      message: "Meeting scheduled successfully.",
      meeting: populatedMeeting,
    });
  } catch (error) {
    console.error("Error scheduling meeting:", error);
    return res.status(500).json({ message: "Failed to schedule meeting.", error: error.message });
  }
});

/**
 * Get all meetings for a specific circle.
 */
router.get("/getbycircle/:circleId", verifyToken, async (req, res) => {
  try {
    const { circleId } = req.params;
    const meetings = await MeetingModel.find({ circle: circleId })
      .populate("scheduledBy", "name email")
      .sort({ date: 1, time: 1 });

    return res.status(200).json(meetings);
  } catch (error) {
    console.error("Error fetching meetings:", error);
    return res.status(500).json({ message: "Failed to fetch meetings.", error: error.message });
  }
});

/**
 * Delete / cancel a scheduled meeting.
 * Allowed for the meeting scheduler or the circle admin.
 */
router.delete("/delete/:id", verifyToken, async (req, res) => {
  try {
    const meeting = await MeetingModel.findById(req.params.id);
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found." });
    }

    const circle = await CircleModel.findById(meeting.circle);
    const circleAdminId = circle && circle.admin ? (circle.admin._id || circle.admin).toString() : null;
    const schedulerId = meeting && meeting.scheduledBy ? (meeting.scheduledBy._id || meeting.scheduledBy).toString() : null;
    const currentUserId = req.user._id.toString();

    if (currentUserId !== schedulerId && currentUserId !== circleAdminId) {
      return res.status(403).json({
        message: "Forbidden: Only the circle admin can cancel or delete this meeting.",
      });
    }

    await MeetingModel.findByIdAndDelete(req.params.id);
    return res.status(200).json({ message: "Meeting cancelled successfully." });
  } catch (error) {
    console.error("Error deleting meeting:", error);
    return res.status(500).json({ message: "Failed to cancel meeting.", error: error.message });
  }
});

module.exports = router;

