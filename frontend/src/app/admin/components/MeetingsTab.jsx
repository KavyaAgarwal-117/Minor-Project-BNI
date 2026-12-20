"use client";
import React, { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";

const API_BASE = "http://localhost:5000";

const MeetingsTab = ({
  meetings,
  circles,
  isModalOpen,
  setIsModalOpen,
  onRefresh,
}) => {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [formData, setFormData] = useState({
    circleId: "",
    title: "",
    description: "",
    meetingType: "online",
    date: "",
    time: "",
    link: "",
    location: "",
  });
  const [scheduling, setScheduling] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const todayStr = new Date().toISOString().split("T")[0];

  const filtered = meetings.filter((m) => {
    const matchesType = typeFilter === "all" || m.meetingType === typeFilter;
    const isUpcoming = m.date >= todayStr;
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "upcoming" && isUpcoming) ||
      (statusFilter === "past" && !isUpcoming);

    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      m.title?.toLowerCase().includes(q) ||
      m.circle?.name?.toLowerCase().includes(q) ||
      m.scheduledBy?.name?.toLowerCase().includes(q);

    return matchesType && matchesStatus && matchesSearch;
  });

  const handleSchedule = async (e) => {
    e.preventDefault();
    const targetCircleId = formData.circleId || circles[0]?._id || "";
    if (!targetCircleId) {
      toast.error("Please select a circle.");
      return;
    }

    const token = localStorage.getItem("token");
    setScheduling(true);
    try {
      await axios.post(
        `${API_BASE}/admin/meetings`,
        { ...formData, circleId: targetCircleId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Meeting scheduled successfully!");
      setIsModalOpen(false);
      setFormData({
        circleId: "",
        title: "",
        description: "",
        meetingType: "online",
        date: "",
        time: "",
        link: "",
        location: "",
      });
      await onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to schedule meeting.");
    } finally {
      setScheduling(false);
    }
  };

  const handleDeleteMeeting = async (id, title) => {
    if (!confirm(`Cancel meeting "${title}"?`)) return;
    const token = localStorage.getItem("token");
    setDeletingId(id);
    try {
      await axios.delete(`${API_BASE}/admin/meetings/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Meeting cancelled.");
      await onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to cancel meeting.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Meetings Oversight</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            View, schedule, or cancel online & offline meetings across all circles ({meetings.length} total)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search meeting or circle..."
            className="px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 min-w-[200px]"
          />

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold border border-gray-200 rounded-xl bg-white"
          >
            <option value="all">All Formats</option>
            <option value="online">Online Only</option>
            <option value="offline">Offline Only</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold border border-gray-200 rounded-xl bg-white"
          >
            <option value="all">All Dates</option>
            <option value="upcoming">Upcoming</option>
            <option value="past">Past</option>
          </select>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition shadow-xs"
          >
            + Schedule Meeting
          </button>
        </div>
      </div>

      {/* Meetings List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-3xl p-12 text-center text-sm text-gray-500">
          No meetings match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((m) => {
            const isUpcoming = m.date >= todayStr;
            return (
              <div
                key={m._id}
                className="bg-white border border-gray-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          m.meetingType === "online"
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {m.meetingType === "online" ? "🎥 Online" : "📍 Offline"}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          isUpcoming
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {isUpcoming ? "Upcoming" : "Completed"}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-gray-400">
                      {m.date} · {m.time}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-gray-900">{m.title}</h3>
                  <p className="text-xs font-semibold text-indigo-600 mt-0.5">
                    Circle: {m.circle?.name || "Unknown Circle"}
                  </p>
                  {m.description && (
                    <p className="text-xs text-gray-600 mt-2 line-clamp-2">{m.description}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0 text-gray-500 truncate">
                    {m.meetingType === "online" ? (
                      <a
                        href={m.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 font-semibold hover:underline truncate block"
                      >
                        🔗 {m.link}
                      </a>
                    ) : (
                      <span className="truncate block">📍 {m.location}</span>
                    )}
                    <span className="text-[11px] text-gray-400">
                      By {m.scheduledBy?.name || "Admin"}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === m._id}
                    onClick={() => handleDeleteMeeting(m._id, m.title)}
                    className="px-3 py-1.5 rounded-xl border border-red-200 text-red-600 font-semibold hover:bg-red-50 transition shrink-0 disabled:opacity-50"
                  >
                    {deletingId === m._id ? "Cancelling..." : "Cancel"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Meeting Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-xl border border-gray-200 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Schedule Meeting (Platform Admin)</h3>

            <form onSubmit={handleSchedule} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Target Circle</label>
                <select
                  value={formData.circleId || circles[0]?._id || ""}
                  onChange={(e) => setFormData((p) => ({ ...p, circleId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-white"
                  required
                >
                  {circles.length === 0 ? (
                    <option value="">No circles available</option>
                  ) : (
                    circles.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Meeting Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Monthly Business Referral Exchange"
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Format</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {["online", "offline"].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setFormData((p) => ({ ...p, meetingType: type }))}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                        formData.meetingType === type
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      {type === "online" ? "🎥 Online Video" : "📍 Offline In-Person"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData((p) => ({ ...p, date: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Time</label>
                  <input
                    type="time"
                    value={formData.time}
                    onChange={(e) => setFormData((p) => ({ ...p, time: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl"
                    required
                  />
                </div>
              </div>

              {formData.meetingType === "online" ? (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Meeting Link</label>
                  <input
                    type="url"
                    value={formData.link}
                    onChange={(e) => setFormData((p) => ({ ...p, link: e.target.value }))}
                    placeholder="https://meet.google.com/..."
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl"
                    required
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Venue / Address</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData((p) => ({ ...p, location: e.target.value }))}
                    placeholder="e.g., GBN Hub, Conference Room B"
                    className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Agenda / Notes</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Optional meeting agenda..."
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={scheduling}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={scheduling || circles.length === 0}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  {scheduling ? "Scheduling..." : "Schedule Meeting"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MeetingsTab;

