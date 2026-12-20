"use client";
import React from "react";

const CATEGORY_STYLES = {
  announcement: { label: "Announcement", bar: "bg-blue-600", badge: "bg-blue-50 text-blue-700 border-blue-200" },
  reminder: { label: "Reminder", bar: "bg-amber-500", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  general: { label: "General", bar: "bg-gray-500", badge: "bg-gray-100 text-gray-700 border-gray-200" },
  urgent: { label: "Urgent", bar: "bg-red-600", badge: "bg-red-50 text-red-700 border-red-200" },
};

const OverviewTab = ({ overview, onNavigateTab, onOpenScheduleModal, onOpenNotifModal }) => {
  if (!overview) return null;

  const { stats, breakdowns, recentActivity } = overview;

  const kpiCards = [
    {
      label: "Total Members",
      value: stats.totalUsers,
      sub: `${stats.totalAdmins} platform admin${stats.totalAdmins === 1 ? "" : "s"}`,
      icon: "👥",
      accent: "bg-blue-50 text-blue-700 border-blue-100",
      tab: "users",
    },
    {
      label: "Active Circles",
      value: stats.totalCircles,
      sub: `${stats.totalMemberships} total memberships`,
      icon: "◎",
      accent: "bg-indigo-50 text-indigo-700 border-indigo-100",
      tab: "circles",
    },
    {
      label: "Scheduled Meetings",
      value: stats.totalMeetings,
      sub: `${stats.upcomingMeetings} upcoming (${stats.onlineMeetings} online · ${stats.offlineMeetings} offline)`,
      icon: "📅",
      accent: "bg-emerald-50 text-emerald-700 border-emerald-100",
      tab: "meetings",
    },
    {
      label: "Board Notifications",
      value: stats.totalNotifications,
      sub: `${stats.urgentNotifications} urgent notice${stats.urgentNotifications === 1 ? "" : "s"}`,
      icon: "📢",
      accent: "bg-amber-50 text-amber-700 border-amber-100",
      tab: "notifications",
    },
  ];

  const maxCircleMembers = Math.max(
    1,
    ...(breakdowns.topCircles?.map((c) => c.memberCount) || [1])
  );
  const maxCityCount = Math.max(
    1,
    ...(breakdowns.cities?.map((c) => c.count) || [1])
  );
  const totalMeetings = Math.max(1, stats.totalMeetings);
  const onlinePct = Math.round((stats.onlineMeetings / totalMeetings) * 100);
  const offlinePct = stats.totalMeetings > 0 ? 100 - onlinePct : 0;

  return (
    <div className="space-y-8">
      {/* Quick Actions Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 text-blue-200 border border-white/15">
            🛡️ Platform Control Center
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold mt-3 tracking-tight">
            Global Business Network Overview
          </h2>
          <p className="text-sm text-blue-100/80 mt-1 max-w-2xl">
            Monitor member growth, oversee business circles, schedule cross-network meetings, and broadcast announcements.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={onOpenScheduleModal}
            className="px-4 py-2.5 rounded-xl bg-white text-slate-900 text-xs sm:text-sm font-bold hover:bg-blue-50 transition shadow-sm"
          >
            + Schedule Meeting
          </button>
          <button
            onClick={onOpenNotifModal}
            className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-bold hover:bg-blue-500 transition border border-blue-400/40 shadow-sm"
          >
            📢 Broadcast Notice
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpiCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigateTab(card.tab)}
            className="text-left bg-white border border-gray-200 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-blue-200 transition group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center text-xl ${card.accent}`}>
                {card.icon}
              </div>
              <span className="text-xs font-semibold text-gray-400 group-hover:text-blue-600 transition">
                Manage →
              </span>
            </div>
            <p className="text-3xl font-extrabold text-gray-900 mt-4">{card.value}</p>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mt-1">
              {card.label}
            </p>
            <p className="text-xs text-gray-400 mt-1.5 truncate">{card.sub}</p>
          </button>
        ))}
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Circles */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-gray-900">Top Circles by Membership</h3>
              <p className="text-xs text-gray-500">Most active business circles on the platform</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("circles")}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              All circles →
            </button>
          </div>
          {breakdowns.topCircles?.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center">No circles created yet.</p>
          ) : (
            <div className="space-y-4">
              {breakdowns.topCircles.map((c) => {
                const widthPct = Math.max(8, Math.round((c.memberCount / maxCircleMembers) * 100));
                return (
                  <div key={c._id}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-gray-800 truncate pr-2">
                        {c.name} <span className="text-gray-400 font-normal">· {c.adminName}</span>
                      </span>
                      <span className="font-bold text-indigo-700 shrink-0">
                        {c.memberCount} member{c.memberCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Meetings & Notifications Breakdown */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-gray-900">Meetings Format Split</h3>
                <p className="text-xs text-gray-500">
                  {stats.upcomingMeetings} upcoming · {breakdowns.meetingTypes?.past || 0} completed
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("meetings")}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View schedule →
              </button>
            </div>
            <div className="w-full h-3.5 bg-gray-100 rounded-full overflow-hidden flex">
              <div
                className="bg-blue-600 h-full transition-all"
                style={{ width: `${onlinePct}%` }}
                title={`Online: ${stats.onlineMeetings}`}
              />
              <div
                className="bg-emerald-500 h-full transition-all"
                style={{ width: `${offlinePct}%` }}
                title={`Offline: ${stats.offlineMeetings}`}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-gray-600 mt-2.5">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
                Online ({stats.onlineMeetings}) — {onlinePct}%
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                Offline ({stats.offlineMeetings}) — {offlinePct}%
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-gray-900">Notifications by Category</h4>
              <button
                type="button"
                onClick={() => onNavigateTab("notifications")}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Moderate →
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {Object.entries(CATEGORY_STYLES).map(([key, cfg]) => (
                <div
                  key={key}
                  className={`rounded-2xl border px-3 py-2.5 ${cfg.badge}`}
                >
                  <p className="text-lg font-extrabold">
                    {breakdowns.notificationCategories?.[key] || 0}
                  </p>
                  <p className="text-[11px] font-semibold">{cfg.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Cities + Recent Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Member Cities */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs">
          <h3 className="text-base font-bold text-gray-900 mb-1">Members by City</h3>
          <p className="text-xs text-gray-500 mb-4">Geographic distribution across chapters</p>
          {breakdowns.cities?.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center">No member data yet.</p>
          ) : (
            <div className="space-y-3">
              {breakdowns.cities.map((item) => {
                const widthPct = Math.max(10, Math.round((item.count / maxCityCount) * 100));
                return (
                  <div key={item.city} className="flex items-center gap-3 text-xs">
                    <span className="w-24 truncate font-medium text-gray-700">{item.city}</span>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-bold text-gray-900">{item.count}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Users */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-900">Newest Members</h3>
            <button
              type="button"
              onClick={() => onNavigateTab("users")}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View all →
            </button>
          </div>
          {recentActivity.users?.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center">No members found.</p>
          ) : (
            <div className="space-y-3">
              {recentActivity.users.map((u) => (
                <div key={u._id} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
                      {u.name?.charAt(0).toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">{u.name}</p>
                      <p className="text-[11px] text-gray-400 truncate">{u.city || "Unknown"}</p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                      u.role === "admin"
                        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                        : "bg-gray-50 text-gray-600 border-gray-200"
                    }`}
                  >
                    {u.role === "admin" ? "Admin" : "User"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Meetings */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-900">Next Scheduled Meetings</h3>
            <button
              type="button"
              onClick={() => onNavigateTab("meetings")}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View all →
            </button>
          </div>
          {recentActivity.upcomingMeetings?.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center">No upcoming meetings.</p>
          ) : (
            <div className="space-y-3">
              {recentActivity.upcomingMeetings.map((m) => (
                <div
                  key={m._id}
                  className="p-3 rounded-2xl bg-gray-50 border border-gray-100 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-900 truncate">{m.title}</p>
                    <p className="text-[11px] text-gray-500 truncate">
                      {m.circle?.name || "Circle"} · {m.date} at {m.time}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      m.meetingType === "online"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {m.meetingType}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;

