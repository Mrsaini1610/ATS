import React, { useState, useEffect } from "react";
import { Head, Link, router } from "@inertiajs/react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import {
  ScrollText,
  Search,
  Filter,
  Download,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileText,
  Clock,
  User,
  Shield,
  Smartphone,
  Laptop,
  Globe,
  MapPin,
  Trash2,
  ExternalLink,
  ChevronDown,
  Terminal,
  Activity,
  Copy,
  Check,
  Calendar,
  X,
  FileSpreadsheet,
  RotateCcw,
  SlidersHorizontal,
  Network,
  Layers,
  Mail,
  RefreshCw,
  Pause,
  Play,
  Send,
  AlertCircle,
  Wrench,
} from "lucide-react";

export default function Logs({
  activities,
  incompleteProcesses = [],
  errorLogs,
  serverLog,
  emailDelivery = { stats: { total: 0, sent: 0, in_process: 0, failed: 0 }, emails: [] },
  metrics = {},
  actionCounts = { all: 0, actions: 0, navigation: 0 },
  ipGroups = { data: [], links: [] },
  filters = {},
}) {
  const [activeTab, setActiveTab] = useState(filters.tab || "audit"); // audit, incomplete, errors, email_logs, server_log
  const [viewMode, setViewMode] = useState(filters.view_mode || "list"); // list, ip_groups
  const [search, setSearch] = useState(filters.search || "");
  const [moduleFilter, setModuleFilter] = useState(filters.module || "all");
  const [statusFilter, setStatusFilter] = useState(filters.status || "all");
  const [actorTypeFilter, setActorTypeFilter] = useState(filters.actor_type || "all"); // all, candidate, admin, system
  const [platformFilter, setPlatformFilter] = useState(filters.platform || "all"); // all, web, app, api
  const [activityTypeFilter, setActivityTypeFilter] = useState(filters.activity_type || "all"); // all, actions, navigation
  const [ipFilter, setIpFilter] = useState(filters.ip || "");

  // Email delivery filters
  const [emailStatusFilter, setEmailStatusFilter] = useState("all"); // all, sent, in_process, failed
  const [emailSearch, setEmailSearch] = useState("");

  // Live Real-Time Sync controls
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date());
  
  // Date & Month filter state
  const [filterMode, setFilterMode] = useState(filters.filter_mode || "all"); // all, month, date_range, preset
  const [selectedMonth, setSelectedMonth] = useState(filters.month || new Date().toISOString().slice(0, 7));
  const [fromDate, setFromDate] = useState(filters.from_date || "");
  const [toDate, setToDate] = useState(filters.to_date || "");
  const [preset, setPreset] = useState(filters.preset || "all");

  // Export Modal state
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportType, setExportType] = useState("audit"); // audit, incomplete, errors
  const [exportFormat, setExportFormat] = useState("xlsx"); // xlsx, csv
  const [exportFilterMode, setExportFilterMode] = useState("month"); // month, date_range, preset, all
  const [exportMonth, setExportMonth] = useState(new Date().toISOString().slice(0, 7));
  const [exportFromDate, setExportFromDate] = useState("");
  const [exportToDate, setExportToDate] = useState("");
  const [exportPreset, setExportPreset] = useState("this_month");

  const [expandedRow, setExpandedRow] = useState(null);
  const [expandedError, setExpandedError] = useState(null);
  const [expandedIpGroup, setExpandedIpGroup] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [logSearch, setLogSearch] = useState("");
  const [logLevelFilter, setLogLevelFilter] = useState("all");

  const formatDateTime = (dateStr) => {
    if (!dateStr) return "N/A";
    const d = new Date(dateStr);
    const date = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
    return `${date} ${time}`;
  };

  const applyFilters = (customParams = {}) => {
    router.get(
      route("admin.logs.index"),
      {
        tab: activeTab,
        view_mode: customParams.view_mode !== undefined ? customParams.view_mode : viewMode,
        search: customParams.search !== undefined ? customParams.search : search,
        module: customParams.module !== undefined ? customParams.module : moduleFilter,
        status: customParams.status !== undefined ? customParams.status : statusFilter,
        actor_type: customParams.actor_type !== undefined ? customParams.actor_type : actorTypeFilter,
        platform: customParams.platform !== undefined ? customParams.platform : platformFilter,
        activity_type: customParams.activity_type !== undefined ? customParams.activity_type : activityTypeFilter,
        ip: customParams.ip !== undefined ? customParams.ip : ipFilter,
        filter_mode: customParams.filter_mode !== undefined ? customParams.filter_mode : filterMode,
        month: customParams.month !== undefined ? customParams.month : selectedMonth,
        from_date: customParams.from_date !== undefined ? customParams.from_date : fromDate,
        to_date: customParams.to_date !== undefined ? customParams.to_date : toDate,
        preset: customParams.preset !== undefined ? customParams.preset : preset,
        ...customParams,
      },
      { preserveState: true, preserveScroll: true }
    );
  };

  const handleFilterSubmit = (e) => {
    if (e) e.preventDefault();
    applyFilters();
  };

  const resetDateFilters = () => {
    setFilterMode("all");
    setFromDate("");
    setToDate("");
    setPreset("all");
    applyFilters({ filter_mode: "all", from_date: "", to_date: "", preset: "all" });
  };

  const hasActiveFilters = Boolean(
    search ||
    actorTypeFilter !== "all" ||
    moduleFilter !== "all" ||
    statusFilter !== "all" ||
    platformFilter !== "all" ||
    activityTypeFilter !== "all" ||
    ipFilter ||
    filterMode !== "all" ||
    preset !== "all"
  );

  const resetAllFilters = () => {
    setSearch("");
    setActorTypeFilter("all");
    setModuleFilter("all");
    setStatusFilter("all");
    setPlatformFilter("all");
    setActivityTypeFilter("all");
    setIpFilter("");
    setFilterMode("all");
    setPreset("all");
    setFromDate("");
    setToDate("");
    applyFilters({
      search: "",
      actor_type: "all",
      module: "all",
      status: "all",
      platform: "all",
      activity_type: "all",
      ip: "",
      filter_mode: "all",
      preset: "all",
      from_date: "",
      to_date: "",
    });
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    applyFilters({ tab });
  };

  const refreshLiveNow = () => {
    setIsRefreshing(true);
    router.reload({
      only: ["activities", "incompleteProcesses", "errorLogs", "serverLog", "emailDelivery", "metrics", "actionCounts", "ipGroups"],
      preserveScroll: true,
      preserveState: true,
      onFinish: () => {
        setIsRefreshing(false);
        setLastSyncedAt(new Date());
      },
    });
  };

  // Real-time live auto-refresh every 5s without losing scroll or state
  useEffect(() => {
    if (!liveEnabled) return undefined;

    const triggerSync = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      if (document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
      refreshLiveNow();
    };

    const timer = setInterval(triggerSync, 5000);
    const onLiveEvent = () => triggerSync();
    window.addEventListener("ats:live-sync", onLiveEvent);

    return () => {
      clearInterval(timer);
      window.removeEventListener("ats:live-sync", onLiveEvent);
    };
  }, [liveEnabled]);

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearErrors = () => {
    if (confirm("Are you sure you want to clear all database error logs?")) {
      router.post(route("admin.logs.clear-errors"), {}, { preserveScroll: true });
    }
  };

  const handleClearServerLog = () => {
    if (confirm("Are you sure you want to clear the physical laravel.log file?")) {
      router.post(route("admin.logs.clear-server-log"), {}, { preserveScroll: true });
    }
  };

  const triggerDownload = (e) => {
    e.preventDefault();
    const params = new URLSearchParams({
      type: exportType,
      format: exportFormat,
      filter_mode: exportFilterMode,
      month: exportMonth,
      from_date: exportFromDate,
      to_date: exportToDate,
      preset: exportPreset,
      module: moduleFilter,
      actor_type: actorTypeFilter,
      platform: platformFilter,
      ...(ipFilter ? { ip: ipFilter } : {}),
    });

    window.location.href = `${route("admin.logs.export")}?${params.toString()}`;
    setExportModalOpen(false);
  };

  // Status badge styling
  const getStatusBadge = (status) => {
    const s = (status || "").toLowerCase();
    if (s === "success") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" /> Success
        </span>
      );
    }
    if (s === "incomplete" || s === "stalled") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3" /> Incomplete
        </span>
      );
    }
    if (s === "failed" || s === "error") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-bold bg-rose-50 text-rose-700 border border-rose-200">
          <XCircle className="w-3 h-3" /> Failed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-bold bg-gray-100 text-gray-700">
        {status}
      </span>
    );
  };

  // Actor badge styling (Candidate, Admin, Super Admin, System)
  const getActorBadge = (type, name) => {
    const t = (type || "").toLowerCase();
    if (t === "candidate" || t === "user") {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-md font-semibold border bg-emerald-50 text-emerald-800 border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
          <span className="font-bold">Candidate:</span>
          <span className="truncate max-w-[130px]">{name || "Candidate"}</span>
        </span>
      );
    }
    if (t === "guest") {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-md font-semibold border bg-amber-50 text-amber-800 border-amber-200">
          <Globe className="w-3 h-3 text-amber-600 shrink-0" />
          <span className="font-bold">Guest:</span>
          <span className="truncate max-w-[130px]">{name || "Visitor"}</span>
        </span>
      );
    }
    if (t === "super_admin") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold border bg-purple-50 text-purple-700 border-purple-200">
          <Shield className="w-3 h-3 shrink-0" />
          <span className="font-bold">Super Admin:</span>
          <span className="truncate max-w-[130px]">{name || "Super Admin"}</span>
        </span>
      );
    }
    if (t === "admin" || t === "team_member" || t === "staff") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold border bg-indigo-50 text-indigo-700 border-indigo-200">
          <User className="w-3 h-3 shrink-0" />
          <span className="font-bold">{t === "team_member" ? "Staff:" : "Admin:"}</span>
          <span className="truncate max-w-[130px]">{name || "Admin"}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold border bg-gray-100 text-gray-700 border-gray-200">
        <Activity className="w-3 h-3 shrink-0" />
        <span>{name || "System"}</span>
      </span>
    );
  };

  // Filter server log entries by level & search
  const filteredServerLogs = (serverLog?.recent_logs || []).filter((log) => {
    if (logLevelFilter !== "all" && log.level !== logLevelFilter) return false;
    if (logSearch.trim()) {
      const q = logSearch.toLowerCase();
      return (
        (log.friendly_summary || "").toLowerCase().includes(q) ||
        log.message.toLowerCase().includes(q) ||
        log.stack.toLowerCase().includes(q) ||
        log.timestamp.includes(q)
      );
    }
    return true;
  });

  // Filter email delivery report rows
  const filteredEmails = (emailDelivery?.emails || []).filter((em) => {
    if (emailStatusFilter !== "all" && em.status !== emailStatusFilter) return false;
    if (emailSearch.trim()) {
      const q = emailSearch.toLowerCase();
      return (
        (em.recipient_email || "").toLowerCase().includes(q) ||
        (em.recipient_name || "").toLowerCase().includes(q) ||
        (em.subject || "").toLowerCase().includes(q) ||
        (em.error_reason || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Helper to resolve readable page label for page_view / navigation entries
  const resolveNavigationInfo = (item) => {
    const details = item?.details || {};
    const pageName =
      details.page_name ||
      details.page ||
      (() => {
        const m = (item?.description || "").match(/visited\s+(.+?)(?:\s+\(| on |\s*$)/i);
        return m ? m[1].trim() : "Portal Page";
      })();
    const pagePath = details.path || details.url || "";
    const extraFilters = [];
    if (details.search) extraFilters.push(`Search: ${details.search}`);
    if (details.category) extraFilters.push(`Category: ${details.category}`);
    if (details.location) extraFilters.push(`Location: ${details.location}`);
    return { pageName, pagePath, extraFilters };
  };

  return (
    <>
      <Head title="System Logs & Audit Trail - ATS TECHNOLOGY PVT LTD Admin" />

      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                <ScrollText className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-black text-gray-900 tracking-tight">
                    System Logs & Audit Trail
                  </h2>
                  <button
                    type="button"
                    onClick={() => setLiveEnabled((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold shadow-2xs cursor-pointer transition ${
                      liveEnabled
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-gray-100 text-gray-600 border-gray-200"
                    }`}
                    title="Click to toggle 5s Real-Time Auto Sync"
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
                    onClick={refreshLiveNow}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-gray-200 hover:bg-gray-50 text-[11px] font-semibold text-gray-600 cursor-pointer"
                    title="Sync now"
                  >
                    <RefreshCw className={`w-3 h-3 ${isRefreshing ? "animate-spin text-blue-600" : ""}`} />
                    <span>{lastSyncedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                  </button>
                </div>
                <p className="text-xs text-gray-500">
                  Real-time audit actions, page visits, clear error insights, email delivery &amp; server logs.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Open Export Modal Button */}
            <button
              type="button"
              onClick={() => {
                setExportType(activeTab === "errors" ? "errors" : activeTab === "incomplete" ? "incomplete" : "audit");
                setExportModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-sm shadow-emerald-600/20 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Excel / CSV</span>
            </button>

            {serverLog?.exists && (
              <a
                href={route("admin.logs.download-file")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 shadow-sm transition cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5 text-gray-300" />
                <span>laravel.log ({metrics.server_log_size})</span>
              </a>
            )}
          </div>
        </div>

        {/* Metric Cards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <div
            onClick={() => switchTab("audit")}
            className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs flex items-center gap-3 cursor-pointer hover:border-blue-300 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Actions Today</p>
              <h3 className="text-xl font-black text-gray-900">{metrics.real_actions_today ?? metrics.total_activities_today ?? 0}</h3>
              <p className="text-[10px] text-gray-400">{metrics.page_views_today || 0} page visits</p>
            </div>
          </div>

          <div
            onClick={() => switchTab("email_logs")}
            className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-2xs flex items-center gap-3 cursor-pointer hover:border-emerald-400 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Emails Status</p>
              <div className="flex items-center gap-1.5 text-xs font-black mt-0.5 flex-wrap">
                <span className="text-emerald-700">{metrics.mail_sent || 0} Sent</span>
                <span className="text-amber-600">· {metrics.mail_in_process || 0} Queue</span>
                <span className="text-rose-600">· {metrics.mail_failed || 0} Fail</span>
              </div>
            </div>
          </div>

          <div
            onClick={() => switchTab("incomplete")}
            className="bg-white p-4 rounded-2xl border border-amber-200 shadow-2xs flex items-center gap-3 cursor-pointer hover:border-amber-400 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">Incomplete Tasks</p>
              <h3 className="text-xl font-black text-amber-900">{metrics.incomplete_count || 0}</h3>
            </div>
          </div>

          <div
            onClick={() => switchTab("errors")}
            className="bg-white p-4 rounded-2xl border border-rose-200 shadow-2xs flex items-center gap-3 cursor-pointer hover:border-rose-400 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-rose-600 uppercase tracking-wider">Errors (24h)</p>
              <h3 className="text-xl font-black text-rose-900">{metrics.errors_24h || 0}</h3>
              <p className="text-[10px] text-rose-500">{metrics.unresolved_errors || 0} unresolved</p>
            </div>
          </div>

          <div
            onClick={() => switchTab("server_log")}
            className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs flex items-center gap-3 cursor-pointer hover:border-gray-400 transition col-span-2 lg:col-span-1"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Terminal className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">laravel.log File</p>
              <h3 className="text-xl font-black text-gray-900">{metrics.server_log_size}</h3>
            </div>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-gray-200 gap-1 overflow-x-auto pb-px">
          <button
            type="button"
            onClick={() => switchTab("audit")}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
              activeTab === "audit"
                ? "border-blue-600 text-blue-600 bg-blue-50/40 rounded-t-xl"
                : "border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300"
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Activity Audit Trail (Kisne Kya Kiya)</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 font-semibold">
              {activities?.total || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchTab("email_logs")}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
              activeTab === "email_logs"
                ? "border-emerald-600 text-emerald-700 bg-emerald-50/40 rounded-t-xl"
                : "border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300"
            }`}
          >
            <Mail className="w-4 h-4 text-emerald-600" />
            <span>Email Delivery (Kis Ko Mail Gayi)</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
              {emailDelivery?.stats?.total || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchTab("incomplete")}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
              activeTab === "incomplete"
                ? "border-amber-600 text-amber-700 bg-amber-50/40 rounded-t-xl"
                : "border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300"
            }`}
          >
            <Clock className="w-4 h-4 text-amber-600" />
            <span>Incomplete Processes</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
              {metrics.incomplete_count || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchTab("errors")}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
              activeTab === "errors"
                ? "border-rose-600 text-rose-700 bg-rose-50/40 rounded-t-xl"
                : "border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300"
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>System Error Logs</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">
              {errorLogs?.total || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => switchTab("server_log")}
            className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer whitespace-nowrap ${
              activeTab === "server_log"
                ? "border-gray-900 text-gray-900 bg-gray-100/60 rounded-t-xl"
                : "border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300"
            }`}
          >
            <Terminal className="w-4 h-4 text-gray-700" />
            <span>Server File (laravel.log)</span>
          </button>
        </div>

        {/* ========================================================================= */}
        {/* DATE & MONTH FILTER BAR (LIVE SCREEN FILTERING) */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-2xl border border-gray-200 px-3.5 sm:px-4 py-2 shadow-2xs overflow-hidden">
          <div className="flex items-center gap-2.5 flex-nowrap overflow-x-auto custom-scrollbar no-scrollbar py-0.5 text-xs">
            <div className="flex items-center gap-1.5 shrink-0 pr-1">
              <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="font-bold text-gray-800 whitespace-nowrap">Date & Month Filter:</span>
            </div>

            {/* Mode selection buttons */}
            <div className="flex items-center gap-1 shrink-0 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setFilterMode("all");
                  applyFilters({ filter_mode: "all", preset: "all" });
                }}
                className={`px-2.5 py-1 rounded-md font-bold text-xs transition cursor-pointer whitespace-nowrap ${
                  filterMode === "all"
                    ? "bg-gray-900 text-white shadow-2xs"
                    : "text-gray-600 hover:text-gray-900 hover:bg-white/60"
                }`}
              >
                All Time
              </button>

              <button
                type="button"
                onClick={() => {
                  setFilterMode("month");
                  applyFilters({ filter_mode: "month", month: selectedMonth });
                }}
                className={`px-2.5 py-1 rounded-md font-bold text-xs transition cursor-pointer whitespace-nowrap ${
                  filterMode === "month"
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "text-gray-600 hover:text-gray-900 hover:bg-white/60"
                }`}
              >
                Month-Wise
              </button>

              <button
                type="button"
                onClick={() => {
                  setFilterMode("date_range");
                }}
                className={`px-2.5 py-1 rounded-md font-bold text-xs transition cursor-pointer whitespace-nowrap ${
                  filterMode === "date_range"
                    ? "bg-blue-600 text-white shadow-2xs"
                    : "text-gray-600 hover:text-gray-900 hover:bg-white/60"
                }`}
              >
                Custom Date Range
              </button>
            </div>

            <div className="h-4 w-px bg-gray-200 shrink-0" />

            {/* Quick Presets */}
            <div className="flex items-center gap-1 shrink-0">
              {["today", "yesterday", "last_7_days", "this_month", "last_month"].map((p) => {
                const labels = {
                  today: "Today",
                  yesterday: "Yesterday",
                  last_7_days: "Last 7 Days",
                  this_month: "This Month",
                  last_month: "Last Month",
                };
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setFilterMode("preset");
                      setPreset(p);
                      applyFilters({ filter_mode: "preset", preset: p });
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
                      filterMode === "preset" && preset === p
                        ? "bg-blue-50 text-blue-700 border-blue-300 font-bold shadow-2xs"
                        : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {labels[p]}
                  </button>
                );
              })}
            </div>

            {filterMode !== "all" && (
              <button
                type="button"
                onClick={resetDateFilters}
                className="px-2 py-1 text-gray-400 hover:text-rose-600 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ml-auto"
                title="Reset date filter"
              >
                ✕ Reset
              </button>
            )}
          </div>

          {/* Conditional Month or Date inputs (expanded inline when active) */}
          {(filterMode === "month" || filterMode === "date_range") && (
            <div className="flex flex-wrap items-center gap-3 pt-2.5 mt-2.5 border-t border-gray-100 text-xs">
              {filterMode === "month" && (
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-gray-600">Select Month:</label>
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => {
                      setSelectedMonth(e.target.value);
                      applyFilters({ filter_mode: "month", month: e.target.value });
                    }}
                    className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-semibold bg-gray-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  />
                </div>
              )}

              {filterMode === "date_range" && (
                <div className="flex items-center gap-2 flex-wrap">
                  <label className="text-xs font-semibold text-gray-600">From:</label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-semibold bg-gray-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <label className="text-xs font-semibold text-gray-600">To:</label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-semibold bg-gray-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => applyFilters({ filter_mode: "date_range", from_date: fromDate, to_date: toDate })}
                    disabled={!fromDate || !toDate}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    Apply Dates
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: ACTIVITY AUDIT TRAIL ("KISNE KYA KIYA") */}
        {/* ========================================================================= */}
        {activeTab === "audit" && (
          <div className="space-y-4">
            {/* View Mode + Activity Type Switcher Header Bar */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-white rounded-2xl border border-gray-200 p-2.5 shadow-2xs">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode("list");
                      applyFilters({ view_mode: "list" });
                    }}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      viewMode === "list"
                        ? "bg-white text-gray-900 shadow-xs border border-gray-200"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5 text-blue-600" />
                    <span>Activity List</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 font-semibold text-slate-700">
                      {activities?.total || 0}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setViewMode("ip_groups");
                      applyFilters({ view_mode: "ip_groups" });
                    }}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      viewMode === "ip_groups"
                        ? "bg-white text-indigo-900 shadow-xs border border-gray-200"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <Network className="w-3.5 h-3.5 text-indigo-600" />
                    <span>By IP Address</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-50 font-bold text-indigo-700 border border-indigo-200">
                      {ipGroups?.total || 0}
                    </span>
                  </button>
                </div>

                {/* Activity Type Filter: Hide Page Views vs Show All vs Only Page Visits */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                  {[
                    { key: "actions", label: "Work Actions Only", count: actionCounts.actions },
                    { key: "all", label: "All Logs", count: actionCounts.all },
                    { key: "navigation", label: "Page Visits Only", count: actionCounts.navigation },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setActivityTypeFilter(opt.key);
                        applyFilters({ activity_type: opt.key });
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        activityTypeFilter === opt.key
                          ? "bg-blue-600 text-white shadow-xs"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                        activityTypeFilter === opt.key ? "bg-white/20 text-white" : "bg-white text-gray-700"
                      }`}>
                        {opt.count ?? 0}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Active IP filter tag if any */}
              {ipFilter && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-900">
                  <Network className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Filtered by IP: <strong className="font-mono">{ipFilter}</strong></span>
                  <button
                    type="button"
                    onClick={() => {
                      setIpFilter("");
                      applyFilters({ ip: "" });
                    }}
                    className="ml-1 p-0.5 rounded-md hover:bg-indigo-100 text-indigo-600 cursor-pointer"
                    title="Clear IP Filter"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Quick Filters Toolbar with Interactive Buttons */}
            <div className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs space-y-3">
              {/* Row 1: Search bar + Filter/Search Submit + Reset Button */}
              <form onSubmit={handleFilterSubmit} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search user, action, description, IP, or ID…"
                    className="w-full pl-9 pr-8 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        applyFilters({ search: "" });
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs shrink-0"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Search</span>
                  </button>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold transition cursor-pointer shrink-0"
                      title="Reset all filters"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset All</span>
                    </button>
                  )}
                </div>
              </form>

              {/* Row 2: Platform Filter Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 text-xs">
                <span className="font-bold text-gray-500 mr-1 flex items-center gap-1 text-[11px] uppercase tracking-wider">
                  <Globe className="w-3 h-3 text-indigo-600" /> Platform:
                </span>
                {[
                  { key: "all", label: "All Platforms", icon: Layers },
                  { key: "web", label: "Web Browser", icon: Globe },
                  { key: "app", label: "Mobile App", icon: Smartphone },
                  { key: "api", label: "API", icon: Terminal },
                ].map((p) => {
                  const IconComp = p.icon;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => {
                        setPlatformFilter(p.key);
                        applyFilters({ platform: p.key });
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                        platformFilter === p.key
                          ? "bg-indigo-600 text-white shadow-2xs font-bold"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      <IconComp className="w-3 h-3" />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Row 3: Filter Buttons by Actor & Status */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 text-xs">
                {/* Filter by Actor Buttons */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-gray-500 mr-1 flex items-center gap-1 text-[11px] uppercase tracking-wider">
                    <Filter className="w-3 h-3 text-blue-600" /> By Actor:
                  </span>
                  {[
                    { key: "all", label: "All Actors" },
                    { key: "candidate", label: "Candidates" },
                    { key: "admin", label: "Admins & Staff" },
                    { key: "guest", label: "Guests" },
                    { key: "system", label: "System" },
                  ].map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => {
                        setActorTypeFilter(btn.key);
                        applyFilters({ actor_type: btn.key });
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                        actorTypeFilter === btn.key
                          ? "bg-gray-900 text-white shadow-2xs font-bold"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                {/* Filter by Status Buttons */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-gray-500 mr-1 text-[11px] uppercase tracking-wider">
                    Status:
                  </span>
                  {[
                    { key: "all", label: "All" },
                    { key: "success", label: "Success" },
                    { key: "incomplete", label: "Incomplete" },
                    { key: "failed", label: "Failed" },
                  ].map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => {
                        setStatusFilter(btn.key);
                        applyFilters({ status: btn.key });
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer border whitespace-nowrap ${
                        statusFilter === btn.key
                          ? "bg-blue-600 text-white border-blue-600 font-bold shadow-2xs"
                          : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 4: Module Filter Buttons Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-gray-100 text-xs custom-scrollbar">
                <span className="font-bold text-gray-500 shrink-0 text-[11px] uppercase tracking-wider mr-1">
                  Modules:
                </span>
                {[
                  { key: "all", label: "All Modules" },
                  { key: "jobs", label: "Job Posts" },
                  { key: "applications", label: "Applications" },
                  { key: "navigation", label: "Page Views" },
                  { key: "offers", label: "Offer Letters" },
                  { key: "users", label: "Candidates" },
                  { key: "interviews", label: "Interviews" },
                  { key: "team", label: "Team & Staff" },
                  { key: "auth", label: "Auth / Login" },
                ].map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      setModuleFilter(m.key);
                      applyFilters({ module: m.key });
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer shrink-0 whitespace-nowrap ${
                      moduleFilter === m.key
                        ? "bg-blue-50 text-blue-700 border-blue-300 font-bold shadow-2xs"
                        : "bg-gray-50/70 text-gray-600 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* VIEW MODE 1: GROUP BY IP ADDRESS VIEW */}
            {viewMode === "ip_groups" ? (
              <div className="space-y-3">
                {/* Info Banner for IP Groups */}
                <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Network className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
                        <span>Activity Groups by IP Address</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold border border-indigo-200">
                          {ipGroups?.total || 0} Unique IPs
                        </span>
                      </h4>
                      <p className="text-xs text-indigo-700 mt-0.5">
                        User actions grouped by IP address with device, location, platform breakdown, and action counts.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode("list");
                      applyFilters({ view_mode: "list" });
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100/60 font-bold text-xs transition cursor-pointer shadow-xs shrink-0 flex items-center gap-1.5"
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>Switch to Activity List</span>
                  </button>
                </div>

                {/* IP Groups List */}
                {(!ipGroups?.data || ipGroups.data.length === 0) ? (
                  <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-400">
                    <Network className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                    <p className="text-sm font-semibold">No IP activity groups found matching the current filters.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {ipGroups.data.map((group) => {
                      const isExpanded = expandedIpGroup === group.ip_address;
                      const platformsList = (group.platforms || "").split(",").map((p) => p.trim().toLowerCase()).filter(Boolean);

                      return (
                        <div
                          key={group.ip_address}
                          className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden transition hover:border-indigo-300"
                        >
                          <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl font-mono font-bold text-xs bg-slate-900 text-white shadow-xs">
                                  <Network className="w-3.5 h-3.5 text-indigo-400" />
                                  <span>{group.ip_address}</span>
                                </span>

                                {/* Location Badge */}
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                  <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                                  <span>{group.location || "Localhost / Dev"}</span>
                                </span>

                                {/* Device Badge */}
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                  {/iphone|android|pixel|samsung|redmi|oneplus/i.test(group.device_name) ? (
                                    <Smartphone className="w-3 h-3 text-indigo-500 shrink-0" />
                                  ) : (
                                    <Laptop className="w-3 h-3 text-slate-500 shrink-0" />
                                  )}
                                  <span>{group.device_name || "Unknown Device"}</span>
                                </span>

                                {/* Platform Tags */}
                                {platformsList.map((plt) => (
                                  <span
                                    key={plt}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                      plt === "app"
                                        ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                        : plt === "api"
                                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                                        : "bg-blue-50 text-blue-700 border border-blue-200"
                                    }`}
                                  >
                                    {plt === "app" ? <Smartphone className="w-2.5 h-2.5" /> : <Globe className="w-2.5 h-2.5" />}
                                    {plt}
                                  </span>
                                ))}
                              </div>

                              {/* Actor names & timestamps */}
                              <div className="text-xs text-gray-600 flex items-center gap-2 flex-wrap pt-0.5">
                                <span className="font-semibold text-gray-400 text-[11px] uppercase tracking-wider">Actors:</span>
                                <span className="font-medium text-gray-800">{group.actors || "Guest User"}</span>
                                <span className="text-gray-300">•</span>
                                <span className="text-gray-400 text-[11px]">Last Active:</span>
                                <span className="font-semibold text-gray-700">{formatDateTime(group.last_seen)}</span>
                                <span className="text-gray-300">•</span>
                                <span className="text-gray-400 text-[11px]">First Seen:</span>
                                <span className="font-semibold text-gray-700">{formatDateTime(group.first_seen)}</span>
                              </div>
                            </div>

                            {/* Right action controls */}
                            <div className="flex items-center gap-2 shrink-0 flex-wrap">
                              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 font-black text-xs">
                                <Activity className="w-3.5 h-3.5 text-blue-600" />
                                <span>{group.total_actions} Activities</span>
                              </span>

                              <button
                                type="button"
                                onClick={() => {
                                  setIpFilter(group.ip_address);
                                  setViewMode("list");
                                  applyFilters({ ip: group.ip_address, view_mode: "list" });
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition cursor-pointer shadow-xs"
                                title="View all activities for this IP in list view"
                              >
                                <Filter className="w-3.5 h-3.5" />
                                <span>View All Logs</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setExpandedIpGroup(isExpanded ? null : group.ip_address)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 font-semibold text-xs transition cursor-pointer"
                              >
                                <span>Recent 5</span>
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                              </button>
                            </div>
                          </div>

                          {/* Collapsible Recent Activities Table */}
                          {isExpanded && (
                            <div className="border-t border-gray-100 bg-slate-50/70 p-4">
                              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs">
                                <div className="px-3.5 py-2 bg-slate-100/70 border-b border-gray-200 text-[11px] font-bold text-gray-600 uppercase tracking-wider flex items-center justify-between">
                                  <span>Latest 5 Activities for IP {group.ip_address}</span>
                                  <span className="text-[10px] text-gray-400 font-normal">Click 'View All Logs' to inspect all records</span>
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-xs">
                                    <thead className="bg-gray-50 text-gray-500 font-bold uppercase text-[10px] border-b border-gray-100">
                                      <tr>
                                        <th className="px-3 py-2">Time</th>
                                        <th className="px-3 py-2">Actor</th>
                                        <th className="px-3 py-2">Action / Module</th>
                                        <th className="px-3 py-2">Description</th>
                                        <th className="px-3 py-2 text-center">Status</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                      {(group.recent_activities || []).map((rec) => (
                                        <tr key={rec.id} className="hover:bg-slate-50">
                                          <td className="px-3 py-2 whitespace-nowrap font-medium text-gray-700">
                                            {formatDateTime(rec.created_at)}
                                          </td>
                                          <td className="px-3 py-2 whitespace-nowrap">
                                            <span className="font-semibold text-gray-900">{rec.actor_name || "Guest"}</span>
                                            <span className="block text-[10px] text-gray-400 uppercase">{rec.actor_type}</span>
                                          </td>
                                          <td className="px-3 py-2 whitespace-nowrap">
                                            {rec.action === "page_view" || rec.module === "navigation" ? (
                                              (() => {
                                                const nav = resolveNavigationInfo(rec);
                                                return (
                                                  <div>
                                                    <span className="font-bold text-blue-700">{nav.pageName}</span>
                                                    {nav.pagePath && <span className="block text-[10px] font-mono text-gray-400">{nav.pagePath}</span>}
                                                  </div>
                                                );
                                              })()
                                            ) : (
                                              <>
                                                <span className="font-bold text-gray-800">{rec.action?.replace(/_/g, " ")}</span>
                                                <span className="block text-[10px] uppercase text-gray-400">{rec.module}</span>
                                              </>
                                            )}
                                          </td>
                                          <td className="px-3 py-2 text-gray-700 max-w-[360px] truncate">
                                            {rec.description}
                                          </td>
                                          <td className="px-3 py-2 text-center whitespace-nowrap">
                                            {getStatusBadge(rec.status)}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* IP Groups Pagination */}
                {ipGroups?.links && ipGroups.links.length > 3 && (
                  <div className="sticky bottom-0 z-10 px-4 py-2.5 border border-gray-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-2 bg-white text-xs text-gray-500 shadow-2xs">
                    <span>
                      Showing <span className="font-bold text-gray-800">{ipGroups.from || 0}</span> to{" "}
                      <span className="font-bold text-gray-800">{ipGroups.to || 0}</span> of{" "}
                      <span className="font-bold text-gray-800">{ipGroups.total}</span> IP groups
                    </span>
                    <div className="flex gap-1 flex-wrap justify-center">
                      {ipGroups.links.map((link, idx) => (
                        <Link
                          key={idx}
                          href={link.url || "#"}
                          preserveScroll
                          className={`px-3 py-1 rounded-lg border font-semibold transition ${
                            link.active
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                              : link.url
                              ? "bg-white text-gray-700 hover:bg-gray-50 border-gray-200"
                              : "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"
                          }`}
                          dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* VIEW MODE 2: ACTIVITIES TABLE CARD (Standard List View) */
              <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden flex flex-col">
                <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-17.5rem)] min-h-[360px] custom-scrollbar">
                  <table className="w-full min-w-[1020px] table-fixed text-left text-xs border-collapse">
                    <thead className="sticky top-0 z-20 bg-slate-100 border-b border-gray-200 text-gray-600 font-bold uppercase tracking-wider text-[10px] shadow-xs">
                      <tr>
                        <th className="w-[150px] px-4 py-3.5 bg-slate-100 whitespace-nowrap">Time & Platform</th>
                        <th className="w-[180px] px-4 py-3.5 bg-slate-100 whitespace-nowrap">Actor (Who)</th>
                        <th className="w-[160px] px-4 py-3.5 bg-slate-100 whitespace-nowrap">Action & Module</th>
                        <th className="w-[420px] px-4 py-3.5 bg-slate-100 whitespace-nowrap">Description</th>
                        <th className="w-[120px] px-4 py-3.5 text-center bg-slate-100 whitespace-nowrap">Status</th>
                        <th className="w-[70px] px-4 py-3.5 text-right bg-slate-100 whitespace-nowrap">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {activities.data.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                            No audit activity records found for this period.
                          </td>
                        </tr>
                      ) : (
                        activities.data.map((item) => {
                          const isExpanded = expandedRow === item.id;
                          return (
                            <React.Fragment key={item.id}>
                              <tr
                                onClick={() => setExpandedRow(isExpanded ? null : item.id)}
                                className="hover:bg-blue-50/40 transition cursor-pointer"
                              >
                                <td className="w-[150px] px-4 py-3 whitespace-nowrap align-middle">
                                  <div className="font-semibold text-gray-800">
                                    {new Date(item.created_at).toLocaleDateString("en-GB", {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                    })}
                                  </div>
                                  <div className="text-[11px] text-gray-400 flex items-center gap-1 mt-0.5 font-medium">
                                    <span>{new Date(item.created_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}</span>
                                    <span>•</span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setPlatformFilter(item.platform);
                                        applyFilters({ platform: item.platform });
                                      }}
                                      className="flex items-center gap-0.5 hover:text-indigo-600 hover:underline cursor-pointer"
                                      title={`Filter by platform: ${item.platform}`}
                                    >
                                      {item.platform === "app" ? (
                                        <Smartphone className="w-3 h-3 text-indigo-500" />
                                      ) : (
                                        <Globe className="w-3 h-3 text-blue-500" />
                                      )}
                                      {item.platform.toUpperCase()}
                                    </button>
                                  </div>
                                </td>

                                <td className="w-[180px] px-4 py-3 align-middle !whitespace-normal break-words">
                                  <div className="whitespace-normal break-words max-w-[175px]">
                                    {getActorBadge(item.actor_type, item.actor_name)}
                                  </div>
                                  {item.actor_email && (
                                    <p className="text-[11px] text-gray-400 mt-0.5 whitespace-normal break-words max-w-[175px]" title={item.actor_email}>
                                      {item.actor_email}
                                    </p>
                                  )}
                                  {item.device_name && (
                                    <div className="mt-1 flex items-center gap-1">
                                      <span
                                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200"
                                        title={`Device: ${item.device_name}${item.user_agent ? ' • ' + item.user_agent : ''}`}
                                      >
                                        {item.platform === "app" || /iphone|android|pixel|samsung|redmi|oneplus/i.test(item.device_name) ? (
                                          <Smartphone className="w-2.5 h-2.5 text-indigo-500 shrink-0" />
                                        ) : (
                                          <Laptop className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                                        )}
                                        <span className="truncate max-w-[130px]">{item.device_name}</span>
                                      </span>
                                    </div>
                                  )}
                                  {(item.location || item.details?.location || item.details?.city || item.details?.area || (item.details?.latitude && item.details?.longitude)) && (
                                    <div className="mt-1 flex flex-wrap items-center gap-1">
                                      {(item.location || item.details?.location || item.details?.city || item.details?.area) && (
                                        <span
                                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200"
                                          title={`Location: ${[item.details?.area, item.details?.city].filter(Boolean).join(", ") || item.location || item.details?.location}`}
                                        >
                                          <MapPin className="w-2.5 h-2.5 text-rose-500 shrink-0" />
                                          <span className="truncate max-w-[145px]">
                                            {[item.details?.area, item.details?.city].filter(Boolean).join(", ") || item.location || item.details?.location}
                                          </span>
                                        </span>
                                      )}
                                      {item.details?.latitude && item.details?.longitude && (
                                        <span
                                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9.5px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200"
                                          title="GPS Coordinates (Lat, Lng)"
                                        >
                                          {Number(item.details.latitude).toFixed(4)}, {Number(item.details.longitude).toFixed(4)}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </td>

                                <td className="w-[210px] px-4 py-3 align-middle !whitespace-normal break-words">
                                  {item.action === "page_view" || item.module === "navigation" ? (
                                    (() => {
                                      const { pageName, pagePath, extraFilters } = resolveNavigationInfo(item);
                                      return (
                                        <div className="space-y-1">
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[11px] leading-tight">
                                            <Globe className="w-3 h-3 shrink-0" />
                                            <span>{pageName}</span>
                                          </span>
                                          {pagePath && (
                                            <span className="block font-mono text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded w-fit max-w-full truncate">
                                              {pagePath}
                                            </span>
                                          )}
                                          {extraFilters.length > 0 && (
                                            <span className="block text-[10px] text-indigo-700 font-semibold">
                                              {extraFilters.join(" • ")}
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })()
                                  ) : (
                                    <>
                                      <div className="font-bold text-gray-900 leading-tight capitalize">
                                        {item.action.replace(/_/g, " ")}
                                      </div>
                                      <span className="inline-block mt-0.5 text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                                        {item.module}
                                      </span>
                                    </>
                                  )}
                                </td>

                                <td className="w-[370px] px-4 py-3 pr-4 align-middle !whitespace-normal break-words">
                                  <div className="w-full whitespace-normal break-words">
                                    <p className="text-gray-800 font-medium leading-relaxed whitespace-normal break-words line-clamp-3">
                                      {item.details?.action_summary ? `${item.details.action_summary} — ${item.description}` : item.description}
                                    </p>
                                    {item.ip_address && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setIpFilter(item.ip_address);
                                          applyFilters({ ip: item.ip_address });
                                        }}
                                        className="inline-flex items-center gap-1 text-[10px] text-gray-500 hover:text-indigo-600 font-mono mt-0.5 hover:underline cursor-pointer"
                                        title="Click to filter logs by this IP"
                                      >
                                        <Network className="w-2.5 h-2.5 text-indigo-500" />
                                        <span>IP: {item.ip_address}</span>
                                      </button>
                                    )}
                                  </div>
                                </td>

                                <td className="w-[120px] px-4 py-3 whitespace-nowrap text-center align-middle">
                                  {getStatusBadge(item.status)}
                                </td>

                                <td className="w-[70px] min-w-[70px] px-4 py-3 text-right align-middle">
                                  <button
                                    type="button"
                                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition"
                                  >
                                    <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                                  </button>
                                </td>
                              </tr>

                              {/* Expanded Details Row */}
                              {isExpanded && (
                                <tr className="bg-gray-50/80">
                                  <td colSpan={6} className="px-6 py-4">
                                    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-2.5 shadow-2xs">
                                      <div className="flex items-center justify-between text-xs">
                                        <span className="font-bold text-gray-700">Audit Metadata & Details:</span>
                                        <span className="text-gray-400">ID #{item.id}</span>
                                      </div>
                                      <div className="flex flex-wrap gap-2 text-xs">
                                        {item.device_name && (
                                          <span className="px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-800 rounded-lg font-semibold flex items-center gap-1.5">
                                            {item.platform === "app" || /iphone|android|pixel|samsung|redmi|oneplus/i.test(item.device_name) ? (
                                              <Smartphone className="w-3.5 h-3.5 text-indigo-600" />
                                            ) : (
                                              <Laptop className="w-3.5 h-3.5 text-slate-600" />
                                            )}
                                            <span>Device: <strong>{item.device_name}</strong></span>
                                          </span>
                                        )}
                                        {(item.location || item.details?.location || item.details?.city) && (
                                          <span className="px-2.5 py-1 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg font-semibold flex items-center gap-1.5">
                                            <MapPin className="w-3.5 h-3.5 text-rose-600" />
                                            <span>Location: <strong>{item.location || item.details?.location || item.details?.city}</strong></span>
                                          </span>
                                        )}
                                        {item.ip_address && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setIpFilter(item.ip_address);
                                              applyFilters({ ip: item.ip_address });
                                            }}
                                            className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 text-slate-800 rounded-lg font-mono text-[11px] cursor-pointer"
                                            title="Click to filter by this IP"
                                          >
                                            IP: <strong>{item.ip_address}</strong>
                                          </button>
                                        )}
                                      </div>
                                      {item.user_agent && (
                                        <p className="text-[11px] text-gray-500 font-mono break-all bg-gray-50 p-2 rounded-lg border border-gray-100">
                                          User-Agent: {item.user_agent}
                                        </p>
                                      )}
                                      {item.details && Object.keys(item.details).length > 0 ? (
                                        <pre className="text-[11px] font-mono bg-slate-900 text-emerald-400 p-3 rounded-lg overflow-x-auto max-h-48">
                                          {JSON.stringify(item.details, null, 2)}
                                        </pre>
                                      ) : (
                                        <p className="text-xs text-gray-400 italic">No additional payload parameters.</p>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {activities.links && activities.links.length > 3 && (
                  <div className="sticky bottom-0 z-10 px-4 py-2.5 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-2 bg-white text-xs text-gray-500 shrink-0 shadow-xs">
                    <span>
                      Showing <span className="font-bold text-gray-800">{activities.from || 0}</span> to{" "}
                      <span className="font-bold text-gray-800">{activities.to || 0}</span> of{" "}
                      <span className="font-bold text-gray-800">{activities.total}</span> records (10 per page)
                    </span>
                    <div className="flex gap-1 flex-wrap justify-center">
                      {activities.links.map((link, idx) => (
                        <Link
                          key={idx}
                          href={link.url || "#"}
                          preserveScroll
                          className={`px-3 py-1 rounded-lg border font-semibold transition ${
                            link.active
                              ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                              : link.url
                              ? "bg-white text-gray-700 hover:bg-gray-50 border-gray-200"
                              : "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"
                          }`}
                          dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: INCOMPLETE / HALF-DONE PROCESSES ("KISNE AADHI CHHODI PROCESS") */}
        {/* ========================================================================= */}
        {activeTab === "incomplete" && (
          <div className="space-y-4">
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-amber-900">
                  Incomplete & Abandoned Workflow Discovery
                </h4>
                <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                  Real-time list of candidates who registered but stopped without uploading resumes, applications left pending decision, interviews with past dates without remarks, and unapproved jobs.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {incompleteProcesses.length === 0 ? (
                <div className="col-span-2 text-center py-16 bg-white rounded-2xl border border-gray-200 text-gray-400">
                  🎉 Great job! No incomplete or stalled workflows found right now.
                </div>
              ) : (
                incompleteProcesses.map((proc) => (
                  <div
                    key={proc.id}
                    className="bg-white rounded-2xl border border-gray-200 hover:border-amber-300 p-4 shadow-2xs transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 tracking-wider">
                          {proc.category}
                        </span>
                        <span className="text-[11px] text-gray-400 font-medium">
                          {proc.time_ago}
                        </span>
                      </div>

                      <h4 className="font-bold text-gray-900 text-sm leading-snug">
                        {proc.title}
                      </h4>

                      <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                        {proc.description}
                      </p>

                      <div className="mt-3 bg-gray-50 rounded-xl p-2.5 border border-gray-100 text-xs">
                        <span className="font-bold text-rose-600">Pending Reason: </span>
                        <span className="text-gray-700">{proc.stalled_reason}</span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                      <div className="text-gray-500 truncate max-w-[200px]">
                        By: <span className="font-bold text-gray-800">{proc.actor_name}</span>
                        {proc.actor_phone && <span className="text-[11px]"> ({proc.actor_phone})</span>}
                      </div>

                      <a
                        href={proc.action_url}
                        className="inline-flex items-center gap-1 font-bold text-blue-600 hover:text-blue-800 transition"
                      >
                        <span>Resolve</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: SYSTEM ERROR LOGS */}
        {/* ========================================================================= */}
        {activeTab === "errors" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-gray-500">
                Detailed stack trace of all server exceptions, 500 crashes, and failed requests.
              </p>
              {errorLogs.total > 0 && (
                <button
                  type="button"
                  onClick={handleClearErrors}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear All Errors
                </button>
              )}
            </div>

            {/* Error Filter Bar */}
            <form onSubmit={handleFilterSubmit} className="flex gap-2.5 items-center">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter errors by message, URL, exception, or actor…"
                  className="w-full pl-9 pr-8 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm bg-white focus:ring-2 focus:ring-rose-500 outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      applyFilters({ search: "" });
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shrink-0 shadow-xs flex items-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Filter Errors</span>
              </button>
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    applyFilters({ search: "" });
                  }}
                  className="px-3 py-2 text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Reset
                </button>
              )}
            </form>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="divide-y divide-gray-100">
                {errorLogs.data.length === 0 ? (
                  <div className="p-12 text-center text-gray-400">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2 opacity-80" />
                    <p className="font-semibold text-gray-700">Clean Slate! Zero error logs recorded for this period.</p>
                  </div>
                ) : (
                  errorLogs.data.map((err) => {
                    const isExpanded = expandedError === err.id;
                    const sevBadge =
                      err.severity === "critical"
                        ? "bg-rose-100 text-rose-700 border-rose-200"
                        : err.severity === "warning"
                        ? "bg-amber-100 text-amber-800 border-amber-200"
                        : "bg-slate-100 text-slate-700 border-slate-200";
                    return (
                      <div key={err.id} className={`p-4 transition ${err.is_resolved ? "bg-emerald-50/20 opacity-80" : "hover:bg-gray-50/60"}`}>
                        <div
                          onClick={() => setExpandedError(isExpanded ? null : err.id)}
                          className="flex items-start justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <span className={`px-2 py-0.5 rounded-md font-mono font-bold text-xs border shrink-0 ${sevBadge}`}>
                              {err.status_code || 500}
                            </span>
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-extrabold text-gray-900 text-sm">
                                  {err.friendly_title || "System Error"}
                                </h4>
                                {err.is_resolved && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3" /> Resolved {err.resolved_by ? `by ${err.resolved_by}` : ""}
                                  </span>
                                )}
                              </div>

                              {/* Human-Readable Plain Explanation */}
                              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-xs space-y-1">
                                <p className="text-gray-800 font-semibold">
                                  <span className="text-rose-600 font-bold">Kya Hua: </span>
                                  {err.plain_explanation || err.message}
                                </p>
                                {err.suggested_fix && (
                                  <p className="text-emerald-800 flex items-start gap-1">
                                    <Wrench className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
                                    <span><strong>Check Karein:</strong> {err.suggested_fix}</span>
                                  </p>
                                )}
                                <p className="text-[11px] font-mono text-gray-600 break-all pt-0.5">
                                  Technical Note: {err.message}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 text-xs text-gray-500 flex-wrap">
                                {err.method && (
                                  <span className="font-mono font-bold uppercase text-gray-700 bg-gray-100 px-1.5 py-0.5 rounded text-[10px]">
                                    {err.method}
                                  </span>
                                )}
                                <span className="font-mono text-gray-600 truncate max-w-sm">
                                  {err.url || "N/A"}
                                </span>
                                {err.short_location && (
                                  <>
                                    <span>•</span>
                                    <span className="font-mono text-[11px] text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                      {err.short_location}
                                    </span>
                                  </>
                                )}
                                <span>•</span>
                                <span>{new Date(err.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })} • {new Date(err.created_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}</span>
                                {err.actor_name && (
                                  <>
                                    <span>•</span>
                                    <span>User: <strong>{err.actor_name}</strong></span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => router.post(route("admin.logs.resolve-error", err.id), {}, { preserveScroll: true })}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition ${
                                err.is_resolved
                                  ? "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                                  : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              }`}
                            >
                              {err.is_resolved ? "Reopen" : "Mark Resolved"}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(`${err.friendly_title}\n${err.message}\n${err.trace}`, err.id)}
                              className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-gray-800 bg-white cursor-pointer"
                              title="Copy Error & Stack Trace"
                            >
                              {copiedId === err.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setExpandedError(isExpanded ? null : err.id)}
                              className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
                              title="Toggle Technical Stack Trace"
                            >
                              <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                            </button>
                          </div>
                        </div>

                        {/* Technical Stack Trace Preview */}
                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
                            <div className="text-xs text-gray-500 flex flex-wrap gap-2">
                              <span>Class: <strong className="font-mono text-gray-800">{err.exception_class || "Exception"}</strong></span>
                              <span>•</span>
                              <span>Full Path: <span className="font-mono font-bold text-gray-800">{err.file}:{err.line}</span></span>
                            </div>
                            <pre className="text-xs font-mono bg-slate-950 text-rose-400 p-4 rounded-xl overflow-x-auto max-h-72 leading-relaxed">
                              {err.trace || "No stack trace recorded."}
                            </pre>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Pagination */}
              {errorLogs.links && errorLogs.links.length > 3 && (
                <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between bg-white text-xs text-gray-500">
                  <span>Showing {errorLogs.from || 0} to {errorLogs.to || 0} of {errorLogs.total} errors</span>
                  <div className="flex gap-1">
                    {errorLogs.links.map((link, idx) => (
                      <Link
                        key={idx}
                        href={link.url || "#"}
                        preserveScroll
                        className={`px-3 py-1 rounded-lg border font-semibold transition ${
                          link.active
                            ? "bg-rose-600 text-white border-rose-600"
                            : link.url
                            ? "bg-white text-gray-700 hover:bg-gray-50 border-gray-200"
                            : "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"
                        }`}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: EMAIL DELIVERY TRACKER (Sent / In-Process / Failed + Recipients)   */}
        {/* ========================================================================= */}
        {activeTab === "email_logs" && (
          <div className="space-y-4">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div
                onClick={() => setEmailStatusFilter("all")}
                className={`p-4 rounded-2xl border cursor-pointer transition ${
                  emailStatusFilter === "all" ? "bg-slate-900 text-white border-slate-900" : "bg-white border-gray-200 hover:border-gray-400"
                }`}
              >
                <p className={`text-[11px] font-bold uppercase tracking-wider ${emailStatusFilter === "all" ? "text-slate-300" : "text-gray-400"}`}>Total Emails Tracked</p>
                <h3 className="text-2xl font-black mt-1">{emailDelivery?.stats?.total || 0}</h3>
              </div>

              <div
                onClick={() => setEmailStatusFilter("sent")}
                className={`p-4 rounded-2xl border cursor-pointer transition ${
                  emailStatusFilter === "sent" ? "bg-emerald-600 text-white border-emerald-600" : "bg-white border-emerald-200 hover:border-emerald-400"
                }`}
              >
                <p className={`text-[11px] font-bold uppercase tracking-wider ${emailStatusFilter === "sent" ? "text-emerald-100" : "text-emerald-700"}`}>Sent (Delivered ✅)</p>
                <h3 className="text-2xl font-black mt-1">{emailDelivery?.stats?.sent || 0}</h3>
              </div>

              <div
                onClick={() => setEmailStatusFilter("in_process")}
                className={`p-4 rounded-2xl border cursor-pointer transition ${
                  emailStatusFilter === "in_process" ? "bg-amber-600 text-white border-amber-600" : "bg-white border-amber-200 hover:border-amber-400"
                }`}
              >
                <p className={`text-[11px] font-bold uppercase tracking-wider ${emailStatusFilter === "in_process" ? "text-amber-100" : "text-amber-700"}`}>In-Process / Queued ⏳</p>
                <h3 className="text-2xl font-black mt-1">{emailDelivery?.stats?.in_process || 0}</h3>
              </div>

              <div
                onClick={() => setEmailStatusFilter("failed")}
                className={`p-4 rounded-2xl border cursor-pointer transition ${
                  emailStatusFilter === "failed" ? "bg-rose-600 text-white border-rose-600" : "bg-white border-rose-200 hover:border-rose-400"
                }`}
              >
                <p className={`text-[11px] font-bold uppercase tracking-wider ${emailStatusFilter === "failed" ? "text-rose-100" : "text-rose-700"}`}>Failed / Skipped ❌</p>
                <h3 className="text-2xl font-black mt-1">{emailDelivery?.stats?.failed || 0}</h3>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-white rounded-2xl border border-gray-200 p-3.5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between shadow-2xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { key: "all", label: `All (${emailDelivery?.stats?.total || 0})` },
                  { key: "sent", label: `Sent (${emailDelivery?.stats?.sent || 0})` },
                  { key: "in_process", label: `In-Process (${emailDelivery?.stats?.in_process || 0})` },
                  { key: "failed", label: `Failed (${emailDelivery?.stats?.failed || 0})` },
                ].map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setEmailStatusFilter(pill.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                      emailStatusFilter === pill.key
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
              <div className="relative sm:w-80">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={emailSearch}
                  onChange={(e) => setEmailSearch(e.target.value)}
                  placeholder="Search recipient email, name, subject..."
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-xs bg-gray-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Email Recipients Table */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Time &amp; Source</th>
                      <th className="px-4 py-3">Kis Ko Mail Gayi (Recipient)</th>
                      <th className="px-4 py-3">Subject &amp; From</th>
                      <th className="px-4 py-3 text-center">Delivery Status</th>
                      <th className="px-4 py-3">Failure Reason (If Any)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredEmails.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-12 text-center text-gray-400">
                          No email delivery records match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredEmails.map((em) => (
                        <tr key={em.id} className="hover:bg-blue-50/30">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="font-semibold text-gray-900 block">{em.time_display}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                              {em.source}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-bold text-gray-900 block">{em.recipient_email}</span>
                            {em.recipient_name && (
                              <span className="text-[11px] text-emerald-700 font-semibold">{em.recipient_name}</span>
                            )}
                          </td>
                          <td className="px-4 py-3 max-w-sm">
                            <span className="font-semibold text-gray-900 block break-words">{em.subject}</span>
                            <span className="text-[11px] text-gray-400">
                              From: {em.from_email} {em.template ? `• ${em.template}` : ""}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            {em.status === "sent" && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Sent
                              </span>
                            )}
                            {em.status === "in_process" && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[11px]">
                                <Clock className="w-3.5 h-3.5" /> In-Process
                              </span>
                            )}
                            {em.status === "failed" && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px]">
                                <XCircle className="w-3.5 h-3.5" /> Failed
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 max-w-xs">
                            {em.error_reason ? (
                              <span className="text-rose-700 font-medium break-words block bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 text-[11px]">
                                {em.error_reason}
                              </span>
                            ) : (
                              <span className="text-gray-400">—</span>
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

        {/* ========================================================================= */}
        {/* TAB 5: SERVER LOG FILE (storage/logs/laravel.log) */}
        {/* ========================================================================= */}
        {activeTab === "server_log" && (
          <div className="space-y-4">
            <div className="bg-slate-900 text-slate-200 rounded-2xl p-4 sm:p-5 shadow-lg border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs font-bold">
                    <Terminal className="w-4 h-4" />
                    <span>storage/logs/laravel.log</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Size: <strong className="text-white">{serverLog?.file_size}</strong> • Lines: <strong className="text-white">{serverLog?.total_lines}</strong> • Last Updated: <strong className="text-white">{serverLog?.updated_at}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => switchTab("email_logs")}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Mail className="w-3.5 h-3.5" /> Mail Recipients ({emailDelivery?.stats?.sent || 0} Sent / {emailDelivery?.stats?.in_process || 0} Queue / {emailDelivery?.stats?.failed || 0} Failed)
                  </button>
                  <a
                    href={route("admin.logs.download-file")}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Log File
                  </a>
                  <button
                    type="button"
                    onClick={handleClearServerLog}
                    className="px-3 py-1.5 bg-rose-600/80 hover:bg-rose-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear File
                  </button>
                </div>
              </div>

              {/* Quick Summary Strip Inside Server File Tab */}
              {serverLog?.counts && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-800 text-xs">
                  <div className="bg-slate-800/80 rounded-xl px-3 py-2">
                    <span className="text-[10px] text-slate-400 uppercase block">Errors</span>
                    <strong className="text-rose-400 text-sm">{serverLog.counts.error || 0}</strong>
                  </div>
                  <div className="bg-slate-800/80 rounded-xl px-3 py-2">
                    <span className="text-[10px] text-slate-400 uppercase block">Warnings</span>
                    <strong className="text-amber-400 text-sm">{serverLog.counts.warning || 0}</strong>
                  </div>
                  <div className="bg-slate-800/80 rounded-xl px-3 py-2">
                    <span className="text-[10px] text-slate-400 uppercase block">Info Events</span>
                    <strong className="text-blue-400 text-sm">{serverLog.counts.info || 0}</strong>
                  </div>
                  <div className="bg-slate-800/80 rounded-xl px-3 py-2">
                    <span className="text-[10px] text-slate-400 uppercase block">Mails Sent ✅</span>
                    <strong className="text-emerald-400 text-sm">{emailDelivery?.stats?.sent || serverLog.counts.mail_sent || 0}</strong>
                  </div>
                  <div className="bg-slate-800/80 rounded-xl px-3 py-2">
                    <span className="text-[10px] text-slate-400 uppercase block">Mails Queue / Fail</span>
                    <strong className="text-amber-300 text-sm">{emailDelivery?.stats?.in_process || 0} Queue · <span className="text-rose-400">{emailDelivery?.stats?.failed || serverLog.counts.mail_failed || 0} Fail</span></strong>
                  </div>
                </div>
              )}
            </div>

            {/* Filter controls */}
            <div className="flex gap-2 items-center">
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search within server logs (email, error, path)…"
                className="px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-xl flex-1 outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={logLevelFilter}
                onChange={(e) => setLogLevelFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-xl outline-none font-semibold cursor-pointer"
              >
                <option value="all">All Levels</option>
                <option value="ERROR">ERROR</option>
                <option value="WARNING">WARNING</option>
                <option value="INFO">INFO</option>
                <option value="DEBUG">DEBUG</option>
              </select>
            </div>

            {/* Log Stream Viewer */}
            <div className="bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 p-4 font-mono text-xs max-h-[calc(100vh-16rem)] min-h-[360px] overflow-y-auto space-y-3 custom-scrollbar">
              {filteredServerLogs.length === 0 ? (
                <p className="text-slate-500 text-center py-10">No matching log entries found.</p>
              ) : (
                filteredServerLogs.map((entry, idx) => {
                  let badge = "bg-blue-900/60 text-blue-300 border-blue-700";
                  if (entry.level === "ERROR") badge = "bg-rose-900/60 text-rose-300 border-rose-700";
                  if (entry.level === "WARNING") badge = "bg-amber-900/60 text-amber-300 border-amber-700";

                  return (
                    <div key={idx} className="p-3 bg-slate-900/70 rounded-xl border border-slate-800/80 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${badge}`}>
                            {entry.level}
                          </span>
                          {entry.category === "mail" && (
                            <span className="px-2 py-0.5 rounded bg-emerald-900/50 text-emerald-300 border border-emerald-700 text-[10px] font-bold">
                              EMAIL
                            </span>
                          )}
                          <span className="text-slate-400">{entry.timestamp}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(`${entry.message}\n${entry.stack}`, idx)}
                          className="text-slate-400 hover:text-white p-1"
                          title="Copy Entry"
                        >
                          {copiedId === idx ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>

                      {entry.friendly_summary && (
                        <p className="text-white font-sans font-semibold text-xs leading-snug">
                          {entry.friendly_summary}
                        </p>
                      )}

                      <p className="text-slate-400 text-[11px] break-all leading-relaxed">
                        {entry.message}
                      </p>

                      {entry.stack && (
                        <pre className="text-[10px] text-slate-400 mt-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800/50 overflow-x-auto max-h-40 whitespace-pre-wrap leading-relaxed">
                          {entry.stack}
                        </pre>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* EXPORT DIALOG MODAL (EXCEL & CSV + DATE / MONTH WISE) */}
      {/* ========================================================================= */}
      {exportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-linear-to-r from-emerald-50 to-teal-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Export Logs to File</h3>
                  <p className="text-xs text-gray-500">Excel (.xlsx) or CSV (.csv) with Date Filter</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="p-1.5 text-gray-400 hover:bg-gray-200/60 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={triggerDownload} className="p-6 space-y-4">
              {/* 1. Format Choice (Excel vs CSV) */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide">
                  1. Choose Export Format
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setExportFormat("xlsx")}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                      exportFormat === "xlsx"
                        ? "bg-emerald-50 text-emerald-800 border-emerald-500 ring-2 ring-emerald-500/20"
                        : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    <span>Excel (.xlsx)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExportFormat("csv")}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                      exportFormat === "csv"
                        ? "bg-blue-50 text-blue-800 border-blue-500 ring-2 ring-blue-500/20"
                        : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>CSV (.csv)</span>
                  </button>
                </div>
              </div>

              {/* 2. Choose Data Type */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide">
                  2. Choose Data Category
                </label>
                <select
                  value={exportType}
                  onChange={(e) => setExportType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold bg-gray-50 focus:bg-white outline-none cursor-pointer"
                >
                  <option value="audit">Activity Audit Logs (Kisne Kya Kiya)</option>
                  <option value="incomplete">Incomplete & Stalled Workflows (Aadhi Process)</option>
                  <option value="errors">System Error Logs (Exceptions / Crashes)</option>
                </select>
              </div>

              {/* 3. Choose Timeframe Mode */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide">
                  3. Date & Month Period
                </label>
                <div className="grid grid-cols-3 gap-1.5 mb-2.5">
                  <button
                    type="button"
                    onClick={() => setExportFilterMode("month")}
                    className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border ${
                      exportFilterMode === "month"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                        : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    Month-wise
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportFilterMode("date_range")}
                    className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border ${
                      exportFilterMode === "date_range"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                        : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    Date Range
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportFilterMode("all")}
                    className={`py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border ${
                      exportFilterMode === "all"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                        : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    All Time
                  </button>
                </div>

                {/* Month input */}
                {exportFilterMode === "month" && (
                  <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 space-y-1">
                    <label className="text-[11px] font-semibold text-gray-600">Select Month to Export:</label>
                    <input
                      type="month"
                      value={exportMonth}
                      onChange={(e) => setExportMonth(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold outline-none cursor-pointer"
                    />
                  </div>
                )}

                {/* Date range inputs */}
                {exportFilterMode === "date_range" && (
                  <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-semibold text-gray-600 block mb-0.5">From Date:</label>
                        <input
                          type="date"
                          value={exportFromDate}
                          onChange={(e) => setExportFromDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-gray-600 block mb-0.5">To Date:</label>
                        <input
                          type="date"
                          value={exportToDate}
                          onChange={(e) => setExportToDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Submit Export Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download {exportFormat.toUpperCase()} ({exportFilterMode === "month" ? exportMonth : exportFilterMode === "date_range" ? "Selected Dates" : "All Records"})</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

Logs.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
