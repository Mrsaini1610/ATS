import React, { useState, useEffect } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import { Head, usePage, useForm, router } from "@inertiajs/react";
import {
  CheckCircle2,
  Mail,
  Phone,
  Shield,
  Edit3,
  X,
  Lock,
  Eye,
  EyeOff,
  UserCog,
  Copy,
  Check,
  Tag,
  MapPin,
  Briefcase,
  AlertCircle,
} from "lucide-react";
import { updateAdminField } from "@/Components/Admin/liveValidation";

const ROLE_LABELS = {
  super_admin: "Super Admin",
  admin: "Admin",
  team_member: "Team Member",
  calling_team: "Calling Team",
};

const ROLE_COLORS = {
  super_admin: "bg-purple-100 text-purple-700 border-purple-200",
  admin: "bg-blue-100 text-blue-700 border-blue-200",
  team_member: "bg-emerald-100 text-emerald-700 border-emerald-200",
  calling_team: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

const ALL_PERMISSIONS = [
  "create_jobs", "approve_jobs", "reject_jobs", "hold_jobs", "deactivate_jobs",
  "view_applications", "update_application_status",
  "create_companies", "edit_companies", "create_categories", "create_skills",
  "create_team_member", "manage_permissions", "manage_referrals", "add_users", "view_users", "call_users",
  "assign_tasks", "view_tasks", "complete_tasks", "schedule_interviews", "update_interviews",
];

const PERM_GROUPS = [
  { label: "Job Moderation", perms: ["view_jobs", "create_jobs", "approve_jobs", "reject_jobs", "hold_jobs", "deactivate_jobs"] },
  { label: "Applications", perms: ["view_applications", "update_application_status"] },
  { label: "Companies", perms: ["view_companies", "create_companies", "edit_companies", "status_companies", "delete_companies"] },
  { label: "Categories & Subcategories", perms: ["view_categories", "create_categories", "edit_categories", "status_categories", "delete_categories", "view_subcategories", "create_subcategories", "edit_subcategories", "status_subcategories", "delete_subcategories"] },
  { label: "Skills", perms: ["view_skills", "create_skills", "edit_skills", "status_skills", "delete_skills"] },
  { label: "Candidates / Users", perms: ["view_users", "add_users", "status_users"] },
  { label: "Tasks", perms: ["view_tasks", "assign_tasks", "status_tasks"] },
  { label: "Interviews", perms: ["view_interviews", "schedule_interviews", "status_interviews"] },
  { label: "Staff & Team", perms: ["view_team_member", "create_team_member", "edit_team_member", "status_team_member", "delete_team_member"] },
  { label: "Referral Codes", perms: ["manage_referrals"] },
];

export default function AdminProfile({ userStats = {}, permissions = [] }) {
  const { auth, flash, siteSettings } = usePage().props;
  const currentUser = auth?.admin;
  const isProfileIncomplete = Boolean(currentUser && currentUser.is_profile_complete === false);
  const missingFields = Array.isArray(currentUser?.missing_profile_fields) ? currentUser.missing_profile_fields : [];

  const [editing, setEditing] = useState(isProfileIncomplete);
  const [showPwModal, setShowPwModal] = useState(false);
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [copiedReferral, setCopiedReferral] = useState(false);
  const [copiedPlayLink, setCopiedPlayLink] = useState(false);

  const playStoreBase = (siteSettings?.play_store_app_url || "https://play.google.com/store/apps/details?id=com.ats.service.ats").trim();
  const buildReferralAppUrl = (code) => {
    if (!code) return "";
    const sep = playStoreBase.includes("?") ? "&" : "?";
    return `${playStoreBase}${sep}referrer=${encodeURIComponent(code)}`;
  };

  useEffect(() => {
    if (isProfileIncomplete) {
      setEditing(true);
    }
  }, [isProfileIncomplete]);

  const handleCopyReferral = () => {
    if (!currentUser?.referral_code || typeof navigator === "undefined") return;
    navigator.clipboard?.writeText(currentUser.referral_code);
    setCopiedReferral(true);
    setTimeout(() => setCopiedReferral(false), 1800);
  };

  const handleCopyPlayStoreLink = () => {
    if (!currentUser?.referral_code || typeof navigator === "undefined") return;
    navigator.clipboard?.writeText(buildReferralAppUrl(currentUser.referral_code));
    setCopiedPlayLink(true);
    setTimeout(() => setCopiedPlayLink(false), 2000);
  };

  // Profile Update Form Hook
  const profileForm = useForm({
    name: currentUser?.name || "",
    phone: currentUser?.phone || "",
    city: currentUser?.city || "",
    designation: currentUser?.designation || "",
    address: currentUser?.address || "",
    bio: currentUser?.bio || "",
  });

  // Password Update Form Hook
  const passwordForm = useForm({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });

  if (!currentUser) return null;

  const handleSaveProfile = (e) => {
    e.preventDefault();
    profileForm.put(route("admin.profile.update", {}, false) || "#", {
      preserveScroll: true,
      onSuccess: () => setEditing(false),
      onError: () => setEditing(true),
    });
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    passwordForm.put(route("admin.profile.password", {}, false) || "#", {
      preserveScroll: true,
      onSuccess: () => {
        setShowPwModal(false);
        passwordForm.reset();
      },
    });
  };

  const initials = (currentUser.name || "AD")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const userPermissions = permissions.length > 0 ? permissions : currentUser.permissions || [];

  return (
    <>
      <Head title="My Profile - ATS TECHNOLOGY PVT LTD Admin" />

      <div className="p-3.5 sm:p-5 lg:p-6 max-w-3xl mx-auto pb-25">
        {/* Flash Message Banner */}
        {flash?.success && (
          <div className="mb-5 flex items-center gap-2 bg-gray-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-sm">
            <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" /> <span className="truncate">{flash.success}</span>
          </div>
        )}

        {/* Change password modal */}
        {showPwModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-xs">
            <div className="bg-white rounded-2xl p-5 sm:p-6 w-full max-w-sm shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-blue-600" /> Change Password
                </h3>
                <button
                  onClick={() => setShowPwModal(false)}
                  className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      type={showOld ? "text" : "password"}
                      value={passwordForm.data.current_password}
                      onChange={(e) => updateAdminField(passwordForm.setData, passwordForm.setError, passwordForm.clearErrors, "current_password", e.target.value, passwordForm.data)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 pr-10 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOld(!showOld)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer"
                    >
                      {showOld ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordForm.errors.current_password && (
                    <p className="text-xs text-red-500 mt-1">{passwordForm.errors.current_password}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNew ? "text" : "password"}
                      value={passwordForm.data.new_password}
                      onChange={(e) => updateAdminField(passwordForm.setData, passwordForm.setError, passwordForm.clearErrors, "new_password", e.target.value, passwordForm.data)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 pr-10 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer"
                    >
                      {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordForm.errors.new_password && (
                    <p className="text-xs text-red-500 mt-1">{passwordForm.errors.new_password}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={passwordForm.data.new_password_confirmation}
                    onChange={(e) => updateAdminField(passwordForm.setData, passwordForm.setError, passwordForm.clearErrors, "new_password_confirmation", e.target.value, passwordForm.data)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  {passwordForm.data.new_password &&
                    passwordForm.data.new_password_confirmation &&
                    passwordForm.data.new_password !== passwordForm.data.new_password_confirmation && (
                      <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
                    )}
                </div>

                <div className="flex gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowPwModal(false)}
                    className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={passwordForm.processing || !passwordForm.data.current_password || !passwordForm.data.new_password || passwordForm.data.new_password !== passwordForm.data.new_password_confirmation}
                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold disabled:opacity-50 cursor-pointer shadow-md shadow-blue-600/30"
                  >
                    {passwordForm.processing ? "Updating..." : "Update"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight mb-4">My Profile</h1>

        {isProfileIncomplete && (
          <div className="mb-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 shadow-xs">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950 space-y-1">
              <p className="font-extrabold text-sm text-amber-900">
                Complete Your Profile to Unlock Portal Access
              </p>
              <p>
                Aage badhne ke liye neeche diye gaye required fields update karein:{" "}
                <strong className="uppercase">
                  {(missingFields.length > 0 ? missingFields : ["name", "phone", "city", "designation"]).join(", ")}
                </strong>
              </p>
            </div>
          </div>
        )}

        {/* Profile Card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 mb-5 shadow-xs">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5 text-center sm:text-left">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white text-2xl font-extrabold shrink-0 shadow-md shadow-blue-500/20">
              {initials}
            </div>
            <div className="flex-1 min-w-0 w-full">
              {editing ? (
                <form onSubmit={handleSaveProfile} className="space-y-3 text-left">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name *</label>
                      <input
                        required
                        value={profileForm.data.name}
                        onChange={(e) => updateAdminField(profileForm.setData, profileForm.setError, profileForm.clearErrors, "name", e.target.value, profileForm.data)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-sans focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                      {profileForm.errors.name && (
                        <p className="text-xs text-red-500 mt-1">{profileForm.errors.name}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Phone (10 digits) *</label>
                      <input
                        required
                        value={profileForm.data.phone}
                        onChange={(e) => updateAdminField(profileForm.setData, profileForm.setError, profileForm.clearErrors, "phone", e.target.value, profileForm.data)}
                        placeholder="9876543210"
                        className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-sans focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                      {profileForm.errors.phone && (
                        <p className="text-xs text-red-500 mt-1">{profileForm.errors.phone}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">City / Location *</label>
                      <input
                        required
                        value={profileForm.data.city}
                        onChange={(e) => profileForm.setData("city", e.target.value)}
                        placeholder="e.g. Jaipur"
                        className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-sans focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                      {profileForm.errors.city && (
                        <p className="text-xs text-red-500 mt-1">{profileForm.errors.city}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Designation / Role *</label>
                      <input
                        required
                        value={profileForm.data.designation}
                        onChange={(e) => profileForm.setData("designation", e.target.value)}
                        placeholder="e.g. HR Recruiter, Admin Manager"
                        className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-sans focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                      {profileForm.errors.designation && (
                        <p className="text-xs text-red-500 mt-1">{profileForm.errors.designation}</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Office / Residential Address</label>
                    <input
                      value={profileForm.data.address}
                      onChange={(e) => profileForm.setData("address", e.target.value)}
                      placeholder="Area, Street, Landmark..."
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-sans focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">About / Bio</label>
                    <textarea
                      rows={2}
                      value={profileForm.data.bio}
                      onChange={(e) => profileForm.setData("bio", e.target.value)}
                      placeholder="Brief bio or work focus..."
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-sans focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div className="flex gap-2 pt-1 justify-center sm:justify-start">
                    {!isProfileIncomplete && (
                      <button
                        type="button"
                        onClick={() => setEditing(false)}
                        className="px-4 py-2 border border-gray-200 rounded-xl text-xs text-gray-600 hover:bg-gray-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={profileForm.processing}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60 shadow-xs"
                    >
                      {profileForm.processing
                        ? "Saving..."
                        : isProfileIncomplete
                        ? "Complete & Save Profile →"
                        : "Save Changes"}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-full sm:w-auto">
                      <h2 className="text-xl font-extrabold text-gray-900">{currentUser.name}</h2>
                      <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start mt-1">
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border inline-block ${
                            ROLE_COLORS[currentUser.role] || "bg-gray-100"
                          }`}
                        >
                          {ROLE_LABELS[currentUser.role] || currentUser.role}
                        </span>
                        {currentUser.designation && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
                            <Briefcase className="w-3 h-3 text-slate-500" />
                            {currentUser.designation}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => setEditing(true)}
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl cursor-pointer transition shrink-0"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="mt-3 space-y-1.5 flex flex-col items-center sm:items-start">
                    <p className="text-sm text-gray-500 flex items-center gap-2">
                      <Mail className="w-4 h-4 text-gray-400" />
                      {currentUser.email}
                    </p>
                    {currentUser.phone && (
                      <p className="text-sm text-gray-500 flex items-center gap-2">
                        <Phone className="w-4 h-4 text-gray-400" />
                        {currentUser.phone}
                      </p>
                    )}
                    {(currentUser.city || currentUser.address) && (
                      <p className="text-sm text-gray-500 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        {[currentUser.address, currentUser.city].filter(Boolean).join(", ")}
                      </p>
                    )}
                    {currentUser.bio && (
                      <p className="text-xs text-gray-500 mt-1">{currentUser.bio}</p>
                    )}
                    <p className="text-xs text-gray-400">
                      Member since {currentUser.created_at ? new Date(currentUser.created_at).toLocaleDateString() : "2026"}
                    </p>
                    {currentUser.referral_code && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-xl">
                          <Tag className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span className="text-xs text-indigo-700 font-medium">My Referral Code:</span>
                          <span className="text-xs font-extrabold tracking-wider text-indigo-900 font-mono">
                            {currentUser.referral_code}
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyReferral}
                            className="ml-1 inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer transition"
                            title="Copy referral code"
                          >
                            {copiedReferral ? <><Check className="w-3 h-3 text-emerald-600" /> Copied</> : <><Copy className="w-3 h-3" /> Copy Code</>}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyPlayStoreLink}
                          className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-xs cursor-pointer transition"
                          title={buildReferralAppUrl(currentUser.referral_code)}
                        >
                          {copiedPlayLink ? <><Check className="w-3.5 h-3.5" /> Play Store Referral Link Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy App Referral Link</>}
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Security (Only after profile onboarding is complete) */}
          {!isProfileIncomplete && (
          <div className="mt-5 pt-5 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Lock className="w-4 h-4 text-gray-400" />
                <span>Password</span>
                <span className="text-xs text-gray-400">••••••••••••</span>
              </div>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Note: Only Super Admin can reset forgotten admin/team passwords.
              </p>
            </div>
            <button
              onClick={() => setShowPwModal(true)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Change Password
            </button>
          </div>
          )}
        </div>

        {!isProfileIncomplete && (
        <>
        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mb-5">
          {[
            { label: "Tasks", value: userStats.tasksCount ?? 4, color: "bg-blue-50 text-blue-700", icon: "📋" },
            { label: "Applications", value: userStats.appsCount ?? 18, color: "bg-purple-50 text-purple-700", icon: "📄" },
            { label: "Interviews", value: userStats.interviewsCount ?? 6, color: "bg-amber-50 text-amber-700", icon: "📅" },
            { label: "Team Members", value: userStats.teamCount ?? 2, color: "bg-green-50 text-green-700", icon: "👥" },
          ].map((s) => (
            <div key={s.label} className={`rounded-2xl p-4 ${s.color}`}>
              <p className="text-2xl mb-1">{s.icon}</p>
              <p className="text-2xl font-extrabold">{s.value}</p>
              <p className="text-xs font-medium opacity-80">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Permissions Display */}
        {currentUser.role !== "super_admin" && (
          <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-xs">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-600" /> My Permissions
              <span className="ml-auto text-xs text-gray-400 font-normal">
                {userPermissions.length} / {ALL_PERMISSIONS.length} total
              </span>
            </h3>
            <div className="space-y-4">
              {PERM_GROUPS.map((group) => {
                const granted = group.perms.filter((p) => userPermissions.includes(p));
                if (granted.length === 0) return null;
                return (
                  <div key={group.label}>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
                      {group.label}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {granted.map((p) => (
                        <span
                          key={p}
                          className="text-xs px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-xl font-medium capitalize"
                        >
                          {p.replace(/_/g, " ")}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {currentUser.role === "super_admin" && (
          <div className="bg-gradient-to-br from-purple-600 to-indigo-700 rounded-2xl p-5 sm:p-6 text-white shadow-md">
            <div className="flex items-center gap-3 mb-2">
              <UserCog className="w-5 h-5 opacity-80" />
              <h3 className="font-bold text-lg">Super Administrator</h3>
            </div>
            <p className="text-purple-200 text-sm">
              You have full access to all ATS admin features. All {ALL_PERMISSIONS.length} permissions are granted by default.
            </p>
          </div>
        )}
        </>
        )}
      </div>
    </>
  );
}

// Layout wrapper
AdminProfile.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
