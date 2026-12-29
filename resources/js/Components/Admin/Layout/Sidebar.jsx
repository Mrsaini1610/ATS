import React, { useState, useRef, useEffect } from "react";
import { Link, usePage, router } from "@inertiajs/react";
import { useAlerts } from "@/Components/Alerts";
import { Toaster } from "react-hot-toast";
import RealtimeNotificationToast from "@/Components/Common/RealtimeNotificationToast";
import SingleSessionModal from "@/Components/Common/SingleSessionModal";
import {
  LayoutDashboard,
  Briefcase,
  ClipboardList,
  Users,
  Calendar,
  UserCog,
  Megaphone,
  Building2,
  Tags,
  Zap,
  Shield,
  LogOut,
  ChevronRight,
  Bell,
  User,
  ChevronDown,
  Menu,
  X,
  ScrollText,
  FileCheck2,
  FileText,
  TrendingUp,
  Handshake,
  Settings,
  Lock,
  MessageSquare,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/jobs", label: "Job Posts", icon: Briefcase, permissions: ["view_jobs", "view_all_jobs", "create_jobs", "approve_jobs", "reject_jobs", "hold_jobs", "deactivate_jobs"] },
  { href: "/admin/applications", label: "Applications", icon: ClipboardList, permissions: ["view_applications", "view_all_applications", "update_application_status"] },
  { href: "/admin/users", label: "Users", icon: Users, permissions: ["view_users", "view_all_users", "add_users", "status_users"] },
  { href: "/admin/lineups", label: "Lineup & Joining", icon: TrendingUp, permissions: ["view_lineups", "view_all_lineups", "create_lineups", "view_recruiter_pipeline", "view_all_recruiter_pipeline", "manage_joining_forms", "export_recruiter_pipeline", "view_interviews", "view_all_interviews", "schedule_interviews", "status_interviews"] },
  { href: "/admin/interviews", label: "Interviews", icon: Calendar, permissions: ["view_interviews", "view_all_interviews", "schedule_interviews", "status_interviews"] },
  { href: "/admin/offer-letters", label: "Offer Letters", icon: FileCheck2, permissions: ["view_applications", "view_all_applications", "update_application_status", "view_interviews", "status_interviews"] },
  { href: "/admin/hr-documents", label: "Salary & Exp. Letters", icon: FileText, permissions: ["view_hr_documents", "create_hr_documents", "email_hr_documents", "delete_hr_documents", "manage_hr_documents"] },
  { href: "/admin/tasks", label: "Tasks", icon: ClipboardList, permissions: ["view_tasks", "view_all_tasks", "assign_tasks", "status_tasks"] },
  { href: "/admin/team", label: "Staff & Team", icon: UserCog, permissions: ["view_team_member", "create_team_member", "edit_team_member", "status_team_member", "delete_team_member"], roles: ["super_admin", "admin"] },
  { href: "/admin/inquiries", label: "Web Inquiries", icon: MessageSquare, roles: ["super_admin"] },
  { href: "/admin/bulk", label: "Bulk Messages", icon: Megaphone, permissions: ["send_bulk_messages"] },
  { href: "/admin/companies", label: "Companies", icon: Building2, permissions: ["view_companies", "create_companies", "edit_companies", "status_companies", "delete_companies"] },
  { href: "/admin/client-companies", label: "Client Companies", icon: Building2, permissions: ["view_client_companies", "create_client_companies", "edit_client_companies", "status_client_companies", "delete_client_companies"] },
  { href: "/admin/partners", label: "ATS Partners", icon: Handshake, permissions: ["view_partners", "create_partners", "edit_partners", "status_partners", "delete_partners", "manage_partners"] },
  // { href: "/admin/client-companies", label: "Client Companies", icon: Building2, permissions: ["view_client_companies", "create_client_companies", "edit_client_companies", "status_client_companies", "delete_client_companies"] },
  // { href: "/admin/partners", label: "ATS Partners", icon: Handshake, permissions: ["view_partners", "create_partners", "edit_partners", "status_partners", "delete_partners", "manage_partners"] },
  { href: "/admin/categories", label: "Categories", icon: Tags, permissions: ["view_categories", "create_categories", "edit_categories", "status_categories", "delete_categories", "view_subcategories", "create_subcategories", "edit_subcategories", "status_subcategories", "delete_subcategories"] },
  { href: "/admin/skills", label: "Skills", icon: Zap, permissions: ["view_skills", "create_skills", "edit_skills", "status_skills", "delete_skills"] },
  { href: "/admin/settings", label: "Website & Social", icon: Settings, permissions: ["view_settings", "edit_settings", "manage_settings"] },
  // { href: "/admin/settings", label: "Website & Social", icon: Settings, permissions: ["view_settings", "edit_settings", "manage_settings"] },
  { href: "/admin/logs", label: "Logs & Audit Trail", icon: ScrollText, roles: ["super_admin", "admin"] },
  { href: "/admin/permissions", label: "Permissions", icon: Shield, roles: ["super_admin"] },
];

export default function SidebarLayout({ children }) {
  const { url, props } = usePage();
  const auth = props?.auth;
  const admin = auth?.admin;
  const { successAlert, errorAlert, warningAlert, infoAlert } = useAlerts();

  const role = admin?.role || "team_member";
  const permissions = Array.isArray(admin?.permissions) ? admin.permissions : [];
  const canView = (item) =>
    role === "super_admin" ||
    (!item.roles || item.roles.includes(role)) &&
    (!item.permissions || item.permissions.some((permission) => permissions.includes(permission)));

  // Safely grab both Inertia and real browser path
  const browserPath = typeof window !== "undefined" ? window.location.pathname : "";
  const currentPath = (url && url !== "" ? url : browserPath).split("?")[0].split("#")[0];

  // Sidebar Collapse (Desktop) & Mobile Drawer State
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Dropdown & live notification states
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const [unreadCount, setUnreadCount] = useState(Number(admin?.unread_notifications_count || 0));
  const [recentNotifs, setRecentNotifs] = useState([]);

  useEffect(() => {
    setUnreadCount(Number(admin?.unread_notifications_count || 0));
  }, [admin?.unread_notifications_count]);

  useEffect(() => {
    const onLiveSync = (e) => {
      const detail = e?.detail;
      if (!detail || detail.scope !== "admin") return;
      if (typeof detail.unread_count === "number") {
        setUnreadCount(detail.unread_count);
      }
      if (Array.isArray(detail.recent)) {
        setRecentNotifs(detail.recent);
      }
    };
    window.addEventListener("ats:live-sync", onLiveSync);
    return () => window.removeEventListener("ats:live-sync", onLiveSync);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
  }, [currentPath]);

  const lastShownKeyRef = useRef(null);

  const triggerAlerts = (flash, messages) => {
    // 1. Standard Inertia flash props
    if (flash) {
      const msg = flash.success || flash.error || flash.warning || flash.info;
      if (msg) {
        const key = flash._key || `${msg}_${flash.success ? "s" : "e"}`;
        if (lastShownKeyRef.current !== key) {
          lastShownKeyRef.current = key;
          const actionUrl = flash.action_url || flash.document_upload_url || null;
          if (flash.success) successAlert(flash.success, "top-right", 3500, actionUrl);
          if (flash.error) errorAlert(flash.error);
          if (flash.warning) warningAlert(flash.warning, "top-right", 3500, actionUrl);
          if (flash.info) infoAlert(flash.info, "top-right", 3500, actionUrl);
        }
      }
    }

    // 2. Messages/envelopes fallback if present
    if (messages?.envelopes && Array.isArray(messages.envelopes) && messages.envelopes.length > 0) {
      messages.envelopes.forEach(({ type, message }) => {
        if (!message) return;
        const envKey = `${type}_${message}`;
        if (lastShownKeyRef.current !== envKey) {
          lastShownKeyRef.current = envKey;
          if (type === "success") successAlert(message);
          else if (type === "error") errorAlert(message);
          else if (type === "warning") warningAlert(message);
          else if (type === "info") infoAlert(message);
        }
      });
    }
  };

  // 1. Trigger on initial page load / full browser reload
  useEffect(() => {
    triggerAlerts(props?.flash, props?.messages);
  }, [props?.flash?._key, props?.flash?.success, props?.flash?.error, props?.messages]);

  // 2. Trigger instantly on every Inertia action (save, toggle, delete) without needing reload
  useEffect(() => {
    const unregister = router.on("success", (event) => {
      const pageProps = event.detail.page?.props;
      if (pageProps?.flash || pageProps?.messages) {
        triggerAlerts(pageProps.flash, pageProps.messages);
      }
    });

    return () => unregister();
  }, [successAlert, errorAlert, warningAlert, infoAlert]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const openAdminNotif = (item) => {
    setNotifOpen(false);
    if (!item) return;
    if (!item.read) {
      setUnreadCount((c) => Math.max(0, c - 1));
      setRecentNotifs((prev) => prev.map((x) => (x.id === item.id ? { ...x, read: true } : x)));
      fetch(`/notifications/mark-read/${encodeURIComponent(item.id)}?scope=admin`, {
        method: "POST",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          "X-CSRF-TOKEN": document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "",
        },
      }).catch(() => { });
    }
    if (item.action_url) {
      try {
        const parsed = new URL(item.action_url, window.location.origin);
        if (parsed.origin === window.location.origin) {
          router.visit(parsed.pathname + parsed.search + parsed.hash);
        } else {
          window.open(item.action_url, "_blank", "noopener,noreferrer");
        }
      } catch {
        router.visit(item.action_url);
      }
    }
  };

  const visibleNav = NAV_ITEMS.filter(canView);
  const isProfileLocked = Boolean(admin && (admin.must_change_password || admin.is_profile_complete === false));

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      <Toaster position="top-right" reverseOrder={false} gutter={8} />
      <RealtimeNotificationToast scope="admin" />
      <SingleSessionModal />

      {/* Mobile Drawer Backdrop Overlay */}
      {!isProfileLocked && mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/60 z-40 backdrop-blur-xs lg:hidden transition-opacity duration-300 cursor-pointer"
          aria-hidden="true"
        />
      )}

      {/* Sidebar (Hidden completely during first-time Password Change / Profile Completion) */}
      {!isProfileLocked && (
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-[#0f172a] text-slate-300 flex flex-col shrink-0 h-full border-r border-slate-800 transition-all duration-300 ease-in-out lg:static lg:translate-x-0 ${mobileOpen
          ? "translate-x-0 w-72 max-w-[85vw] shadow-2xl"
          : "-translate-x-full lg:translate-x-0"
          } ${isCollapsed ? "lg:w-20" : "lg:w-64"}`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-800/80 flex items-center justify-between gap-3 overflow-hidden">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/images/logo.png?v=7"
              alt="ATS Logo"
              className="w-10 h-10 rounded-2xl object-contain shadow-lg shrink-0"
            />
            {(!isCollapsed || mobileOpen) && (
              <div className="min-w-0">
                <h2 className="font-black text-white text-base leading-none tracking-tight">
                  ATS
                </h2>
                <p className="text-[8.5px] text-blue-300 font-extrabold tracking-[0.1em] uppercase mt-1 truncate">
                  TECHNOLOGY PVT LTD
                </p>
              </div>
            )}
          </div>

          {/* Close button for Mobile Drawer */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl lg:hidden cursor-pointer shrink-0"
            title="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation List (Scrollbar hidden) */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {isProfileLocked && (!isCollapsed || mobileOpen) && (
            <Link
              href="/admin/profile?complete=1"
              className="mb-2 flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[11px] font-bold"
            >
              <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Complete profile to unlock menu</span>
            </Link>
          )}
          {visibleNav.map((item) => {
            const Icon = item.icon;

            // Force active layout for Dashboard if path matches dashboard or admin root
            let isActive = false;
            if (item.href === "/admin/dashboard") {
              isActive =
                currentPath === "" ||
                currentPath === "/" ||
                currentPath === "/admin" ||
                currentPath === "/admin/" ||
                currentPath.includes("dashboard");
            } else {
              isActive = currentPath.startsWith(item.href);
            }

            return (
              <Link
                key={item.label}
                href={isProfileLocked ? "/admin/profile?complete=1" : item.href}
                onClick={(e) => {
                  if (isProfileLocked) {
                    e.preventDefault();
                    router.visit("/admin/profile?complete=1");
                  }
                  setMobileOpen(false);
                }}
                title={isProfileLocked ? "Complete your profile first" : (isCollapsed && !mobileOpen ? item.label : "")}
                className={`flex items-center ${isCollapsed && !mobileOpen ? "lg:justify-center lg:px-2" : "justify-between px-3.5"
                  } py-2.5 rounded-2xl text-sm font-extrabold transition-all ${
                    isProfileLocked
                      ? "text-slate-500 opacity-55 cursor-not-allowed border border-transparent"
                      : isActive
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30 border border-white/30 cursor-pointer"
                        : "text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent cursor-pointer"
                  }`}
              >
                <div className={`flex items-center gap-3 ${isCollapsed && !mobileOpen ? "lg:justify-center" : ""}`}>
                  <Icon className={`w-5 h-5 shrink-0 ${isActive && !isProfileLocked ? "text-white" : "text-slate-400"}`} />
                  {(!isCollapsed || mobileOpen) && <span>{item.label}</span>}
                </div>
                {(!isCollapsed || mobileOpen) && (
                  isProfileLocked ? <Lock className="w-3.5 h-3.5 text-amber-400/70 shrink-0" /> : (isActive && <ChevronRight className="w-4 h-4 text-white/90 shrink-0" />)
                )}
              </Link>
            );
          })}
        </nav>

        {/* Logout Button */}
        <div className="p-3 border-t border-slate-800/80">
          <Link
            href="/admin/logout"
            method="post"
            as="button"
            title={isCollapsed && !mobileOpen ? "Sign Out" : ""}
            className={`w-full flex items-center ${isCollapsed && !mobileOpen ? "lg:justify-center lg:px-2" : "px-3.5"
              } py-2.5 rounded-xl text-sm font-extrabold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all cursor-pointer text-left`}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {(!isCollapsed || mobileOpen) && <span className="ml-3">Sign Out</span>}
          </Link>
        </div>
      </aside>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0 w-full">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-gray-100 px-3 sm:px-6 flex items-center justify-between shrink-0 relative">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            {isProfileLocked ? (
              <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0">
                <Building2 className="w-4.5 h-4.5" />
              </div>
            ) : (
              <>
                {/* Mobile Hamburger Toggle Button */}
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="p-2 text-gray-600 hover:bg-gray-100 rounded-xl transition cursor-pointer lg:hidden shrink-0"
                  title="Open Navigation"
                  aria-label="Open Navigation"
                >
                  <Menu className="w-5 h-5" />
                </button>

                {/* Desktop Sidebar Collapse Toggle Button */}
                <button
                  type="button"
                  onClick={() => setIsCollapsed(!isCollapsed)}
                  className="hidden lg:flex p-2 text-gray-600 hover:bg-gray-100 rounded-xl transition cursor-pointer shrink-0"
                  title="Toggle Sidebar"
                >
                  <Menu className="w-5 h-5" />
                </button>
              </>
            )}

            <div className="min-w-0">
              <h1 className="text-sm font-black text-gray-900 leading-tight truncate">
                {(() => {
                  if (currentPath.startsWith("/admin/force-password")) return "Set New Password";
                  if (currentPath.startsWith("/admin/profile") && isProfileLocked) return "Complete Your Profile";
                  if (currentPath.includes("dashboard") || currentPath === "/admin" || currentPath === "/admin/" || currentPath === "/") return "Dashboard";
                  if (currentPath.startsWith("/admin/jobs/create")) return "Post a New Job";
                  if (currentPath.startsWith("/admin/jobs")) return "Job Posts";
                  if (currentPath.startsWith("/admin/applications")) return "Applications";
                  if (currentPath.startsWith("/admin/users")) return "Users";
                  if (currentPath.startsWith("/admin/lineups")) return "Lineup & Joining";
                  if (currentPath.startsWith("/admin/recruiter-pipeline")) return "Recruiter Pipeline";
                  if (currentPath.startsWith("/admin/interviews")) return "Interviews";
                  if (currentPath.startsWith("/admin/offer-letters")) return "Offer Letters";
                  if (currentPath.startsWith("/admin/hr-documents")) return "Salary & Exp. Letters";
                  if (currentPath.startsWith("/admin/tasks")) return "Tasks";
                  if (currentPath.startsWith("/admin/team") || currentPath.startsWith("/admin/super/staff")) return "Staff & Team";
                  if (currentPath.startsWith("/admin/inquiries")) return "Web Inquiries";
                  if (currentPath.startsWith("/admin/bulk")) return "Bulk Messages";
                  if (currentPath.startsWith("/admin/companies")) return "Companies";
                  if (currentPath.startsWith("/admin/client-companies")) return "Client Companies";
                  if (currentPath.startsWith("/admin/partners")) return "ATS Partners";
                  if (currentPath.startsWith("/admin/settings")) return "Website & Social Settings";
                  if (currentPath.startsWith("/admin/categories")) return "Categories";
                  if (currentPath.startsWith("/admin/skills")) return "Skills";
                  if (currentPath.startsWith("/admin/logs")) return "Logs & Audit Trail";
                  if (currentPath.startsWith("/admin/permissions")) return "Permissions";
                  if (currentPath.startsWith("/admin/profile")) return "My Profile";
                  if (currentPath.startsWith("/admin/notifications")) return "Notifications";
                  if (currentPath.startsWith("/admin/super")) return "Super Admin Portal";
                  return "Admin Portal";
                })()}
              </h1>
              <p className="text-[11px] text-gray-400 font-semibold truncate hidden sm:block">
                ATS TECHNOLOGY PVT LTD · {role === "super_admin" ? "Super Admin" : role === "admin" ? "Admin" : "Team Member"} · IN
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            {/* Notification Bell + Live Dropdown (Hidden during onboarding lock) */}
            {!isProfileLocked && (
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition relative cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
                    <div>
                      <p className="text-xs font-extrabold text-gray-900">Notifications</p>
                      <p className="text-[11px] text-gray-500">{unreadCount} unread</p>
                    </div>
                    <Link
                      href="/admin/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700"
                    >
                      View all →
                    </Link>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                    {recentNotifs.length === 0 ? (
                      <div className="py-8 text-center text-xs text-gray-400">
                        No recent notifications
                      </div>
                    ) : (
                      recentNotifs.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => openAdminNotif(n)}
                          className={`w-full text-left px-4 py-3 hover:bg-blue-50/60 transition flex items-start gap-2.5 cursor-pointer ${n.read ? "bg-white" : "bg-blue-50/40"
                            }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${n.read ? "bg-gray-300" : "bg-blue-600"
                              }`}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-gray-900 line-clamp-1">{n.title}</p>
                            <p className="text-[11px] text-gray-600 line-clamp-2 mt-0.5">{n.body}</p>
                            <p className="text-[10px] text-gray-400 mt-1">{n.time_ago}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            )}

            {/* Profile Dropdown Container */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200/70 px-2.5 sm:px-3 py-1.5 rounded-full transition cursor-pointer border border-gray-200/60"
              >
                <div className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center font-extrabold text-xs shrink-0">
                  {admin?.name ? admin.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() : "TM"}
                </div>
                <span className="text-xs sm:text-sm font-black text-gray-800 max-w-[80px] sm:max-w-[120px] truncate">
                  {admin?.name ? admin.name.split(" ")[0] : "User"}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-gray-500 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Dropdown Menu Box */}
              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 sm:w-64 bg-white rounded-2xl shadow-xl border border-gray-100 py-3 z-50">
                  <div className="px-4 pb-3 border-b border-gray-100">
                    <p className="text-sm font-black text-gray-900 truncate">
                      {admin?.name || "Admin User"}
                    </p>
                    <p className="text-xs text-gray-500 truncate mt-0.5">
                      {admin?.email || "admin@ats.in"}
                    </p>
                  </div>

                  {!isProfileLocked && (
                  <div className="pt-2 space-y-0.5 px-2">
                    <Link
                      href="/admin/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 text-xs font-extrabold text-gray-700 hover:bg-gray-50 rounded-xl transition"
                    >
                      <User className="w-4 h-4 text-gray-400" />
                      <span>My Profile</span>
                    </Link>
                    <Link
                      href="/admin/notifications"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 text-xs font-extrabold text-gray-700 hover:bg-gray-50 rounded-xl transition"
                    >
                      <Bell className="w-4 h-4 text-gray-400" />
                      <span>Notifications</span>
                    </Link>
                  </div>
                  )}

                  <div className={`${isProfileLocked ? "pt-2 mt-1" : "pt-2 mt-2"} border-t border-gray-100 px-2`}>
                    <Link
                      href="/admin/logout"
                      method="post"
                      as="button"
                      onClick={() => setDropdownOpen(false)}
                      className="w-full flex items-center gap-3 px-3 py-2 text-xs font-extrabold text-rose-600 hover:bg-rose-50 rounded-xl transition text-left cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Sign Out</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Body View */}
        <main className="flex-1 overflow-y-auto bg-gray-50/50 min-w-0 w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
