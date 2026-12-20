"use client";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import axios from "axios";
import toast from "react-hot-toast";

const CircleDetailsPage = () => {
  const { id: circleId } = useParams();
  const router = useRouter();

  const [currentUser] = useState(() => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      if (token) {
        try {
          return JSON.parse(atob(token.split(".")[1]));
        } catch {
          return null;
        }
      }
    }
    return null;
  });

  const [circle, setCircle] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Main active tab: "notifications" or "meetings"
  const [activeHubTab, setActiveHubTab] = useState("notifications");

  // Meeting schedule modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [filterType, setFilterType] = useState("all"); // "all", "online", "offline"

  // Meeting Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    meetingType: "online", // "online" or "offline"
    date: "",
    time: "",
    link: "",
    location: "",
  });

  // Notification post modal state
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifCategoryFilter, setNotifCategoryFilter] = useState("all");
  const [notifForm, setNotifForm] = useState({
    title: "",
    message: "",
    category: "announcement", // "announcement", "reminder", "general", "urgent"
  });

  // Load circle data, meetings & notifications
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please log in to view this circle.");
      router.push("/login");
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    Promise.all([
      axios.get(`http://localhost:5000/circle/getbyid/${circleId}`, { headers }),
      axios.get(`http://localhost:5000/meeting/getbycircle/${circleId}`, { headers }),
      axios.get(`http://localhost:5000/notification/getbycircle/${circleId}`, { headers }),
    ])
      .then(([circleRes, meetingsRes, notifsRes]) => {
        setCircle(circleRes.data);
        setMeetings(meetingsRes.data);
        setNotifications(notifsRes.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          toast.error("Session expired. Please log in again.");
          router.push("/login");
        } else {
          toast.error("Failed to load circle details.");
          setLoading(false);
        }
      });
  }, [circleId, router]);

  const isAdmin = Boolean(
    circle &&
      circle.admin &&
      currentUser &&
      String(circle.admin?._id || circle.admin) === String(currentUser._id)
  );

  const isMember = Boolean(
    circle &&
      currentUser &&
      circle.members?.some((m) => String(m?._id || m) === String(currentUser._id))
  );

  const handleJoinCircle = async () => {
    const token = localStorage.getItem("token");
    setActionLoading(true);
    try {
      const res = await axios.post(
        `http://localhost:5000/circle/join/${circleId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCircle(res.data.circle);
      toast.success(`You joined ${res.data.circle.name}!`);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to join circle.");
    } finally {
      setActionLoading(false);
    }
  };

  // Meeting scheduling
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      toast.error("Please enter a meeting title.");
      return;
    }
    if (!formData.date) {
      toast.error("Please select a meeting date.");
      return;
    }
    if (!formData.time) {
      toast.error("Please select a meeting time.");
      return;
    }
    if (formData.meetingType === "online" && !formData.link.trim()) {
      toast.error("Please provide an online meeting link (e.g. Google Meet or Zoom).");
      return;
    }
    if (formData.meetingType === "offline" && !formData.location.trim()) {
      toast.error("Please specify a location or venue for the offline meeting.");
      return;
    }

    setScheduleLoading(true);
    const token = localStorage.getItem("token");

    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        meetingType: formData.meetingType,
        date: formData.date,
        time: formData.time,
        link: formData.link,
        location: formData.location,
        circleId: circleId,
      };

      const res = await axios.post("http://localhost:5000/meeting/schedule", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success("Meeting scheduled successfully!");
      setMeetings((prev) => [...prev, res.data.meeting]);
      setIsModalOpen(false);
      setFormData({
        title: "",
        description: "",
        meetingType: "online",
        date: "",
        time: "",
        link: "",
        location: "",
      });
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to schedule meeting.");
    } finally {
      setScheduleLoading(false);
    }
  };

  const handleDeleteMeeting = async (meetingId, title) => {
    if (!confirm(`Are you sure you want to cancel the meeting "${title}"?`)) return;

    const token = localStorage.getItem("token");
    try {
      await axios.delete(`http://localhost:5000/meeting/delete/${meetingId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMeetings((prev) => prev.filter((m) => m._id !== meetingId));
      toast.success("Meeting cancelled.");
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to cancel meeting.");
    }
  };

  // Notification board handlers
  const handleNotifFormChange = (e) => {
    const { name, value } = e.target;
    setNotifForm((prev) => ({ ...prev, [name]: value }));
  };

  const handlePostNotification = async (e) => {
    e.preventDefault();

    if (!notifForm.title.trim()) {
      toast.error("Please enter a notification title.");
      return;
    }
    if (!notifForm.message.trim()) {
      toast.error("Please write a message for the notification.");
      return;
    }

    setNotifLoading(true);
    const token = localStorage.getItem("token");

    try {
      const payload = {
        title: notifForm.title,
        message: notifForm.message,
        category: notifForm.category,
        circleId: circleId,
      };

      const res = await axios.post("http://localhost:5000/notification/add", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success("Notification posted to circle board!");
      setNotifications((prev) => [res.data.notification, ...prev]);
      setIsNotifModalOpen(false);
      setNotifForm({
        title: "",
        message: "",
        category: "announcement",
      });
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to post notification.");
    } finally {
      setNotifLoading(false);
    }
  };

  const handleDeleteNotification = async (notifId, title) => {
    if (!confirm(`Are you sure you want to delete notification "${title}"?`)) return;

    const token = localStorage.getItem("token");
    try {
      await axios.delete(`http://localhost:5000/notification/delete/${notifId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) => prev.filter((n) => n._id !== notifId));
      toast.success("Notification deleted.");
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to delete notification.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    toast.success("Logged out successfully.");
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <svg
            className="animate-spin h-8 w-8 text-blue-600"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          <p className="text-sm text-gray-500 font-medium">Loading circle details...</p>
        </div>
      </div>
    );
  }

  if (!circle) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="text-5xl mb-3">◎</div>
        <h2 className="text-xl font-bold text-gray-800">Circle Not Found</h2>
        <p className="text-gray-500 text-sm mt-1">This circle does not exist or was deleted.</p>
        <button
          onClick={() => router.push("/browse-circle")}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition"
        >
          Back to Browse Circles
        </button>
      </div>
    );
  }

  // Filtered lists
  const filteredMeetings = meetings.filter((m) => {
    if (filterType === "online") return m.meetingType === "online";
    if (filterType === "offline") return m.meetingType === "offline";
    return true;
  });

  const onlineCount = meetings.filter((m) => m.meetingType === "online").length;
  const offlineCount = meetings.filter((m) => m.meetingType === "offline").length;

  const filteredNotifications = notifications.filter((n) => {
    if (notifCategoryFilter === "all") return true;
    return n.category === notifCategoryFilter;
  });

  const getCategoryBadge = (category) => {
    switch (category) {
      case "urgent":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
            <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
            🚨 Urgent Notice
          </span>
        );
      case "reminder":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            ⏰ Reminder
          </span>
        );
      case "general":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            💬 General
          </span>
        );
      case "announcement":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            📢 Announcement
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span
              onClick={() => router.push("/dashboard")}
              className="text-xl font-bold text-gray-900 tracking-tight cursor-pointer"
            >
              ◎ GBN
            </span>
            <div className="hidden md:flex items-center gap-2 text-sm text-gray-500">
              <span>/</span>
              <button
                onClick={() => router.push("/browse-circle")}
                className="hover:text-blue-600 transition"
              >
                Browse Circles
              </button>
              <span>/</span>
              <span className="text-gray-900 font-medium truncate max-w-xs">{circle.name}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/dashboard")}
              className="px-3.5 py-1.5 text-sm font-medium rounded-lg text-gray-700 hover:bg-gray-100 transition"
            >
              Dashboard
            </button>
            <button
              onClick={() => router.push("/browse-circle")}
              className="px-3.5 py-1.5 text-sm font-medium rounded-lg text-gray-700 hover:bg-gray-100 transition"
            >
              Browse
            </button>
            <button
              onClick={handleLogout}
              className="px-3.5 py-1.5 text-sm font-medium rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Circle Hero Header */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex items-start gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-3xl font-extrabold shadow-md flex-shrink-0">
                {circle.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{circle.name}</h1>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      👑 Admin
                    </span>
                  )}
                  {isMember && !isAdmin && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200">
                      ✓ Joined Member
                    </span>
                  )}
                </div>

                <p className="text-gray-600 text-sm sm:text-base mt-2 max-w-3xl leading-relaxed">
                  {circle.description}
                </p>

                <div className="flex flex-wrap items-center gap-4 mt-4 text-xs sm:text-sm text-gray-500">
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-400">Created by:</span>
                    <span className="font-semibold text-gray-800">
                      {circle.admin?.name || "Admin"}
                    </span>
                  </div>
                  <span>•</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-400">Members:</span>
                    <span className="font-semibold text-gray-800">
                      {circle.members?.length || 0}
                    </span>
                  </div>
                  <span>•</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-400">Created:</span>
                    <span>
                      {new Date(circle.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 flex-shrink-0 self-start md:self-auto">
              {(isMember || isAdmin) && (
                <button
                  id="post-notif-btn"
                  onClick={() => setIsNotifModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-xl text-sm font-semibold transition shadow-xs"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-4 h-4 text-blue-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"
                    />
                  </svg>
                  Post Notice
                </button>
              )}

              {isAdmin ? (
                <button
                  id="schedule-meeting-btn"
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-all hover:shadow"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Schedule Meeting
                </button>
              ) : isMember ? (
                <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-green-50 text-green-700 border border-green-200 rounded-xl text-sm font-semibold">
                  ✓ Joined Member
                </span>
              ) : (
                <button
                  onClick={handleJoinCircle}
                  disabled={actionLoading}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition disabled:opacity-50"
                >
                  {actionLoading ? "Joining..." : "Join Circle"}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Primary Hub Section: Switcher between Notification Board and Meetings */}
        <div className="flex items-center gap-2 mb-6 border-b border-gray-200 pb-3">
          <button
            onClick={() => setActiveHubTab("notifications")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition ${
              activeHubTab === "notifications"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            <span>📢 Notification Board</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-extrabold ${
                activeHubTab === "notifications"
                  ? "bg-white/20 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              {notifications.length}
            </span>
          </button>

          <button
            onClick={() => setActiveHubTab("meetings")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition ${
              activeHubTab === "meetings"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            <span>📅 Circle Meetings</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-extrabold ${
                activeHubTab === "meetings"
                  ? "bg-white/20 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              {meetings.length}
            </span>
          </button>
        </div>

        {/* Main Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left 2 Columns: Active Tab Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* ================= TAB 1: NOTIFICATION BOARD ================= */}
            {activeHubTab === "notifications" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      <span>Circle Notification Board</span>
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                      All circle members can post and view announcements, updates, and reminders.
                    </p>
                  </div>

                  {/* Category Filter Pills */}
                  <div className="flex flex-wrap items-center bg-gray-200/80 p-1 rounded-xl text-xs font-semibold">
                    <button
                      onClick={() => setNotifCategoryFilter("all")}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        notifCategoryFilter === "all"
                          ? "bg-white text-gray-900 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      All ({notifications.length})
                    </button>
                    <button
                      onClick={() => setNotifCategoryFilter("announcement")}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        notifCategoryFilter === "announcement"
                          ? "bg-white text-blue-700 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      📢 Notice
                    </button>
                    <button
                      onClick={() => setNotifCategoryFilter("reminder")}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        notifCategoryFilter === "reminder"
                          ? "bg-white text-amber-700 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      ⏰ Reminder
                    </button>
                    <button
                      onClick={() => setNotifCategoryFilter("urgent")}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        notifCategoryFilter === "urgent"
                          ? "bg-white text-red-700 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      🚨 Urgent
                    </button>
                  </div>
                </div>

                {/* Notifications List */}
                {filteredNotifications.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-3xl p-10 text-center">
                    <div className="text-4xl mb-3">📢</div>
                    <h3 className="text-base font-semibold text-gray-800">
                      No notifications on the board yet
                    </h3>
                    <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                      {isMember || isAdmin
                        ? "Be the first member to share an update, announcement, or reminder with the circle."
                        : "Join this circle to post notices and collaborate with fellow members."}
                    </p>
                    {(isMember || isAdmin) && (
                      <button
                        onClick={() => setIsNotifModalOpen(true)}
                        className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm"
                      >
                        + Post First Notification
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredNotifications.map((notif) => {
                      const authorId = (notif.postedBy?._id || notif.postedBy)?.toString();
                      const isAuthor = currentUser && authorId === currentUser._id?.toString();
                      const canDelete = isAuthor || isAdmin;
                      const authorName = notif.postedBy?.name || "Member";
                      const authorEmail = notif.postedBy?.email;
                      const isAuthorAdmin =
                        circle.admin &&
                        (circle.admin._id || circle.admin).toString() === authorId;

                      return (
                        <div
                          key={notif._id}
                          className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 hover:shadow-md transition-shadow relative"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                            <div className="space-y-2 flex-1">
                              {/* Category badge & Timestamp */}
                              <div className="flex flex-wrap items-center gap-2.5">
                                {getCategoryBadge(notif.category)}
                                <span className="text-xs text-gray-400">
                                  {new Date(notif.createdAt).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>

                              {/* Notification Title */}
                              <h3 className="text-lg font-bold text-gray-900">{notif.title}</h3>

                              {/* Notification Message */}
                              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                                {notif.message}
                              </p>

                              {/* Posted By Author Footer */}
                              <div className="flex items-center gap-2.5 pt-3 mt-2 border-t border-gray-100">
                                <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
                                  {authorName.charAt(0).toUpperCase()}
                                </div>
                                <div className="text-xs text-gray-600 flex items-center gap-1.5 flex-wrap">
                                  <span className="font-semibold text-gray-800">{authorName}</span>
                                  {isAuthor && (
                                    <span className="text-gray-400 font-normal">(You)</span>
                                  )}
                                  {isAuthorAdmin && (
                                    <span className="text-xs font-bold text-amber-600 bg-amber-50 px-1.5 py-0.2 rounded">
                                      Admin
                                    </span>
                                  )}
                                  {authorEmail && (
                                    <>
                                      <span>•</span>
                                      <span className="text-gray-400">{authorEmail}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Author or Admin Delete Action */}
                            {canDelete && (
                              <button
                                onClick={() =>
                                  handleDeleteNotification(notif._id, notif.title)
                                }
                                className="text-xs font-medium text-red-500 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg border border-transparent hover:border-red-100 transition self-end sm:self-start"
                                title="Delete this notification"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ================= TAB 2: CIRCLE MEETINGS ================= */}
            {activeHubTab === "meetings" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Circle Meetings</h2>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                      Online video conferences and offline in-person gatherings
                    </p>
                  </div>

                  {/* Filter Tabs */}
                  <div className="flex items-center bg-gray-200/80 p-1 rounded-xl text-xs font-semibold">
                    <button
                      onClick={() => setFilterType("all")}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        filterType === "all"
                          ? "bg-white text-gray-900 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      All ({meetings.length})
                    </button>
                    <button
                      onClick={() => setFilterType("online")}
                      className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1 ${
                        filterType === "online"
                          ? "bg-white text-blue-600 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      🌐 Online ({onlineCount})
                    </button>
                    <button
                      onClick={() => setFilterType("offline")}
                      className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1 ${
                        filterType === "offline"
                          ? "bg-white text-emerald-600 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      📍 Offline ({offlineCount})
                    </button>
                  </div>
                </div>

                {/* Meetings Cards */}
                {filteredMeetings.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-3xl p-10 text-center">
                    <div className="text-4xl mb-3">📅</div>
                    <h3 className="text-base font-semibold text-gray-800">No meetings scheduled</h3>
                    <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                      {isAdmin
                        ? "As the circle admin, you can schedule online sessions or offline venues for your members."
                        : "There are currently no meetings scheduled for this circle. The admin will schedule sessions soon."}
                    </p>
                    {isAdmin && (
                      <button
                        onClick={() => setIsModalOpen(true)}
                        className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2.5}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                        Schedule First Meeting
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredMeetings.map((m) => {
                      const isOnline = m.meetingType === "online";
                      return (
                        <div
                          key={m._id}
                          className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 hover:shadow-md transition-shadow relative"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                            <div className="space-y-2 flex-1">
                              {/* Badges & Meta */}
                              <div className="flex flex-wrap items-center gap-2">
                                {isOnline ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                    <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                                    🌐 Online Meeting
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    📍 Offline Meeting
                                  </span>
                                )}

                                <span className="text-xs text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full font-medium">
                                  📅 {m.date} at {m.time}
                                </span>
                              </div>

                              {/* Meeting Title */}
                              <h3 className="text-lg font-bold text-gray-900">{m.title}</h3>

                              {/* Description */}
                              {m.description && (
                                <p className="text-sm text-gray-600 leading-relaxed">
                                  {m.description}
                                </p>
                              )}

                              {/* Location or Meeting Link Details */}
                              <div className="pt-2">
                                {isOnline ? (
                                  <div className="flex flex-wrap items-center gap-3">
                                    <a
                                      href={
                                        m.link.startsWith("http://") || m.link.startsWith("https://")
                                          ? m.link
                                          : `https://${m.link}`
                                      }
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs sm:text-sm font-semibold shadow-sm transition"
                                    >
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="w-4 h-4"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                      >
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                                        />
                                      </svg>
                                      Join Online Meeting
                                    </a>
                                    <span className="text-xs text-gray-400 truncate max-w-xs font-mono">
                                      {m.link}
                                    </span>
                                  </div>
                                ) : (
                                  <div className="flex items-start gap-2 bg-emerald-50/70 border border-emerald-100 rounded-xl p-3 text-xs sm:text-sm text-emerald-900">
                                    <svg
                                      xmlns="http://www.w3.org/2000/svg"
                                      className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                      stroke="currentColor"
                                      strokeWidth={2}
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                      />
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                      />
                                    </svg>
                                    <div>
                                      <span className="font-semibold text-emerald-950">Venue: </span>
                                      <span>{m.location}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Admin Action: Cancel */}
                            {isAdmin && (
                              <button
                                onClick={() => handleDeleteMeeting(m._id, m.title)}
                                className="text-xs font-medium text-red-500 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg border border-transparent hover:border-red-100 transition self-end sm:self-start"
                                title="Cancel this meeting"
                              >
                                Cancel Meeting
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Col: Circle Members & Information */}
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center justify-between">
                <span>Circle Members</span>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600">
                  {circle.members?.length || 0}
                </span>
              </h2>

              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {circle.members && circle.members.length > 0 ? (
                  circle.members.map((member, idx) => {
                    const memberId = member?._id || member;
                    const memberName = member?.name || `Member ${idx + 1}`;
                    const isMemberAdmin =
                      circle.admin &&
                      (circle.admin._id || circle.admin).toString() ===
                        (memberId?.toString() || "");

                    return (
                      <div
                        key={memberId || idx}
                        className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
                            {memberName.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-800 truncate">
                              {memberName}
                              {currentUser && String(currentUser._id) === String(memberId) && (
                                <span className="text-xs text-gray-400 font-normal ml-1">
                                  (You)
                                </span>
                              )}
                            </p>
                            {member?.email && (
                              <p className="text-xs text-gray-400 truncate">{member.email}</p>
                            )}
                          </div>
                        </div>

                        {isMemberAdmin && (
                          <span className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full flex-shrink-0">
                            Admin
                          </span>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-gray-400 py-3 text-center">No members joined yet.</p>
                )}
              </div>
            </div>

            {/* About / Guidelines card */}
            <div className="bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-100 rounded-3xl p-6">
              <h3 className="text-sm font-bold text-indigo-950 mb-2">Circle Board Guidelines</h3>
              <ul className="text-xs text-indigo-900 space-y-2.5 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span>📢</span>
                  <span>
                    <strong>Notification Board:</strong> All circle members can post notices,
                    announcements, reminders, and updates.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span>🌐</span>
                  <span>
                    <strong>Online Meetings:</strong> Click &quot;Join Online Meeting&quot; to join video
                    calls scheduled by the admin.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span>📍</span>
                  <span>
                    <strong>Offline Meetings:</strong> Check venue addresses to meet circle members in
                    person.
                  </span>
                </li>
                {isAdmin && (
                  <li className="flex items-start gap-2">
                    <span>👑</span>
                    <span>
                      <strong>Admin Privileges:</strong> As circle admin, you can schedule meetings
                      and manage circle activities.
                    </span>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* POST NOTIFICATION MODAL (All Members & Admin) */}
      {isNotifModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-xl border border-gray-200 max-w-lg w-full p-6 sm:p-8 overflow-hidden relative">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Post Notification</h3>
                <p className="text-xs text-gray-500 mt-0.5">Circle: {circle.name}</p>
              </div>
              <button
                onClick={() => setIsNotifModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePostNotification} className="mt-5 space-y-4">
              {/* Category selector */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                  Category <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { key: "announcement", label: "📢 Notice", border: "border-blue-500", bg: "bg-blue-50 text-blue-800" },
                    { key: "reminder", label: "⏰ Reminder", border: "border-amber-500", bg: "bg-amber-50 text-amber-800" },
                    { key: "general", label: "💬 General", border: "border-purple-500", bg: "bg-purple-50 text-purple-800" },
                    { key: "urgent", label: "🚨 Urgent", border: "border-red-500", bg: "bg-red-50 text-red-800" },
                  ].map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setNotifForm((p) => ({ ...p, category: cat.key }))}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center ${
                        notifForm.category === cat.key
                          ? `${cat.border} ${cat.bg} ring-2 ring-offset-1`
                          : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={notifForm.title}
                  onChange={handleNotifFormChange}
                  placeholder="e.g. Study material shared or Room change"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Message / Details <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="message"
                  rows={4}
                  value={notifForm.message}
                  onChange={handleNotifFormChange}
                  placeholder="Write the full update or notification for circle members..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  required
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsNotifModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={notifLoading}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-50 flex items-center gap-2"
                >
                  {notifLoading ? (
                    <>
                      <svg
                        className="animate-spin h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8v8H4z"
                        />
                      </svg>
                      Posting...
                    </>
                  ) : (
                    "Post Notification"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SCHEDULE MEETING MODAL (Admin only) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-xl border border-gray-200 max-w-lg w-full p-6 sm:p-8 overflow-hidden relative">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Schedule a Meeting</h3>
                <p className="text-xs text-gray-500 mt-0.5">Circle: {circle.name}</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="mt-5 space-y-4">
              {/* Meeting Type Selection */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                  Meeting Format <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData((p) => ({ ...p, meetingType: "online" }))}
                    className={`p-3.5 rounded-2xl border text-left transition flex flex-col gap-1 ${
                      formData.meetingType === "online"
                        ? "border-blue-600 bg-blue-50/70 text-blue-900 ring-2 ring-blue-500"
                        : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <span className="text-lg">🌐</span>
                    <span className="text-sm font-bold">Online Meeting</span>
                    <span className="text-xs text-gray-500">Google Meet, Zoom, Teams</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData((p) => ({ ...p, meetingType: "offline" }))}
                    className={`p-3.5 rounded-2xl border text-left transition flex flex-col gap-1 ${
                      formData.meetingType === "offline"
                        ? "border-emerald-600 bg-emerald-50/70 text-emerald-900 ring-2 ring-emerald-500"
                        : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <span className="text-lg">📍</span>
                    <span className="text-sm font-bold">Offline Meeting</span>
                    <span className="text-xs text-gray-500">Physical venue / in-person</span>
                  </button>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Meeting Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleFormChange}
                  placeholder="e.g. Monthly Design Review or City Meetup"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Description / Agenda (Optional)
                </label>
                <textarea
                  name="description"
                  rows={2}
                  value={formData.description}
                  onChange={handleFormChange}
                  placeholder="What will members discuss or learn during this meeting?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>

              {/* Dynamic field based on format */}
              {formData.meetingType === "online" ? (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Meeting Link / URL <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="url"
                    name="link"
                    value={formData.link}
                    onChange={handleFormChange}
                    placeholder="https://meet.google.com/abc-defg-hij or Zoom URL"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Provide the link where members can join the online session.
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Venue / Physical Location <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleFormChange}
                    placeholder="e.g. Community Center Room 204, Downtown Plaza"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Provide the venue address, room, or meeting spot.
                  </p>
                </div>
              )}

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleFormChange}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                    Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    name="time"
                    value={formData.time}
                    onChange={handleFormChange}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scheduleLoading}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-50 flex items-center gap-2"
                >
                  {scheduleLoading ? (
                    <>
                      <svg
                        className="animate-spin h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8v8H4z"
                        />
                      </svg>
                      Scheduling...
                    </>
                  ) : (
                    "Schedule Meeting"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CircleDetailsPage;
