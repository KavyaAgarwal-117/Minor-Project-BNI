"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import toast from "react-hot-toast";

const API_BASE = "http://localhost:5000";

const CirclesTab = ({ circles, users, onRefresh }) => {
  const router = useRouter();
  const [search, setSearch] = useState("");

  const [editingCircle, setEditingCircle] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", description: "", adminId: "" });
  const [saving, setSaving] = useState(false);

  const [membersTarget, setMembersTarget] = useState(null);
  const [removingId, setRemovingId] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = circles.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.name?.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q) ||
      c.admin?.name?.toLowerCase().includes(q)
    );
  });

  const openEditModal = (circle) => {
    setEditingCircle(circle);
    setEditForm({
      name: circle.name || "",
      description: circle.description || "",
      adminId: circle.admin?._id || circle.admin || "",
    });
  };

  const handleSaveCircle = async (e) => {
    e.preventDefault();
    if (!editingCircle) return;
    if (!editForm.name.trim() || !editForm.description.trim()) {
      toast.error("Name and description are required.");
      return;
    }

    const token = localStorage.getItem("token");
    setSaving(true);
    try {
      await axios.put(
        `${API_BASE}/admin/circles/${editingCircle._id}`,
        editForm,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Circle updated successfully.");
      setEditingCircle(null);
      await onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update circle.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMember = async (circleId, userId) => {
    const token = localStorage.getItem("token");
    setRemovingId(userId);
    try {
      const res = await axios.post(
        `${API_BASE}/admin/circles/${circleId}/remove-member`,
        { userId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Member removed from circle.");
      setMembersTarget(res.data.circle);
      await onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove member.");
    } finally {
      setRemovingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const token = localStorage.getItem("token");
    setDeleting(true);
    try {
      await axios.delete(`${API_BASE}/admin/circles/${deleteTarget._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success(`Circle "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete circle.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Business Circles Management</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Inspect memberships, reassign circle admins, update details, or remove circles ({circles.length} total)
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search circle or admin..."
            className="px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 min-w-[220px]"
          />
          <button
            type="button"
            onClick={() => router.push("/add-circle")}
            className="px-4 py-2 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition shadow-xs"
          >
            + New Circle
          </button>
        </div>
      </div>

      {/* Circles Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-3xl p-12 text-center text-sm text-gray-500">
          No circles match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((circle) => (
            <div
              key={circle._id}
              className="bg-white border border-gray-200 rounded-3xl p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 font-extrabold text-base flex items-center justify-center shrink-0">
                      {circle.name?.charAt(0).toUpperCase() || "◎"}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-gray-900 truncate">{circle.name}</h3>
                      <p className="text-xs text-gray-500 truncate">
                        Admin: {circle.admin?.name || "Unassigned"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => router.push(`/circle/${circle._id}`)}
                    className="text-xs font-semibold text-blue-600 hover:underline shrink-0"
                  >
                    Open →
                  </button>
                </div>

                <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed mb-4">
                  {circle.description}
                </p>
              </div>

              <div>
                <div className="grid grid-cols-3 gap-2 text-center py-2.5 px-2 rounded-2xl bg-gray-50 border border-gray-100 mb-4">
                  <div>
                    <p className="text-sm font-extrabold text-gray-900">{circle.members?.length || 0}</p>
                    <p className="text-[10px] font-semibold text-gray-500 uppercase">Members</p>
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-blue-700">{circle.meetingsCount || 0}</p>
                    <p className="text-[10px] font-semibold text-gray-500 uppercase">Meetings</p>
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-amber-600">{circle.notificationsCount || 0}</p>
                    <p className="text-[10px] font-semibold text-gray-500 uppercase">Notices</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMembersTarget(circle)}
                    className="flex-1 py-2 px-3 text-xs font-semibold rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
                  >
                    Members
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(circle)}
                    className="flex-1 py-2 px-3 text-xs font-semibold rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(circle)}
                    className="py-2 px-3 text-xs font-semibold rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Circle Modal */}
      {editingCircle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-xl border border-gray-200 max-w-lg w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Edit Business Circle</h3>
            <form onSubmit={handleSaveCircle} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Circle Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Circle Admin (Organizer)</label>
                <select
                  value={editForm.adminId}
                  onChange={(e) => setEditForm((p) => ({ ...p, adminId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCircle(null)}
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect / Remove Members Modal */}
      {membersTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-xl border border-gray-200 max-w-lg w-full p-6 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">{membersTarget.name}</h3>
                <p className="text-xs text-gray-500">
                  {membersTarget.members?.length || 0} member(s) in this circle
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMembersTarget(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto space-y-2.5 pr-1">
              {(membersTarget.members || []).length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">No members in this circle.</p>
              ) : (
                membersTarget.members.map((m) => {
                  const isCircleAdmin =
                    String(membersTarget.admin?._id || membersTarget.admin) === String(m._id);
                  return (
                    <div
                      key={m._id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-gray-50 border border-gray-100"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-gray-900 truncate flex items-center gap-2">
                          {m.name}
                          {isCircleAdmin && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Circle Admin
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {m.email} · {m.city || "Unknown"}
                        </p>
                      </div>
                      {!isCircleAdmin && (
                        <button
                          type="button"
                          disabled={removingId === m._id}
                          onClick={() => handleRemoveMember(membersTarget._id, m._id)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50 shrink-0"
                        >
                          {removingId === m._id ? "Removing..." : "Remove"}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Circle Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-xl border border-gray-200 max-w-md w-full p-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-xl mx-auto mb-3 border border-red-100">
              ⚠️
            </div>
            <h3 className="text-lg font-bold text-gray-900">Delete Business Circle</h3>
            <p className="text-sm text-gray-600 mt-2 mb-5 leading-relaxed">
              Delete <strong className="text-gray-900">&quot;{deleteTarget.name}&quot;</strong>? This will permanently remove all scheduled meetings and notification board posts inside this circle.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CirclesTab;

