const express = require("express");
const jwt = require("jsonwebtoken");
const UserModel = require("../models/UserModel");
const CircleModel = require("../models/circleModel");
const MeetingModel = require("../models/meetingModel");
const NotificationModel = require("../models/notificationModel");
const verifyToken = require("../middleware/auth");
const verifyAdmin = require("../middleware/adminAuth");

const router = express.Router();

/**
 * Check whether the current user is a platform admin and whether any admin exists.
 */
router.get("/status", verifyToken, async (req, res) => {
  try {
    const [currentUser, adminCount] = await Promise.all([
      UserModel.findById(req.user._id).select("-password"),
      UserModel.countDocuments({ role: "admin" }),
    ]);

    if (!currentUser) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.status(200).json({
      isAdmin: currentUser.role === "admin",
      hasAnyAdmin: adminCount > 0,
      user: currentUser,
    });
  } catch (err) {
    console.error("Error checking admin status:", err);
    return res.status(500).json({ message: "Failed to check admin status." });
  }
});

/**
 * One-time bootstrap endpoint to claim the first platform admin account.
 * Locked permanently as soon as at least one admin exists.
 */
router.post("/bootstrap", verifyToken, async (req, res) => {
  try {
    const adminCount = await UserModel.countDocuments({ role: "admin" });
    if (adminCount > 0) {
      return res.status(403).json({
        message: "A platform admin already exists. Ask an existing admin to grant access.",
      });
    }

    const updatedUser = await UserModel.findByIdAndUpdate(
      req.user._id,
      { role: "admin" },
      { new: true }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found." });
    }

    const token = jwt.sign(
      { _id: updatedUser._id, name: updatedUser.name, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      message: "Platform admin access initialized successfully.",
      token,
      user: updatedUser,
    });
  } catch (err) {
    console.error("Error bootstrapping admin:", err);
    return res.status(500).json({ message: "Failed to initialize platform admin." });
  }
});

/**
 * Platform-wide KPIs, analytics breakdowns, and recent activity feed.
 */
router.get("/overview", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [users, circles, meetings, notifications] = await Promise.all([
      UserModel.find().select("-password").sort({ createdAt: -1 }),
      CircleModel.find()
        .populate("admin", "name email")
        .sort({ createdAt: -1 }),
      MeetingModel.find()
        .populate("circle", "name")
        .populate("scheduledBy", "name email")
        .sort({ date: 1, time: 1 }),
      NotificationModel.find()
        .populate("circle", "name")
        .populate("postedBy", "name email")
        .sort({ createdAt: -1 }),
    ]);

    const todayStr = new Date().toISOString().split("T")[0];

    const totalAdmins = users.filter((u) => u.role === "admin").length;
    const totalMemberships = circles.reduce(
      (sum, c) => sum + (Array.isArray(c.members) ? c.members.length : 0),
      0
    );

    const onlineMeetings = meetings.filter((m) => m.meetingType === "online").length;
    const offlineMeetings = meetings.filter((m) => m.meetingType === "offline").length;
    const upcomingMeetingsList = meetings.filter((m) => m.date >= todayStr);
    const pastMeetingsCount = meetings.length - upcomingMeetingsList.length;

    const notificationCategories = {
      announcement: 0,
      reminder: 0,
      general: 0,
      urgent: 0,
    };
    for (const n of notifications) {
      if (notificationCategories[n.category] !== undefined) {
        notificationCategories[n.category] += 1;
      }
    }

    const cityMap = new Map();
    for (const u of users) {
      const city = (u.city || "Unknown").trim() || "Unknown";
      cityMap.set(city, (cityMap.get(city) || 0) + 1);
    }
    const cities = Array.from(cityMap.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const topCircles = [...circles]
      .sort((a, b) => (b.members?.length || 0) - (a.members?.length || 0))
      .slice(0, 5)
      .map((c) => ({
        _id: c._id,
        name: c.name,
        memberCount: c.members?.length || 0,
        adminName: c.admin?.name || "Organizer",
      }));

    return res.status(200).json({
      stats: {
        totalUsers: users.length,
        totalAdmins,
        totalCircles: circles.length,
        totalMemberships,
        totalMeetings: meetings.length,
        upcomingMeetings: upcomingMeetingsList.length,
        onlineMeetings,
        offlineMeetings,
        totalNotifications: notifications.length,
        urgentNotifications: notificationCategories.urgent,
      },
      breakdowns: {
        cities,
        topCircles,
        notificationCategories,
        meetingTypes: {
          online: onlineMeetings,
          offline: offlineMeetings,
          upcoming: upcomingMeetingsList.length,
          past: pastMeetingsCount,
        },
      },
      recentActivity: {
        users: users.slice(0, 5),
        circles: circles.slice(0, 5),
        upcomingMeetings: upcomingMeetingsList.slice(0, 5),
        notifications: notifications.slice(0, 5),
      },
    });
  } catch (err) {
    console.error("Error fetching admin overview:", err);
    return res.status(500).json({ message: "Failed to load overview metrics." });
  }
});

/**
 * List all users with circle administration and membership counts.
 */
router.get("/users", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [users, circles] = await Promise.all([
      UserModel.find().select("-password").sort({ createdAt: -1 }).lean(),
      CircleModel.find().select("admin members").lean(),
    ]);

    const adminCountMap = new Map();
    const joinedCountMap = new Map();

    for (const c of circles) {
      if (c.admin) {
        const aId = c.admin.toString();
        adminCountMap.set(aId, (adminCountMap.get(aId) || 0) + 1);
      }
      if (Array.isArray(c.members)) {
        for (const m of c.members) {
          const mId = m.toString();
          joinedCountMap.set(mId, (joinedCountMap.get(mId) || 0) + 1);
        }
      }
    }

    const enrichedUsers = users.map((u) => {
      const uid = u._id.toString();
      return {
        ...u,
        role: u.role || "user",
        adminCirclesCount: adminCountMap.get(uid) || 0,
        joinedCirclesCount: joinedCountMap.get(uid) || 0,
      };
    });

    return res.status(200).json(enrichedUsers);
  } catch (err) {
    console.error("Error fetching admin users:", err);
    return res.status(500).json({ message: "Failed to fetch users." });
  }
});

/**
 * Update a user's profile fields or platform role.
 */
router.put("/users/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { name, city, role } = req.body;
    const targetUser = await UserModel.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    if (role !== undefined && !["user", "admin"].includes(role)) {
      return res.status(400).json({ message: "Role must be 'user' or 'admin'." });
    }

    // Prevent demoting the last remaining platform admin
    if (targetUser.role === "admin" && role === "user") {
      const adminCount = await UserModel.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res.status(400).json({
          message: "Cannot demote the last remaining platform admin.",
        });
      }
    }

    const updates = {};
    if (typeof name === "string" && name.trim()) updates.name = name.trim();
    if (typeof city === "string") updates.city = city.trim() || "Unknown";
    if (role) updates.role = role;

    const updated = await UserModel.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    }).select("-password");

    return res.status(200).json({
      message: "User updated successfully.",
      user: updated,
    });
  } catch (err) {
    console.error("Error updating user:", err);
    return res.status(500).json({ message: "Failed to update user." });
  }
});

/**
 * Delete a user account and clean up related memberships, circles, meetings, and notifications.
 */
router.delete("/users/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot delete your own admin account." });
    }

    const targetUser = await UserModel.findById(targetId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    if (targetUser.role === "admin") {
      const adminCount = await UserModel.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res.status(400).json({
          message: "Cannot delete the last remaining platform admin.",
        });
      }
    }

    // Delete circles owned by this user and their cascading records
    const ownedCircles = await CircleModel.find({ admin: targetId }).select("_id");
    const ownedCircleIds = ownedCircles.map((c) => c._id);

    if (ownedCircleIds.length > 0) {
      await Promise.all([
        MeetingModel.deleteMany({ circle: { $in: ownedCircleIds } }),
        NotificationModel.deleteMany({ circle: { $in: ownedCircleIds } }),
        CircleModel.deleteMany({ _id: { $in: ownedCircleIds } }),
      ]);
    }

    // Remove user from all remaining circles and clean up authored records
    await Promise.all([
      CircleModel.updateMany({ members: targetId }, { $pull: { members: targetId } }),
      MeetingModel.deleteMany({ scheduledBy: targetId }),
      NotificationModel.deleteMany({ postedBy: targetId }),
      UserModel.findByIdAndDelete(targetId),
    ]);

    return res.status(200).json({ message: "User and associated data deleted successfully." });
  } catch (err) {
    console.error("Error deleting user:", err);
    return res.status(500).json({ message: "Failed to delete user." });
  }
});

/**
 * List all circles with admin, members, and meeting/notification counts.
 */
router.get("/circles", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [circles, meetings, notifications] = await Promise.all([
      CircleModel.find()
        .populate("admin", "name email city")
        .populate("members", "name email city")
        .sort({ createdAt: -1 })
        .lean(),
      MeetingModel.find().select("circle").lean(),
      NotificationModel.find().select("circle").lean(),
    ]);

    const meetingCountMap = new Map();
    for (const m of meetings) {
      const cId = m.circle?.toString();
      if (cId) meetingCountMap.set(cId, (meetingCountMap.get(cId) || 0) + 1);
    }

    const notifCountMap = new Map();
    for (const n of notifications) {
      const cId = n.circle?.toString();
      if (cId) notifCountMap.set(cId, (notifCountMap.get(cId) || 0) + 1);
    }

    const enriched = circles.map((c) => {
      const cId = c._id.toString();
      return {
        ...c,
        meetingsCount: meetingCountMap.get(cId) || 0,
        notificationsCount: notifCountMap.get(cId) || 0,
      };
    });

    return res.status(200).json(enriched);
  } catch (err) {
    console.error("Error fetching admin circles:", err);
    return res.status(500).json({ message: "Failed to fetch circles." });
  }
});

/**
 * Update circle details or reassign its circle admin.
 */
router.put("/circles/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { name, description, adminId } = req.body;
    const circle = await CircleModel.findById(req.params.id);
    if (!circle) {
      return res.status(404).json({ message: "Circle not found." });
    }

    const updateFields = {};
    if (typeof name === "string" && name.trim()) updateFields.name = name.trim();
    if (typeof description === "string" && description.trim()) {
      updateFields.description = description.trim();
    }

    const updateQuery = { $set: updateFields };

    if (adminId) {
      const newAdmin = await UserModel.findById(adminId);
      if (!newAdmin) {
        return res.status(404).json({ message: "Selected new admin user not found." });
      }
      updateFields.admin = adminId;
      updateQuery.$addToSet = { members: adminId };
    }

    const updated = await CircleModel.findByIdAndUpdate(req.params.id, updateQuery, {
      new: true,
    })
      .populate("admin", "name email city")
      .populate("members", "name email city");

    return res.status(200).json({
      message: "Circle updated successfully.",
      circle: updated,
    });
  } catch (err) {
    console.error("Error updating circle:", err);
    return res.status(500).json({ message: "Failed to update circle." });
  }
});

/**
 * Remove a member from a circle (circle admin must be reassigned before removal).
 */
router.post("/circles/:id/remove-member", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ message: "userId is required." });
    }

    const circle = await CircleModel.findById(req.params.id);
    if (!circle) {
      return res.status(404).json({ message: "Circle not found." });
    }

    const adminId = circle.admin ? (circle.admin._id || circle.admin).toString() : null;
    if (adminId && adminId === userId.toString()) {
      return res.status(400).json({
        message: "Cannot remove the circle admin. Reassign the circle admin first.",
      });
    }

    const updated = await CircleModel.findByIdAndUpdate(
      req.params.id,
      { $pull: { members: userId } },
      { new: true }
    )
      .populate("admin", "name email city")
      .populate("members", "name email city");

    return res.status(200).json({
      message: "Member removed from circle.",
      circle: updated,
    });
  } catch (err) {
    console.error("Error removing member:", err);
    return res.status(500).json({ message: "Failed to remove member from circle." });
  }
});

/**
 * Delete a circle and cascade-delete its meetings and notifications.
 */
router.delete("/circles/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const circle = await CircleModel.findById(req.params.id);
    if (!circle) {
      return res.status(404).json({ message: "Circle not found." });
    }

    await Promise.all([
      CircleModel.findByIdAndDelete(req.params.id),
      MeetingModel.deleteMany({ circle: req.params.id }),
      NotificationModel.deleteMany({ circle: req.params.id }),
    ]);

    return res.status(200).json({
      message: "Circle and all associated meetings and notifications deleted.",
    });
  } catch (err) {
    console.error("Error deleting circle:", err);
    return res.status(500).json({ message: "Failed to delete circle." });
  }
});

/**
 * List all meetings across all circles.
 */
router.get("/meetings", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const meetings = await MeetingModel.find()
      .populate("circle", "name")
      .populate("scheduledBy", "name email")
      .sort({ date: -1, time: -1 });

    return res.status(200).json(meetings);
  } catch (err) {
    console.error("Error fetching admin meetings:", err);
    return res.status(500).json({ message: "Failed to fetch meetings." });
  }
});

/**
 * Schedule a meeting in any circle as platform admin.
 */
router.post("/meetings", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { title, description, meetingType, date, time, link, location, circleId } = req.body;

    if (!title || !meetingType || !date || !time || !circleId) {
      return res.status(400).json({
        message: "Title, meeting type, date, time, and circleId are required.",
      });
    }

    if (!["online", "offline"].includes(meetingType)) {
      return res.status(400).json({ message: "Meeting type must be 'online' or 'offline'." });
    }

    if (meetingType === "online" && (!link || !link.trim())) {
      return res.status(400).json({ message: "A meeting link is required for online meetings." });
    }

    if (meetingType === "offline" && (!location || !location.trim())) {
      return res.status(400).json({ message: "A venue/location is required for offline meetings." });
    }

    const circle = await CircleModel.findById(circleId);
    if (!circle) {
      return res.status(404).json({ message: "Circle not found." });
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

    const saved = await newMeeting.save();
    const populated = await MeetingModel.findById(saved._id)
      .populate("circle", "name")
      .populate("scheduledBy", "name email");

    return res.status(201).json({
      message: "Meeting scheduled successfully.",
      meeting: populated,
    });
  } catch (err) {
    console.error("Error scheduling admin meeting:", err);
    return res.status(500).json({ message: "Failed to schedule meeting." });
  }
});

/**
 * Cancel / delete any meeting across the platform.
 */
router.delete("/meetings/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const deleted = await MeetingModel.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Meeting not found." });
    }

    return res.status(200).json({ message: "Meeting cancelled successfully." });
  } catch (err) {
    console.error("Error deleting meeting:", err);
    return res.status(500).json({ message: "Failed to delete meeting." });
  }
});

/**
 * List all notifications across all circles.
 */
router.get("/notifications", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const notifications = await NotificationModel.find()
      .populate("circle", "name")
      .populate("postedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json(notifications);
  } catch (err) {
    console.error("Error fetching admin notifications:", err);
    return res.status(500).json({ message: "Failed to fetch notifications." });
  }
});

/**
 * Post a notification to a specific circle or broadcast to ALL circles.
 */
router.post("/notifications", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { title, message, category, circleId } = req.body;

    if (!title || !title.trim() || !message || !message.trim() || !circleId) {
      return res.status(400).json({
        message: "Title, message, and target circle are required.",
      });
    }

    const validCategories = ["announcement", "reminder", "general", "urgent"];
    const chosenCategory = validCategories.includes(category) ? category : "announcement";

    if (circleId === "ALL") {
      const allCircles = await CircleModel.find().select("_id");
      if (allCircles.length === 0) {
        return res.status(400).json({ message: "No circles exist on the platform yet." });
      }

      const docs = allCircles.map((c) => ({
        title: title.trim(),
        message: message.trim(),
        category: chosenCategory,
        circle: c._id,
        postedBy: req.user._id,
      }));

      const inserted = await NotificationModel.insertMany(docs);
      const insertedIds = inserted.map((d) => d._id);
      const populated = await NotificationModel.find({ _id: { $in: insertedIds } })
        .populate("circle", "name")
        .populate("postedBy", "name email")
        .sort({ createdAt: -1 });

      return res.status(201).json({
        message: `Broadcast posted to ${allCircles.length} circle(s).`,
        notifications: populated,
      });
    }

    const circle = await CircleModel.findById(circleId);
    if (!circle) {
      return res.status(404).json({ message: "Circle not found." });
    }

    const saved = await new NotificationModel({
      title: title.trim(),
      message: message.trim(),
      category: chosenCategory,
      circle: circleId,
      postedBy: req.user._id,
    }).save();

    const populated = await NotificationModel.findById(saved._id)
      .populate("circle", "name")
      .populate("postedBy", "name email");

    return res.status(201).json({
      message: "Notification posted successfully.",
      notifications: [populated],
    });
  } catch (err) {
    console.error("Error posting admin notification:", err);
    return res.status(500).json({ message: "Failed to post notification." });
  }
});

/**
 * Delete any notification across the platform.
 */
router.delete("/notifications/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const deleted = await NotificationModel.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Notification not found." });
    }

    return res.status(200).json({ message: "Notification deleted successfully." });
  } catch (err) {
    console.error("Error deleting notification:", err);
    return res.status(500).json({ message: "Failed to delete notification." });
  }
});

module.exports = router;

