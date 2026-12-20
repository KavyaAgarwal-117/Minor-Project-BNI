const express = require("express");
const NotificationModel = require("../models/notificationModel");
const CircleModel = require("../models/circleModel");
const verifyToken = require("../middleware/auth");

const router = express.Router();

/**
 * Post a notification on the circle's notification board.
 * All circle members and circle admin can post.
 */
router.post("/add", verifyToken, async (req, res) => {
  try {
    const { title, message, category, circleId } = req.body;

    if (!title || !title.trim() || !message || !message.trim() || !circleId) {
      return res.status(400).json({
        message: "Title, message, and circleId are required.",
      });
    }

    const circle = await CircleModel.findById(circleId);
    if (!circle) {
      return res.status(404).json({ message: "Circle not found." });
    }

    const currentUserId = req.user._id.toString();
    const isAdmin = Boolean(
      circle.admin && (circle.admin._id || circle.admin).toString() === currentUserId
    );
    const isMember = Boolean(
      circle.members &&
        circle.members.some((m) => (m._id || m).toString() === currentUserId)
    );

    if (!isAdmin && !isMember) {
      return res.status(403).json({
        message: "Forbidden: You must be a member of this circle to post notifications.",
      });
    }

    const validCategories = ["announcement", "reminder", "general", "urgent"];
    const chosenCategory = validCategories.includes(category) ? category : "announcement";

    const newNotification = new NotificationModel({
      title: title.trim(),
      message: message.trim(),
      category: chosenCategory,
      circle: circleId,
      postedBy: req.user._id,
    });

    const saved = await newNotification.save();
    const populated = await NotificationModel.findById(saved._id).populate(
      "postedBy",
      "name email"
    );

    return res.status(201).json({
      message: "Notification posted successfully.",
      notification: populated,
    });
  } catch (err) {
    console.error("Error posting notification:", err);
    return res.status(500).json({ message: "Failed to post notification.", error: err.message });
  }
});

/**
 * Get all notifications for a specific circle.
 * Visible to all circle members.
 */
router.get("/getbycircle/:circleId", verifyToken, async (req, res) => {
  try {
    const { circleId } = req.params;

    const notifications = await NotificationModel.find({ circle: circleId })
      .populate("postedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json(notifications);
  } catch (err) {
    console.error("Error fetching notifications:", err);
    return res.status(500).json({ message: "Failed to fetch notifications.", error: err.message });
  }
});

/**
 * Delete a notification.
 * Allowed for the author of the post or the circle admin.
 */
router.delete("/delete/:id", verifyToken, async (req, res) => {
  try {
    const notification = await NotificationModel.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: "Notification not found." });
    }

    const circle = await CircleModel.findById(notification.circle);
    const circleAdminId = circle && circle.admin ? (circle.admin._id || circle.admin).toString() : null;
    const authorId = (notification.postedBy?._id || notification.postedBy).toString();
    const currentUserId = req.user._id.toString();

    if (currentUserId !== authorId && currentUserId !== circleAdminId) {
      return res.status(403).json({
        message: "Forbidden: Only the post author or circle admin can delete this notification.",
      });
    }

    await NotificationModel.findByIdAndDelete(req.params.id);
    return res.status(200).json({ message: "Notification deleted successfully." });
  } catch (err) {
    console.error("Error deleting notification:", err);
    return res.status(500).json({ message: "Failed to delete notification.", error: err.message });
  }
});

module.exports = router;

