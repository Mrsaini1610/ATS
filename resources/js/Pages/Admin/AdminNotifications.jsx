import React, { useState, useEffect, useMemo } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import axios from "axios";
import { Head, usePage, router, Link } from "@inertiajs/react";
import {
  Bell,
  CheckCircle2,
  Briefcase,
  ClipboardList,
  Users,
  Calendar,
  AlertCircle,
  Check,
  Trash2,
  ExternalLink,
  FileCheck2,
  Mail,
  Send,
  Clock,
  XCircle,
  RefreshCw,
  Pause,
  Megaphone,
  Search,
  Smartphone,
} from "lucide-react";

function getCategory(type) {
  const t = String(type || "").toLowerCase();
  if (t.includes("interview")) return "interview";
  if (t.includes("document") || t.includes("offer") || t.includes("application") || t.includes("applied") || t.includes("salary") || t.includes("experience")) return "application";
  if (t.includes("job")) return "job";
  if (t.includes("task")) return "task";
  if (t.includes("user") || t.includes("staff")) return "user";
  return "alert";
}

const TYPE_ICON = {
  job: Briefcase,
  application: ClipboardList,
  task: CheckCircle2,
  interview: Calendar,
  user: Users,
  offer: FileCheck2,
  alert: AlertCircle,
};

const TYPE_COLOR = {
  job: "bg-blue-100 text-blue-600",
  application: "bg-purple-100 text-purple-600",
  task: "bg-green-100 text-green-600",
  interview: "bg-amber-100 text-amber-600",
  user: "bg-teal-100 text-teal-600",
  alert: "bg-red-100 text-red-600",
};

const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "application", label: "Applications & Offers" },
  { key: "interview", label: "Interviews" },
  { key: "job", label: "Jobs" },
  { key: "task", label: "Tasks" },
  { key: "user", label: "Users" },
  { key: "alert", label: "System Alerts" },
];

export default function AdminNotifications({
  notifications = [],
  deliveryLogs = [],
  bulkCampaigns = [],
  summary = {},
}) {
  const { auth } = usePage().props;
  const admin = auth?.admin;

  const [notifs, setNotifs] = useState(notifications);
  const [section, setSection] = useState("admin"); // admin | delivery | bulk
  const [filter, setFilter] = useState("all");

  // Delivery log filters
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState("all"); // all | sent | in_process | failed
  const [deliveryChannelFilter, setDeliveryChannelFilter] = useState("all"); // all | fcm | in_app | email | whatsapp | sms
  const [deliverySearch, setDeliverySearch] = useState("");

  // Live real-time controls
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date());

  useEffect(() => {
    setNotifs(notifications);
  }, [notifications]);

  const refreshAllLive = () => {
    setIsRefreshing(true);
    router.reload({
      only: ["notifications", "deliveryLogs", "bulkCampaigns", "summary"],
      preserveScroll: true,
      preserveState: true,
      onFinish: () => {
        setIsRefreshing(false);
        setLastSyncedAt(new Date());
      },
    });
  };

  // Real-time 5s polling + instant ats:live-sync event listener
  useEffect(() => {
    if (!liveEnabled) return undefined;

    const triggerSync = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      if (document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
      refreshAllLive();
    };

    const timer = setInterval(triggerSync, 5000);
    const onLiveSync = (e) => {
      const detail = e?.detail;
      if (!detail || detail.scope !== "admin") return;
      triggerSync();
    };
    window.addEventListener("ats:live-sync", onLiveSync);

    return () => {
      clearInterval(timer);
      window.removeEventListener("ats:live-sync", onLiveSync);
    };
  }, [liveEnabled]);

  const markRead = (id) => {
    setNotifs((prev) => prev.map((x) => (x.id === id ? { ...x, read: true } : x)));
    axios.post(route("admin.notifications.read", id)).catch(() => {});
  };

  const openNotification = (n) => {
    if (!n.read) {
      markRead(n.id);
    }
    const target = n.action_url;
    if (target) {
      try {
        const parsed = new URL(target, window.location.origin);
        if (parsed.origin === window.location.origin) {
          router.visit(parsed.pathname + parsed.search + parsed.hash);
        } else {
          window.open(target, "_blank", "noopener,noreferrer");
        }
      } catch {
        router.visit(target);
      }
    }
  };

  const markAllRead = () => {
    router.post(route("admin.notifications.read-all"), {}, {
      preserveScroll: true,
      onSuccess: () => setNotifs((prev) => prev.map((x) => ({ ...x, read: true }))),
    });
  };

  const deleteNotif = (id) => {
    router.delete(route("admin.notifications.destroy", id), {
      preserveScroll: true,
      onSuccess: () => setNotifs((prev) => prev.filter((x) => x.id !== id)),
    });
  };

  const filtered = notifs.filter((n) => {
    if (filter === "unread") return !n.read;
    if (filter === "all") return true;
    return getCategory(n.type) === filter;
  });

  const unreadCount = notifs.filter((n) => !n.read).length;

  const filteredDeliveryLogs = useMemo(() => {
    const q = deliverySearch.trim().toLowerCase();
    return deliveryLogs.filter((d) => {
      if (deliveryStatusFilter !== "all" && d.delivery_status !== deliveryStatusFilter) return false;
      if (deliveryChannelFilter !== "all" && d.channel !== deliveryChannelFilter) return false;
      if (q) {
        return (
          (d.receiver_name || "").toLowerCase().includes(q) ||
          (d.receiver_email || "").toLowerCase().includes(q) ||
          (d.title || "").toLowerCase().includes(q) ||
          (d.message || "").toLowerCase().includes(q) ||
          (d.error || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [deliveryLogs, deliveryStatusFilter, deliveryChannelFilter, deliverySearch]);

  const statusPill = (status) => {
    if (status === "sent") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" /> Sent
        </span>
      );
    }
    if (status === "in_process") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3" /> In-Process
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3 h-3" /> Failed
      </span>
    );
  };

  return (
    <>
      <Head title="Notifications & Delivery Tracker - ATS TECHNOLOGY PVT LTD Admin" />

      <div className="p-3.5 sm:p-5 lg:p-6 max-w-6xl mx-auto pb-25 space-y-5">
        {/* Top Live Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-200">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 flex items-center gap-2 tracking-tight">
                <Bell className="w-5 h-5 text-blue-600 shrink-0" /> Notification &amp; Delivery Center
              </h1>
              <button
                type="button"
                onClick={() => setLiveEnabled((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold cursor-pointer ${
                  liveEnabled ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-gray-100 text-gray-600 border-gray-200"
                }`}
              >
                {liveEnabled ? (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                  </span>
                ) : (
                  <Pause className="w-3 h-3" />
                )}
                <span>{liveEnabled ? "LIVE • 5s" : "Live Paused"}</span>
              </button>
              <button
                type="button"
                onClick={refreshAllLive}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-gray-200 hover:bg-gray-50 text-[11px] font-semibold text-gray-600 cursor-pointer"
                title="Refresh now"
              >
                <RefreshCw className={`w-3 h-3 ${isRefreshing ? "animate-spin text-blue-600" : ""}`} />
                <span>{lastSyncedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Clean separation: Admin alerts, Candidate Push/In-App delivery status (Sent / In-Process / Failed), and Bulk Broadcasts.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {unreadCount > 0 && section === "admin" && (
              <button
                onClick={markAllRead}
                className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
            <Link
              href="/admin/logs?tab=email_logs"
              className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" /> Email Delivery ({summary.email_sent || 0} Sent / {summary.email_failed || 0} Fail)
            </Link>
            <Link
              href="/admin/bulk"
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Megaphone className="w-3.5 h-3.5" /> Send Bulk
            </Link>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div
            onClick={() => setSection("admin")}
            className={`p-4 rounded-2xl border cursor-pointer transition ${
              section === "admin" ? "bg-blue-50/70 border-blue-300 shadow-xs" : "bg-white border-gray-200 hover:border-blue-200"
            }`}
          >
            <p className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">My Admin Alerts</p>
            <h3 className="text-2xl font-black text-gray-900 mt-1">{notifs.length}</h3>
            <p className="text-[11px] text-blue-700 font-semibold">{unreadCount} unread</p>
          </div>

          <div
            onClick={() => setSection("delivery")}
            className={`p-4 rounded-2xl border cursor-pointer transition ${
              section === "delivery" ? "bg-emerald-50/70 border-emerald-300 shadow-xs" : "bg-white border-gray-200 hover:border-emerald-200"
            }`}
          >
            <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Candidate Delivery</p>
            <div className="flex items-center gap-2 mt-1.5 text-xs font-black flex-wrap">
              <span className="text-emerald-700">{summary.delivery_sent || 0} Sent</span>
              <span className="text-amber-600">· {summary.delivery_in_process || 0} In-Process</span>
              <span className="text-rose-600">· {summary.delivery_failed || 0} Failed</span>
            </div>
            <p className="text-[10px] text-gray-500 mt-1">{summary.delivery_total || deliveryLogs.length} notifications tracked</p>
          </div>

          <div
            onClick={() => setSection("bulk")}
            className={`p-4 rounded-2xl border cursor-pointer transition ${
              section === "bulk" ? "bg-indigo-50/70 border-indigo-300 shadow-xs" : "bg-white border-gray-200 hover:border-indigo-200"
            }`}
          >
            <p className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">Bulk Broadcasts</p>
            <div className="flex items-center gap-2 mt-1.5 text-xs font-black flex-wrap">
              <span className="text-emerald-700">{summary.bulk_sent || 0} Sent</span>
              <span className="text-amber-600">· {summary.bulk_in_process || 0} Queue</span>
              <span className="text-rose-600">· {summary.bulk_failed || 0} Fail</span>
            </div>
            <p className="text-[10px] text-gray-500 mt-1">{bulkCampaigns.length} campaigns</p>
          </div>

          <Link
            href="/admin/logs?tab=email_logs"
            className="p-4 rounded-2xl border border-gray-200 bg-white hover:border-emerald-300 transition block"
          >
            <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">SMTP Email Queue</p>
            <div className="flex items-center gap-2 mt-1.5 text-xs font-black flex-wrap">
              <span className="text-emerald-700">{summary.email_sent || 0} Sent</span>
              <span className="text-amber-600">· {summary.email_in_process || 0} Queue</span>
              <span className="text-rose-600">· {summary.email_failed || 0} Fail</span>
            </div>
            <p className="text-[10px] text-blue-600 font-semibold mt-1">Open Email Delivery Log →</p>
          </Link>
        </div>

        {/* Main Section Switch Tabs */}
        <div className="flex border-b border-gray-200 gap-1 overflow-x-auto pb-px">
          <button
            type="button"
            onClick={() => setSection("admin")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              section === "admin" ? "border-blue-600 text-blue-700 bg-blue-50/40 rounded-t-xl" : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>My Admin Alerts ({notifs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSection("delivery")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              section === "delivery" ? "border-emerald-600 text-emerald-700 bg-emerald-50/40 rounded-t-xl" : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Candidate Notification Delivery ({deliveryLogs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSection("bulk")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              section === "bulk" ? "border-indigo-600 text-indigo-700 bg-indigo-50/40 rounded-t-xl" : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            <Megaphone className="w-4 h-4" />
            <span>Bulk Campaigns ({bulkCampaigns.length})</span>
          </button>
        </div>

        {/* ===================================================================== */}
        {/* SECTION 1: MY ADMIN IN-APP ALERTS */}
        {/* ===================================================================== */}
        {section === "admin" && (
          <div className="space-y-4">
            <div className="flex gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 scrollbar-none">
              {FILTER_TABS.map(({ key, label }) => {
                const count =
                  key === "all"
                    ? notifs.length
                    : key === "unread"
                    ? unreadCount
                    : notifs.filter((n) => getCategory(n.type) === key).length;

                return (
                  <button
                    key={key}
                    onClick={() => setFilter(key)}
                    className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      filter === key
                        ? "bg-gray-900 text-white border-gray-900 shadow-xs"
                        : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              {filtered.map((n) => {
                const category = getCategory(n.type);
                const Icon = TYPE_ICON[category] || AlertCircle;
                return (
                  <div
                    key={n.id}
                    onClick={() => openNotification(n)}
                    className={`group flex items-start gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-2xl border transition-all hover:shadow-xs cursor-pointer ${
                      n.read
                        ? "bg-white border-gray-100 hover:border-blue-200"
                        : "bg-blue-50/50 border-blue-100 hover:border-blue-300"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        TYPE_COLOR[category] || "bg-gray-100 text-gray-600"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm font-semibold ${n.read ? "text-gray-700" : "text-gray-900"}`}>
                          {n.title}
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                            {category}
                          </span>
                          {!n.read && <span className="w-2 h-2 bg-blue-500 rounded-full" />}
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{n.body}</p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <p className="text-[11px] text-gray-400">{n.time}</p>
                        {n.action_url && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600">
                            Open <ExternalLink className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex flex-col gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!n.read && (
                        <button
                          onClick={() => markRead(n.id)}
                          title="Mark read"
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer transition"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => deleteNotif(n.id)}
                        title="Delete"
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg cursor-pointer transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {filtered.length === 0 && (
                <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                  <Bell className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                  <p className="text-gray-400 font-medium">No notifications in this category</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* SECTION 2: CANDIDATE NOTIFICATION DELIVERY LOGS (Sent/In-Process/Failed) */}
        {/* ===================================================================== */}
        {section === "delivery" && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-200 p-3.5 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between shadow-2xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: "all", label: `All (${deliveryLogs.length})` },
                  { key: "sent", label: `Sent (${deliveryLogs.filter((d) => d.delivery_status === "sent").length})` },
                  { key: "in_process", label: `In-Process (${deliveryLogs.filter((d) => d.delivery_status === "in_process").length})` },
                  { key: "failed", label: `Failed (${deliveryLogs.filter((d) => d.delivery_status === "failed").length})` },
                ].map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setDeliveryStatusFilter(s.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                      deliveryStatusFilter === s.key ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={deliveryChannelFilter}
                  onChange={(e) => setDeliveryChannelFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold bg-gray-50"
                >
                  <option value="all">All Channels</option>
                  <option value="in_app">In-App</option>
                  <option value="fcm">FCM Push</option>
                  <option value="email">Email</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="sms">SMS</option>
                </select>
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={deliverySearch}
                    onChange={(e) => setDeliverySearch(e.target.value)}
                    placeholder="Search candidate, title, error..."
                    className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-xs bg-gray-50 focus:bg-white outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Time</th>
                      <th className="px-4 py-3">Candidate (Kis Ko Gayi)</th>
                      <th className="px-4 py-3">Channel &amp; Type</th>
                      <th className="px-4 py-3">Notification Content</th>
                      <th className="px-4 py-3 text-center">Status</th>
                      <th className="px-4 py-3">Failure Reason / Read</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredDeliveryLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                          No candidate notification logs match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredDeliveryLogs.map((d) => (
                        <tr key={d.id} className="hover:bg-blue-50/30">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="font-semibold text-gray-900 block">{d.time_display}</span>
                            <span className="text-[10px] text-gray-400">{d.time}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-bold text-gray-900 block">{d.receiver_name}</span>
                            <span className="text-[11px] text-gray-500 block">{d.receiver_email || d.receiver_phone || ""}</span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                              <Smartphone className="w-3 h-3" /> {d.channel}
                            </span>
                            <span className="block text-[10px] text-gray-400 uppercase mt-0.5">{d.type}</span>
                          </td>
                          <td className="px-4 py-3 max-w-xs">
                            <span className="font-bold text-gray-900 block">{d.title}</span>
                            <span className="text-[11px] text-gray-500 line-clamp-2">{d.message}</span>
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            {statusPill(d.delivery_status)}
                          </td>
                          <td className="px-4 py-3 max-w-xs">
                            {d.error ? (
                              <span className="text-rose-700 bg-rose-50 border border-rose-200 px-2 py-1 rounded-lg text-[11px] font-medium block break-words">
                                {d.error}
                              </span>
                            ) : d.is_read ? (
                              <span className="text-emerald-700 font-semibold text-[11px]">Candidate Read ✓</span>
                            ) : (
                              <span className="text-gray-400 text-[11px]">Delivered (Unread)</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* SECTION 3: BULK BROADCAST CAMPAIGNS */}
        {/* ===================================================================== */}
        {section === "bulk" && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Date &amp; Time</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Recipients</th>
                    <th className="px-4 py-3">Sent By</th>
                    <th className="px-4 py-3">Message</th>
                    <th className="px-4 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {bulkCampaigns.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                        No bulk campaigns sent yet.
                      </td>
                    </tr>
                  ) : (
                    bulkCampaigns.map((c) => (
                      <tr key={c.id} className="hover:bg-blue-50/30">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-semibold text-gray-900 block">{c.time_display}</span>
                          <span className="text-[10px] text-gray-400">{c.time}</span>
                        </td>
                        <td className="px-4 py-3 uppercase font-bold text-indigo-700">{c.channel}</td>
                        <td className="px-4 py-3 font-black text-gray-900">{c.recipient_count} candidates</td>
                        <td className="px-4 py-3 font-semibold text-gray-700">{c.sent_by}</td>
                        <td className="px-4 py-3 max-w-md text-gray-600 line-clamp-2">{c.message}</td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">{statusPill(c.status)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

AdminNotifications.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
