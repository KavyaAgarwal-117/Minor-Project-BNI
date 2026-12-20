"use client";
import axios from "axios";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";

const Dashboard = () => {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [myCircles, setMyCircles] = useState([]);
  const [joinedCircles, setJoinedCircles] = useState([]);
  const [allCircles, setAllCircles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdminLink, setShowAdminLink] = useState(false);

  // Leave circle confirmation modal state
  const [leaveTarget, setLeaveTarget] = useState(null); // { id, name }
  const [leaveLoading, setLeaveLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please log in to view your dashboard.");
      router.push("/login");
      return;
    }

    // Decode token payload
    let payload;
    try {
      payload = JSON.parse(atob(token.split(".")[1]));
    } catch {
      toast.error("Invalid session. Please log in again.");
      router.push("/login");
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    // Fetch user profile + all circles + admin status in parallel
    Promise.all([
      axios.get(`http://localhost:5000/user/getbyid/${payload._id}`, { headers }),
      axios.get("http://localhost:5000/circle/getall", { headers }),
      axios.get("http://localhost:5000/admin/status", { headers }).catch(() => ({ data: null })),
    ])
      .then(([userRes, circlesRes, adminRes]) => {
        setUser(userRes.data);
        if (adminRes?.data && (adminRes.data.isAdmin || !adminRes.data.hasAnyAdmin)) {
          setShowAdminLink(true);
        }
        const all = circlesRes.data;
        setAllCircles(all);

        const currentUserId = String(payload._id);

        // Circles where user is admin
        const adminCircles = all.filter(
          (c) => c.admin && String(c.admin?._id || c.admin) === currentUserId
        );
        setMyCircles(adminCircles);

        // Circles joined by user (where user is a member)
        const joined = all.filter((c) =>
          c.members?.some((m) => String(m?._id || m) === currentUserId)
        );
        setJoinedCircles(joined);

        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          toast.error("Session expired. Please log in again.");
          router.push("/login");
        } else {
          toast.error("Failed to load dashboard.");
          setLoading(false);
        }
      });
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    toast.success("Logged out successfully.");
    router.push("/login");
  };

  const handleDeleteCircle = (id, name) => {
    const token = localStorage.getItem("token");
    if (!confirm(`Delete circle "${name}"? This will also remove all scheduled meetings.`)) return;

    axios
      .delete(`http://localhost:5000/circle/delete/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then(() => {
        setMyCircles((prev) => prev.filter((c) => c._id !== id));
        setJoinedCircles((prev) => prev.filter((c) => c._id !== id));
        setAllCircles((prev) => prev.filter((c) => c._id !== id));
        toast.success(`"${name}" deleted.`);
      })
      .catch(() => toast.error("Failed to delete circle."));
  };

  const confirmLeaveCircle = async () => {
    if (!leaveTarget) return;
    const token = localStorage.getItem("token");
    setLeaveLoading(true);
    try {
      await axios.post(
        `http://localhost:5000/circle/leave/${leaveTarget.id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setJoinedCircles((prev) => prev.filter((c) => c._id !== leaveTarget.id));
      toast.success(`You have left "${leaveTarget.name}".`);
      setLeaveTarget(null);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to leave circle.");
    } finally {
      setLeaveLoading(false);
    }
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
          <p className="text-sm text-gray-500 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const stats = [
    {
      label: "Joined Circles",
      value: joinedCircles.length,
      icon: "✓",
      color: "bg-emerald-50 text-emerald-600 border border-emerald-100",
    },
    {
      label: "Circles You Manage",
      value: myCircles.length,
      icon: "👑",
      color: "bg-indigo-50 text-indigo-600 border border-indigo-100",
    },
    {
      label: "Platform Circles",
      value: allCircles.length,
      icon: "◎",
      color: "bg-blue-50 text-blue-600 border border-blue-100",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <span
            onClick={() => router.push("/dashboard")}
            className="text-xl font-bold text-gray-900 tracking-tight cursor-pointer"
          >
            ◎ GBN
          </span>
          <div className="flex items-center gap-3">
            {showAdminLink && (
              <a
                href="/admin"
                className="px-4 py-2 text-sm font-semibold rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
              >
                🛡️ Admin Dashboard
              </a>
            )}
            <a
              href="/browse-circle"
              className="px-4 py-2 text-sm font-medium rounded-xl text-gray-700 hover:bg-gray-100 transition-colors"
            >
              Browse Circles
            </a>
            <a
              href="/add-circle"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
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
              New Circle
            </a>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Welcome banner */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-3xl p-8 mb-8 text-white shadow-md">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-3xl font-extrabold shadow-inner">
              {user?.name?.charAt(0).toUpperCase() ?? "?"}
            </div>
            <div>
              <p className="text-blue-100 text-xs sm:text-sm font-medium uppercase tracking-wider">
                Welcome back
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">{user?.name ?? "User"}</h1>
              <p className="text-blue-100 text-xs sm:text-sm mt-1">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-10">
          {stats.map((s) => (
            <div
              key={s.label}
              className="bg-white border border-gray-200 rounded-2xl p-5 flex items-center gap-4 shadow-sm"
            >
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl ${s.color}`}
              >
                {s.icon}
              </div>
              <div>
                <p className="text-2xl font-extrabold text-gray-900">{s.value}</p>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {s.label}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* SECTION 1: JOINED CIRCLES */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <span>Joined Circles</span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {joinedCircles.length} Joined
                </span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Circles where you are an active member. View upcoming online & offline meetings.
              </p>
            </div>
            <a
              href="/browse-circle"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              Browse more circles →
            </a>
          </div>

          {joinedCircles.length === 0 ? (
            <div className="bg-white border border-dashed border-gray-300 rounded-3xl p-10 text-center">
              <div className="text-4xl mb-3">🤝</div>
              <h3 className="text-base font-bold text-gray-800">You haven&apos;t joined any circles yet</h3>
              <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
                Explore our community circles and join ones that match your interests to access
                scheduled online and offline meetings.
              </p>
              <a
                href="/browse-circle"
                className="mt-4 inline-block px-5 py-2.5 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm"
              >
                Browse Circles
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {joinedCircles.map((circle) => {
                const isAdmin = Boolean(
                  circle.admin &&
                  String(circle.admin?._id || circle.admin) === String(user?._id)
                );

                return (
                  <div
                    key={circle._id}
                    className="bg-white border border-gray-200 rounded-3xl p-6 flex flex-col justify-between hover:shadow-md transition-shadow relative"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-extrabold text-base flex-shrink-0">
                            {circle.name?.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-gray-900 truncate">
                              {circle.name}
                            </h3>
                            <p className="text-xs text-gray-400">
                              Admin: {circle.admin?.name || "Organizer"}
                            </p>
                          </div>
                        </div>

                        {isAdmin ? (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 flex-shrink-0">
                            Admin
                          </span>
                        ) : (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex-shrink-0">
                            Member
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-gray-600 line-clamp-2 mb-4 leading-relaxed">
                        {circle.description}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs text-gray-400 pb-3 border-b border-gray-100">
                        <span>👥 {circle.members?.length || 0} members</span>
                        <span>
                          {new Date(circle.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <button
                          onClick={() => router.push(`/circle/${circle._id}`)}
                          className="flex-1 py-2 px-3 text-xs font-semibold rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition text-center"
                        >
                          View Board & Meetings →
                        </button>
                        {!isAdmin && (
                          <button
                            onClick={() => setLeaveTarget({ id: circle._id, name: circle.name })}
                            className="py-2 px-3 text-xs font-semibold rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition"
                          >
                            Leave
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* SECTION 2: CIRCLES MANAGED AS ADMIN */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <span>Circles You Manage (Admin)</span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {myCircles.length} Circles
                </span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                You are the admin. You have permissions to schedule online & offline meetings.
              </p>
            </div>
            <a
              href="/add-circle"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              + Create another circle
            </a>
          </div>

          {myCircles.length === 0 ? (
            <div className="bg-white border border-dashed border-gray-300 rounded-3xl p-10 text-center">
              <div className="text-4xl mb-3">👑</div>
              <h3 className="text-base font-bold text-gray-800">
                You haven&apos;t created any circles yet
              </h3>
              <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
                Create your own circle to bring people together and start scheduling virtual and
                in-person meetings.
              </p>
              <a
                href="/add-circle"
                className="mt-4 inline-block px-5 py-2.5 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm"
              >
                Create a Circle
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {myCircles.map((circle) => (
                <div
                  key={circle._id}
                  className="bg-white border border-gray-200 rounded-3xl p-6 flex flex-col justify-between hover:shadow-md transition-shadow relative border-t-4 border-t-indigo-600"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-indigo-100 flex items-center justify-center text-indigo-700 font-extrabold text-base flex-shrink-0">
                          {circle.name?.charAt(0).toUpperCase()}
                        </div>
                        <h3 className="text-sm font-bold text-gray-900 truncate">{circle.name}</h3>
                      </div>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 flex-shrink-0">
                        Admin
                      </span>
                    </div>

                    <p className="text-xs text-gray-600 line-clamp-2 mb-4 leading-relaxed">
                      {circle.description}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-gray-400 pb-3 border-b border-gray-100">
                      <span>👥 {circle.members?.length || 0} members</span>
                      <button
                        onClick={() => handleDeleteCircle(circle._id, circle.name)}
                        className="text-red-500 hover:text-red-700 font-medium transition"
                      >
                        Delete Circle
                      </button>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        onClick={() => router.push(`/circle/${circle._id}`)}
                        className="flex-1 py-2 px-3 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition text-center shadow-sm"
                      >
                        + Schedule Meeting
                      </button>
                      <button
                        onClick={() => router.push(`/circle/${circle._id}`)}
                        className="py-2 px-3 text-xs font-semibold rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SECTION 3: EXPLORE ALL CIRCLES */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Explore Other Circles</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Browse through other communities available on the platform
              </p>
            </div>
            <a
              href="/browse-circle"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              View all ({allCircles.length}) →
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {allCircles.slice(0, 6).map((circle) => (
              <div
                key={circle._id}
                onClick={() => router.push(`/circle/${circle._id}`)}
                className="bg-white border border-gray-200 rounded-2xl p-5 flex items-center gap-4 hover:shadow-md transition cursor-pointer"
              >
                <div className="w-10 h-10 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-700 font-bold text-base flex-shrink-0">
                  {circle.name?.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-gray-900 truncate">{circle.name}</p>
                  <p className="text-xs text-gray-400 truncate">{circle.description}</p>
                </div>
                <span className="text-gray-300 text-lg">›</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Leave Circle Confirmation Modal */}
      {leaveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-xl border border-gray-200 max-w-md w-full p-6 sm:p-7 relative text-center">
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-2xl mx-auto mb-4 border border-red-100">
              ⚠️
            </div>

            <h3 className="text-xl font-bold text-gray-900 mb-2">
              Leave Circle Confirmation
            </h3>

            <p className="text-sm text-gray-600 mb-6 leading-relaxed">
              Are you sure you want to leave <strong className="text-gray-900">&quot;{leaveTarget.name}&quot;</strong>? You will lose access to member meetings, discussions, and upcoming events in this circle.
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setLeaveTarget(null)}
                disabled={leaveLoading}
                className="flex-1 py-2.5 px-4 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLeaveCircle}
                disabled={leaveLoading}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {leaveLoading ? (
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
                    Leaving...
                  </>
                ) : (
                  "Yes, Leave Circle"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
