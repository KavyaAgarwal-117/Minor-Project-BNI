"use client";
import React, { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";

const API_BASE = "http://localhost:5000";

const CATEGORY_BADGES = {
  announcement: "bg-blue-50 text-blue-700 border-blue-200",
  reminder: "bg-amber-50 text-amber-700 border-amber-200",
  general: "bg-gray-100 text-gray-700 border-gray-200",
  urgent: "bg-red-50 text-red-700 border-red-200",
};

const NotificationsTab = ({
  notifications,
  circles,
  isModalOpen,
  setIsModalOpen,
  onRefresh,
}) => {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [deletingId, setDeletingId] = useState(null);

  const [formData, setFormData] = useState({
    circleId: "ALL",
    title: "",
    message: "",
    category: "announcement",
  });
  const [posting, setPosting] = useState(false);

  const filtered = notifications.filter((n) => {
    const matchesCat = categoryFilter === "all" || n.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      n.title?.toLowerCase().includes(q) ||
      n.message?.toLowerCase().includes(q) ||
      n.circle?.name?.toLowerCase().includes(q) ||
      n.postedBy?.name?.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const handlePost = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.message.trim()) {
      toast.error("Title and message are required.");
      return;
    }

    const token = localStorage.getItem("token");
    setPosting(true);
    try {
      const res = await axios.post(`${API_BASE}/admin/notifications`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success(res.data.message || "Notification posted!");
      setIsModalOpen(false);
      setFormData({
        circleId: "ALL",
        title: "",
        message: "",
        category: "announcement",
      });
      await onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to post notification.");
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this notification post?")) return;
    const token = localStorage.getItem("token");
    setDeletingId(id);
    try {
      await axios.delete(`${API_BASE}/admin/notifications/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Notification removed.");
      await onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete notification.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Notifications Moderation</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Moderate posts across all circle boards or broadcast announcements network-wide ({notifications.length} total)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notice, author, or circle..."
            className="px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 min-w-[210px]"
          />

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold border border-gray-200 rounded-xl bg-white"
          >
            <option value="all">All Categories</option>
            <option value="announcement">Announcement</option>
            <option value="reminder">Reminder</option>
            <option value="general">General</option>
            <option value="urgent">Urgent</option>
          </select>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition shadow-xs"
          >
            📢 Post / Broadcast
          </button>
        </div>
      </div>

      {/* Notifications List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-3xl p-12 text-center text-sm text-gray-500">
          No notifications found matching your filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => (
            <div
              key={n._id}
              className="bg-white border border-gray-200 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                      CATEGORY_BADGES[n.category] || CATEGORY_BADGES.general
                    }`}
                  >
                    {n.category}
                  </span>
                  <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                    ◎ {n.circle?.name || "Deleted Circle"}
                  </span>
                  <span className="text-xs text-gray-400">
                    {n.createdAt
                      ? new Date(n.createdAt).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : ""}
                  </span>
                </div>
                <h3 className="text-base font-bold text-gray-900">{n.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                  {n.message}
                </p>
                <p className="text-xs text-gray-400 pt-1">
                  Posted by <span className="font-semibold text-gray-600">{n.postedBy?.name || "Member"}</span> ({n.postedBy?.email || "—"})
                </p>
              </div>

              <button
                type="button"
                disabled={deletingId === n._id}
                onClick={() => handleDelete(n._id)}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition shrink-0 self-start disabled:opacity-50"
              >
                {deletingId === n._id ? "Removing..." : "Delete"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Post / Broadcast Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-xl border border-gray-200 max-w-lg w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Post Platform Notification</h3>
            <p className="text-xs text-gray-500 mb-4">
              Send a notice to one business circle or broadcast across every circle on the network.
            </p>

            <form onSubmit={handlePost} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Target Audience</label>
                <select
                  value={formData.circleId}
                  onChange={(e) => setFormData((p) => ({ ...p, circleId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-white"
                >
                  <option value="ALL">🌐 All Business Circles (Broadcast to {circles.length})</option>
                  {circles.map((c) => (
                    <option key={c._id} value={c._id}>
                      ◎ {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-white"
                >
                  <option value="announcement">Announcement</option>
                  <option value="reminder">Reminder</option>
                  <option value="general">General</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Q4 Global Networking Summit"
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Message</label>
                <textarea
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData((p) => ({ ...p, message: e.target.value }))}
                  placeholder="Write your message..."
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl"
                  required
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={posting}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={posting}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  {posting
                    ? "Posting..."
                    : formData.circleId === "ALL"
                      ? "Broadcast to All"
                      : "Post Notice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationsTab;

