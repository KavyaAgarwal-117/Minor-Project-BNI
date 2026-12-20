"use client";
import axios from "axios";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";

const BrowseCircle = () => {
  const router = useRouter();
  const [circles, setCircles] = useState([]);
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
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all"); // "all", "joined", "my"
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [showAdminLink, setShowAdminLink] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please log in to browse circles.");
      router.push("/login");
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    Promise.all([
      axios.get("http://localhost:5000/circle/getall", { headers }),
      axios.get("http://localhost:5000/admin/status", { headers }).catch(() => ({ data: null })),
    ])
      .then(([res, adminRes]) => {
        setCircles(res.data);
        if (adminRes?.data && (adminRes.data.isAdmin || !adminRes.data.hasAnyAdmin)) {
          setShowAdminLink(true);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          toast.error("Session expired. Please log in again.");
          router.push("/login");
        } else {
          toast.error("Failed to load circles.");
          setLoading(false);
        }
      });
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    toast.success("Logged out successfully.");
    router.push("/login");
  };

  const handleJoinCircle = async (circleId, circleName) => {
    const token = localStorage.getItem("token");
    setActionLoadingId(circleId);
    try {
      const res = await axios.post(
        `http://localhost:5000/circle/join/${circleId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCircles((prev) =>
        prev.map((c) => (c._id === circleId ? res.data.circle : c))
      );
      toast.success(`Joined "${circleName}"!`);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to join circle.");
    } finally {
      setActionLoadingId(null);
    }
  };

  // Check user relations
  const isCircleAdmin = (circle) => {
    if (!currentUser || !circle.admin) return false;
    return String(circle.admin?._id || circle.admin) === String(currentUser._id);
  };

  const isCircleMember = (circle) => {
    if (!currentUser || !circle.members) return false;
    return circle.members.some(
      (m) => String(m?._id || m) === String(currentUser._id)
    );
  };

  // Filter circles based on active tab and search query
  const tabFilteredCircles = circles.filter((c) => {
    if (activeTab === "joined") {
      return isCircleMember(c);
    }
    if (activeTab === "my") {
      return isCircleAdmin(c);
    }
    return true; // "all"
  });

  const filtered = tabFilteredCircles.filter(
    (c) =>
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase())
  );

  const joinedCount = circles.filter(isCircleMember).length;
  const myCount = circles.filter(isCircleAdmin).length;

  // Skeleton loader
  const Skeleton = () => (
    <div className="bg-white border border-gray-200 rounded-3xl p-6 animate-pulse">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-2xl bg-gray-200" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-gray-200 rounded w-3/4" />
          <div className="h-3 bg-gray-100 rounded w-1/2" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-gray-100 rounded w-full" />
        <div className="h-3 bg-gray-100 rounded w-5/6" />
      </div>
      <div className="mt-5 h-10 bg-gray-200 rounded-xl" />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span
              onClick={() => router.push("/dashboard")}
              className="text-xl font-bold text-gray-900 tracking-tight cursor-pointer"
            >
              ◎ GBN
            </span>
          </div>
          <div className="flex items-center gap-3">
            {showAdminLink && (
              <a
                href="/admin"
                className="px-4 py-2 text-sm font-semibold rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
              >
                🛡️ Admin
              </a>
            )}
            <a
              href="/dashboard"
              className="px-4 py-2 text-sm font-medium rounded-xl text-gray-700 hover:bg-gray-100 transition-colors"
            >
              Dashboard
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
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              Community Circles
            </h1>
            <p className="mt-1.5 text-gray-500 text-sm">
              Discover, join communities, and participate in scheduled online & offline meetings.
            </p>
          </div>

          <a
            href="/add-circle"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition self-start md:self-auto"
          >
            + Create New Circle
          </a>
        </div>

        {/* Filter Tabs and Search Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          {/* Tabs */}
          <div className="flex items-center bg-gray-200/80 p-1 rounded-2xl text-xs sm:text-sm font-semibold w-fit">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-4 py-2 rounded-xl transition ${
                activeTab === "all"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              All Circles ({circles.length})
            </button>
            <button
              onClick={() => setActiveTab("joined")}
              className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 ${
                activeTab === "joined"
                  ? "bg-white text-green-700 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span>✓ Joined Circles</span>
              <span className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded-full font-bold">
                {joinedCount}
              </span>
            </button>
            <button
              onClick={() => setActiveTab("my")}
              className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 ${
                activeTab === "my"
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <span>👑 Created by Me</span>
              <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-0.5 rounded-full font-bold">
                {myCount}
              </span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative max-w-xs sm:max-w-sm w-full">
            <svg
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
              />
            </svg>
            <input
              id="search-circles"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search circles by name or topic..."
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-300 rounded-xl bg-white text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
            />
          </div>
        </div>

        {/* Grid of Circles */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-dashed border-gray-300 rounded-3xl p-16 text-center">
            <div className="text-5xl mb-4">◎</div>
            <h2 className="text-xl font-bold text-gray-800">
              {activeTab === "joined"
                ? "You haven&apos;t joined any circles yet"
                : activeTab === "my"
                ? "You haven&apos;t created any circles yet"
                : "No circles found"}
            </h2>
            <p className="text-gray-400 mt-1.5 text-sm max-w-sm mx-auto">
              {search
                ? "Try adjusting your search criteria."
                : activeTab === "joined"
                ? "Browse all circles above and click Join to participate in circle meetings."
                : "Create a circle and start scheduling online & offline meetings!"}
            </p>
            {activeTab === "joined" && !search && (
              <button
                onClick={() => setActiveTab("all")}
                className="mt-5 inline-block px-5 py-2.5 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition"
              >
                Browse All Circles
              </button>
            )}
            {activeTab === "my" && !search && (
              <a
                href="/add-circle"
                className="mt-5 inline-block px-5 py-2.5 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition"
              >
                Create Circle
              </a>
            )}
          </div>
        ) : (
          <>
            <p className="text-xs text-gray-400 mb-4 font-medium">
              Showing {filtered.length} circle{filtered.length !== 1 ? "s" : ""}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((circle) => {
                const admin = isCircleAdmin(circle);
                const member = isCircleMember(circle);
                const isProcessing = actionLoadingId === circle._id;

                return (
                  <div
                    key={circle._id}
                    className="bg-white border border-gray-200 rounded-3xl p-6 flex flex-col justify-between hover:shadow-lg transition-all duration-200 border-t-4 hover:border-t-blue-500"
                  >
                    <div>
                      {/* Top Header */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-700 font-extrabold text-xl flex-shrink-0">
                            {circle.name?.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <h2 className="text-base font-bold text-gray-900 truncate">
                              {circle.name}
                            </h2>
                            <p className="text-xs text-gray-400">
                              By {circle.admin?.name || "Organizer"}
                            </p>
                          </div>
                        </div>

                        {/* Status Badges */}
                        {admin ? (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 flex-shrink-0">
                            👑 Admin
                          </span>
                        ) : member ? (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200 flex-shrink-0">
                            ✓ Joined
                          </span>
                        ) : null}
                      </div>

                      {/* Description */}
                      <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 mb-4">
                        {circle.description}
                      </p>
                    </div>

                    <div>
                      {/* Meta info */}
                      <div className="flex items-center justify-between text-xs text-gray-400 pb-4 border-b border-gray-100">
                        <span className="flex items-center gap-1">
                          👥 {circle.members?.length ?? 0} member
                          {(circle.members?.length ?? 0) !== 1 ? "s" : ""}
                        </span>
                        <span>
                          {new Date(circle.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>

                      {/* Action buttons */}
                      <div className="mt-4 flex items-center gap-2">
                        {/* View Circle / Board button */}
                        <button
                          onClick={() => router.push(`/circle/${circle._id}`)}
                          className="flex-1 py-2 px-3 text-xs font-semibold rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors text-center"
                        >
                          View Circle & Board →
                        </button>

                        {/* Join / Leave / Admin button */}
                        {admin ? (
                          <button
                            onClick={() => router.push(`/circle/${circle._id}`)}
                            className="py-2 px-3 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-sm"
                          >
                            Schedule
                          </button>
                        ) : member ? (
                          <span className="py-2 px-3 text-xs font-semibold rounded-xl bg-green-50 text-green-700 border border-green-200 text-center">
                            ✓ Joined
                          </span>
                        ) : (
                          <button
                            onClick={() => handleJoinCircle(circle._id, circle.name)}
                            disabled={isProcessing}
                            className="py-2 px-3 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50"
                          >
                            {isProcessing ? "..." : "Join"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default BrowseCircle;
