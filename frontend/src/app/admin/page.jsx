"use client";
import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import toast from "react-hot-toast";
import OverviewTab from "./components/OverviewTab";
import UsersTab from "./components/UsersTab";
import CirclesTab from "./components/CirclesTab";
import MeetingsTab from "./components/MeetingsTab";
import NotificationsTab from "./components/NotificationsTab";

const API_BASE = "http://localhost:5000";

const AdminDashboardPage = () => {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [adminStatus, setAdminStatus] = useState(null); // { isAdmin, hasAnyAdmin, user }
  const [bootstrapping, setBootstrapping] = useState(false);

  const [activeTab, setActiveTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [circles, setCircles] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Quick-open modals from OverviewTab
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);

  const fetchAdminData = useCallback(async (token) => {
    const headers = { Authorization: `Bearer ${token}` };
    const [ovRes, usersRes, circlesRes, meetingsRes, notifsRes] = await Promise.all([
      axios.get(`${API_BASE}/admin/overview`, { headers }),
      axios.get(`${API_BASE}/admin/users`, { headers }),
      axios.get(`${API_BASE}/admin/circles`, { headers }),
      axios.get(`${API_BASE}/admin/meetings`, { headers }),
      axios.get(`${API_BASE}/admin/notifications`, { headers }),
    ]);

    setOverview(ovRes.data);
    setUsers(usersRes.data);
    setCircles(circlesRes.data);
    setMeetings(meetingsRes.data);
    setNotifications(notifsRes.data);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please log in to access the Admin Dashboard.");
      router.push("/login");
      return;
    }

    const loadInitial = async () => {
      try {
        const statusRes = await axios.get(`${API_BASE}/admin/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAdminStatus(statusRes.data);

        if (statusRes.data.isAdmin) {
          await fetchAdminData(token);
        }
        setLoading(false);
      } catch (err) {
        console.error(err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          toast.error("Session expired. Please log in again.");
          router.push("/login");
        } else {
          toast.error("Failed to load Admin Dashboard.");
          setLoading(false);
        }
      }
    };

    loadInitial();
  }, [router, fetchAdminData]);

  const handleRefresh = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setRefreshing(true);
    try {
      await fetchAdminData(token);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to refresh admin data.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleBootstrapAdmin = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setBootstrapping(true);
    try {
      const res = await axios.post(
        `${API_BASE}/admin/bootstrap`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.token) {
        localStorage.setItem("token", res.data.token);
      }
      const nextToken = res.data.token || token;
      setAdminStatus({
        isAdmin: true,
        hasAnyAdmin: true,
        user: res.data.user,
      });
      await fetchAdminData(nextToken);
      toast.success("Platform admin access activated!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to initialize admin.");
    } finally {
      setBootstrapping(false);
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
          <p className="text-sm text-gray-500 font-medium">Loading Admin Console...</p>
        </div>
      </div>
    );
  }

  // First-time platform admin setup (only shown when zero admins exist in database)
  if (adminStatus && !adminStatus.isAdmin && !adminStatus.hasAnyAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white border border-gray-200 rounded-3xl shadow-md max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center text-3xl mx-auto mb-5">
            🛡️
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            Initialize Platform Admin
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            No platform administrator has been assigned yet for{" "}
            <strong className="text-gray-900">Global Business Network</strong>. Activate admin
            privileges on your account (<strong className="text-gray-800">{adminStatus.user?.email}</strong>) to unlock the full Admin Dashboard.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleBootstrapAdmin}
              disabled={bootstrapping}
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition disabled:opacity-50"
            >
              {bootstrapping ? "Activating..." : "Claim Initial Admin Access"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="w-full py-2.5 px-4 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
            >
              Back to Member Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Restricted screen for non-admin users when an admin already exists
  if (adminStatus && !adminStatus.isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white border border-gray-200 rounded-3xl shadow-md max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 border border-red-100 flex items-center justify-center text-3xl mx-auto mb-5">
            🔒
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900">Access Restricted</h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            This Admin Dashboard is restricted to <strong className="text-gray-900">Platform Administrators</strong>. If you manage a specific business circle, you can schedule meetings and manage boards from your member dashboard.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition"
            >
              Go to Member Dashboard
            </button>
            <button
              type="button"
              onClick={() => router.push("/browse-circle")}
              className="w-full py-2.5 px-4 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
            >
              Browse Business Circles
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "users", label: "Members", icon: "👥", count: users.length },
    { id: "circles", label: "Circles", icon: "◎", count: circles.length },
    { id: "meetings", label: "Meetings", icon: "📅", count: meetings.length },
    { id: "notifications", label: "Notifications", icon: "📢", count: notifications.length },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              onClick={() => router.push("/")}
              className="text-xl font-extrabold text-gray-900 tracking-tight cursor-pointer flex items-center gap-2"
            >
              <span>◎ GBN</span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Admin
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
            >
              {refreshing ? "Refreshing..." : "↻ Refresh"}
            </button>
            <a
              href="/dashboard"
              className="hidden sm:inline-block px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl text-gray-700 hover:bg-gray-100 transition"
            >
              Member View
            </a>
            <a
              href="/browse-circle"
              className="hidden md:inline-block px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl text-gray-700 hover:bg-gray-100 transition"
            >
              Browse Circles
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-50 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Shell */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 flex flex-col lg:flex-row gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:w-64 shrink-0">
          <div className="bg-white border border-gray-200 rounded-3xl p-4 shadow-xs lg:sticky lg:top-24 space-y-4">
            {/* Admin Profile */}
            <div className="flex items-center gap-3 px-2 py-2 border-b border-gray-100 pb-4">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold flex items-center justify-center shrink-0">
                {adminStatus?.user?.name?.charAt(0).toUpperCase() || "A"}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-gray-900 truncate">
                  {adminStatus?.user?.name || "Admin"}
                </p>
                <p className="text-[11px] text-gray-400 truncate">
                  {adminStatus?.user?.email}
                </p>
              </div>
            </div>

            {/* Nav Buttons */}
            <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition shrink-0 ${
                      isActive
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span>{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Active Panel */}
        <main className="flex-1 min-w-0">
          {activeTab === "overview" && (
            <OverviewTab
              overview={overview}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onOpenScheduleModal={() => {
                setActiveTab("meetings");
                setIsScheduleModalOpen(true);
              }}
              onOpenNotifModal={() => {
                setActiveTab("notifications");
                setIsNotifModalOpen(true);
              }}
            />
          )}

          {activeTab === "users" && (
            <UsersTab
              users={users}
              currentAdminId={adminStatus?.user?._id}
              onRefresh={handleRefresh}
            />
          )}

          {activeTab === "circles" && (
            <CirclesTab
              circles={circles}
              users={users}
              onRefresh={handleRefresh}
            />
          )}

          {activeTab === "meetings" && (
            <MeetingsTab
              meetings={meetings}
              circles={circles}
              isModalOpen={isScheduleModalOpen}
              setIsModalOpen={setIsScheduleModalOpen}
              onRefresh={handleRefresh}
            />
          )}

          {activeTab === "notifications" && (
            <NotificationsTab
              notifications={notifications}
              circles={circles}
              isModalOpen={isNotifModalOpen}
              setIsModalOpen={setIsNotifModalOpen}
              onRefresh={handleRefresh}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboardPage;

