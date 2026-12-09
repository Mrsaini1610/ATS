import React, { useState, useEffect, useRef } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import ViewScrollIndicator from "@/Components/Common/ViewScrollIndicator";
import { Head, usePage, Link, router } from "@inertiajs/react";
import {
  CheckCircle2,
  XCircle,
  Clock,
  EyeOff,
  Eye,
  Search,
  Briefcase,
  MapPin,
  Users,
  Plus,
  X,
  Flame,
  Database,
  FileSpreadsheet,
  Download,
  Phone,
  Mail,
  MessageCircle,
  Globe,
  Smartphone,
  RefreshCw,
  Compass,
  Loader2,
  ExternalLink,
  Trash2,
  Lock,
  Unlock,
  ClipboardList,
} from "lucide-react";
import * as XLSX from "xlsx";
import axios from "axios";

const STATUS_CONFIG = {
  pending:     { label: "Pending",     color: "bg-yellow-50 text-yellow-700 border-yellow-200", dotColor: "bg-yellow-400" },
  approved:    { label: "Approved",    color: "bg-green-50 text-green-700 border-green-200",    dotColor: "bg-green-500" },
  active:      { label: "Active",      color: "bg-blue-50 text-blue-700 border-blue-200",       dotColor: "bg-blue-500" },
  rejected:    { label: "Rejected",    color: "bg-red-50 text-red-600 border-red-200",          dotColor: "bg-red-500" },
  hold:        { label: "On Hold",     color: "bg-orange-50 text-orange-600 border-orange-200", dotColor: "bg-orange-400" },
  inactive:    { label: "Inactive",    color: "bg-gray-100 text-gray-500 border-gray-200",      dotColor: "bg-gray-400" },
  deactivated: { label: "Deactivated", color: "bg-gray-100 text-gray-500 border-gray-200",      dotColor: "bg-gray-400" },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotColor}`} />
      {cfg.label}
    </span>
  );
}

/* ── Assign Team Member Modal ── */
function AssignTMModal({ job, teamMembers = [], onAssign, onClose, processing }) {
  const currentAssignedKey = job?.assigned_team_member_uuid ? String(job.assigned_team_member_uuid) : "";
  const [selected, setSelected] = useState(currentAssignedKey);
  const activeMembers = teamMembers.filter((m) => m.role === "team_member" || m.role === "admin");
  const isReassign = Boolean(job?.assigned_team_member_name);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-xs">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-gray-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="font-bold text-gray-900">
            {isReassign ? "Re-assign Job to Team Member" : "Assign Job to Team Member"}
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">
          <div className="bg-blue-50 rounded-xl p-3 mb-4 text-sm">
            <div className="flex items-center justify-between mb-1">
              <p className="font-semibold text-gray-900">{job?.title}</p>
              {isReassign && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                  Assigned
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">{job?.company} · {job?.location}</p>
            {isReassign && (
              <p className="text-xs text-indigo-700 font-medium mt-1">
                Currently assigned to: <strong>{job.assigned_team_member_name}</strong>
              </p>
            )}
            <p className="text-xs text-blue-600 mt-1">All future applications will be routed to the selected member.</p>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelected("")}
              className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left cursor-pointer transition ${
                selected === "" ? "border-blue-500 bg-blue-50/50" : "border-gray-100 hover:border-gray-200"
              }`}
            >
              <div className="w-8 h-8 bg-gray-200 rounded-lg flex items-center justify-center text-gray-500 text-xs font-bold shrink-0">—</div>
              <div>
                <p className="font-semibold text-gray-900 text-sm">No Assignment</p>
                <p className="text-xs text-gray-400">Admin will handle applications directly</p>
              </div>
              {selected === "" && <CheckCircle2 className="w-4 h-4 text-blue-600 ml-auto shrink-0" />}
            </button>

            {activeMembers.map((m) => {
              const memberKey = String(m.uuid || m.id);
              const isCurrent =
                String(job?.assigned_team_member_uuid) === memberKey ||
                String(job?.assigned_team_member_id) === String(m.id);

              return (
                <button
                  key={memberKey}
                  type="button"
                  onClick={() => setSelected(memberKey)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left cursor-pointer transition ${
                    selected === memberKey ? "border-blue-500 bg-blue-50/50" : "border-gray-100 hover:border-gray-200 bg-white"
                  }`}
                >
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {(m.name || "TM").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-gray-900 text-sm">{m.name}</p>
                      {isCurrent && (
                        <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.2 rounded">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 truncate">{m.active_task || m.role?.replace("_", " ") || m.email || "Available"}</p>
                  </div>
                  {selected === memberKey && <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="flex gap-3 mt-5">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 cursor-pointer font-medium">
              Cancel
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => onAssign(selected)}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-600/30 cursor-pointer disabled:opacity-60"
            >
              {processing ? "Saving..." : (isReassign ? "Re-assign Member" : "Save Assignment")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const CONTACT_RESPONSE_OPTIONS = [
  { value: "pending", label: "Pending Response", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  { value: "interested", label: "Interested ✅", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "call_back", label: "Call Back 🔄", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  { value: "not_picked", label: "Not Picked (RNR)", cls: "bg-orange-50 text-orange-700 border-orange-200" },
  { value: "not_interested", label: "Not Interested ❌", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  { value: "switched_off", label: "Switched Off / Busy", cls: "bg-gray-100 text-gray-700 border-gray-200" },
  { value: "wrong_number", label: "Wrong Number", cls: "bg-red-50 text-red-700 border-red-200" },
  { value: "scheduled", label: "Interview Scheduled 📅", cls: "bg-blue-50 text-blue-700 border-blue-200" },
];

/* ── 15 KM Nearby Candidate Database Section (Inline & Modal Table View) ── */
function NearbyDatabaseSection({ job, onClose, isInline = false, initialTab = "nearby" }) {
  const [dbTab, setDbTab] = useState(initialTab); // "nearby" | "contacted"
  const [radius, setRadius] = useState(15);
  const [platform, setPlatform] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [responseFilter, setResponseFilter] = useState("all");
  const [candidates, setCandidates] = useState([]);
  const [contactedList, setContactedList] = useState([]);
  const [contactedStats, setContactedStats] = useState({
    total: job?.contacted_candidates_count || 0,
    pending: 0,
    interested: 0,
    call_back: 0,
    not_picked: 0,
    not_interested: 0,
    scheduled: 0,
  });
  const [jobInfo, setJobInfo] = useState(job);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [unlockingId, setUnlockingId] = useState(null);
  const [savingResponseId, setSavingResponseId] = useState(null);
  const [savedNoticeId, setSavedNoticeId] = useState(null);
  const [drafts, setDrafts] = useState({}); // { [candUuid]: { status, remark } }
  const remarkTimersRef = useRef({});
  const lastSavedRef = useRef({});

  useEffect(() => {
    return () => {
      Object.values(remarkTimersRef.current).forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    setDbTab(initialTab || "nearby");
  }, [initialTab, job?.uuid]);

  const syncDraftsFromLists = (nearbyArr, contactedArr) => {
    setDrafts((prev) => {
      const next = { ...prev };
      (nearbyArr || []).forEach((c) => {
        const key = c.uuid || c.id;
        if (c.contact_record) {
          const recStatus = c.contact_record.response_status || "pending";
          const recRemark = c.contact_record.response_remark || "";
          lastSavedRef.current[key] = { status: recStatus, remark: recRemark };
          if (!next[key]) next[key] = { status: recStatus, remark: recRemark };
        }
      });
      (contactedArr || []).forEach((r) => {
        const key = r.candidate_uuid;
        if (key) {
          const recStatus = r.response_status || "pending";
          const recRemark = r.response_remark || "";
          lastSavedRef.current[key] = { status: recStatus, remark: recRemark };
          if (!next[key]) next[key] = { status: recStatus, remark: recRemark };
        }
      });
      return next;
    });
  };

  const fetchNearby = async (selectedRadius, selectedPlatform) => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(
        route("admin.jobs.nearby-candidates", job.uuid),
        {
          params: {
            radius: selectedRadius,
            platform: selectedPlatform,
          },
        }
      );
      if (res.data?.success) {
        const cList = res.data.candidates || [];
        const pList = res.data.contacted_list || [];
        setCandidates(cList);
        setContactedList(pList);
        if (res.data.contacted_stats) setContactedStats(res.data.contacted_stats);
        syncDraftsFromLists(cList, pList);
        if (res.data.job) {
          setJobInfo((prev) => ({ ...prev, ...res.data.job }));
        }
      }
    } catch (err) {
      console.error("Failed to load nearby candidates:", err);
      setError("Unable to load nearby candidate database. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNearby(radius, platform);
  }, [radius, platform, job?.uuid]);

  const buildWaUrl = (name, phone, distText) => {
    const cleanPhone = (phone || "").replace(/\D+/g, "");
    const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(
      `Hello ${name || "Candidate"}, we have an opening for '${jobInfo.title || job.title}' at ${jobInfo.company || job.company}${distText ? ` near your location (${distText})` : ""}. Are you interested?`
    )}`;
  };

  const handleUnlockAndContact = async (cand, channel) => {
    const candUuid = cand.uuid || cand.id;
    setUnlockingId(candUuid);
    try {
      const res = await axios.post(route("admin.jobs.unlock-contact", job.uuid), {
        candidate_uuid: candUuid,
        channel,
      });
      if (res.data?.success) {
        const unlockedPhone = res.data.phone;
        const record = res.data.contact_record;
        setCandidates((prev) =>
          prev.map((row) =>
            (row.uuid || row.id) === candUuid
              ? {
                  ...row,
                  is_unlocked: true,
                  phone: unlockedPhone,
                  email: res.data.email || row.email,
                  contact_record: record,
                }
              : row
          )
        );
        if (res.data.contacted_list) setContactedList(res.data.contacted_list);
        if (res.data.contacted_stats) setContactedStats(res.data.contacted_stats);
        setDrafts((prev) => ({
          ...prev,
          [candUuid]: prev[candUuid] || {
            status: record?.response_status || "pending",
            remark: record?.response_remark || "",
          },
        }));

        if (channel === "whatsapp" && unlockedPhone && unlockedPhone !== "—") {
          window.open(buildWaUrl(cand.name, unlockedPhone, cand.distance_text), "_blank", "noopener,noreferrer");
        } else if (channel === "call" && unlockedPhone && unlockedPhone !== "—") {
          window.location.href = `tel:${unlockedPhone}`;
        }
      }
    } catch (err) {
      console.error("Failed to unlock candidate contact:", err);
      alert("Unable to unlock candidate contact for this post. Please try again.");
    } finally {
      setUnlockingId(null);
    }
  };

  const setDraftValue = (candUuid, field, val) => {
    setDrafts((prev) => ({
      ...prev,
      [candUuid]: {
        status: prev[candUuid]?.status || "pending",
        remark: prev[candUuid]?.remark || "",
        [field]: val,
      },
    }));
  };

  const handleSaveResponse = async (candUuid, overrideStatus = null, overrideRemark = null) => {
    const current = drafts[candUuid] || { status: "pending", remark: "" };
    const statusToSave = overrideStatus ?? current.status;
    const remarkToSave = overrideRemark ?? current.remark ?? "";

    const prevSaved = lastSavedRef.current[candUuid];
    if (prevSaved && prevSaved.status === statusToSave && (prevSaved.remark || "") === remarkToSave) {
      return;
    }

    setSavingResponseId(candUuid);
    try {
      const res = await axios.post(route("admin.jobs.contact-response", job.uuid), {
        candidate_uuid: candUuid,
        response_status: statusToSave,
        response_remark: remarkToSave,
      });
      if (res.data?.success) {
        const record = res.data.contact_record;
        lastSavedRef.current[candUuid] = { status: statusToSave, remark: remarkToSave };
        setCandidates((prev) =>
          prev.map((row) =>
            (row.uuid || row.id) === candUuid ? { ...row, is_unlocked: true, contact_record: record } : row
          )
        );
        if (res.data.contacted_list) setContactedList(res.data.contacted_list);
        if (res.data.contacted_stats) setContactedStats(res.data.contacted_stats);
        setSavedNoticeId(candUuid);
        setTimeout(() => setSavedNoticeId((id) => (id === candUuid ? null : id)), 1500);
      }
    } catch (err) {
      console.error("Failed saving candidate response:", err);
    } finally {
      setSavingResponseId(null);
    }
  };

  const handleRemarkChange = (candUuid, val, currentStatus) => {
    setDraftValue(candUuid, "remark", val);
    if (remarkTimersRef.current[candUuid]) {
      clearTimeout(remarkTimersRef.current[candUuid]);
    }
    remarkTimersRef.current[candUuid] = setTimeout(() => {
      handleSaveResponse(candUuid, currentStatus, val);
    }, 650);
  };

  const flushRemarkSave = (candUuid, currentStatus, currentRemark) => {
    if (remarkTimersRef.current[candUuid]) {
      clearTimeout(remarkTimersRef.current[candUuid]);
      delete remarkTimersRef.current[candUuid];
    }
    handleSaveResponse(candUuid, currentStatus, currentRemark);
  };

  const filtered = candidates.filter((c) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    const skillsStr = Array.isArray(c.skills) ? c.skills.join(" ").toLowerCase() : "";
    return (
      (c.name || "").toLowerCase().includes(q) ||
      (c.phone || "").includes(q) ||
      (c.city || "").toLowerCase().includes(q) ||
      (c.area || "").toLowerCase().includes(q) ||
      (c.jobTitle || "").toLowerCase().includes(q) ||
      skillsStr.includes(q)
    );
  });

  const filteredContacted = contactedList.filter((r) => {
    if (responseFilter !== "all" && r.response_status !== responseFilter) return false;
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      (r.candidate_name || "").toLowerCase().includes(q) ||
      (r.candidate_phone || "").includes(q) ||
      (r.response_remark || "").toLowerCase().includes(q) ||
      (r.unlocked_by_name || "").toLowerCase().includes(q)
    );
  });

  const handleExportExcel = () => {
    if (dbTab === "contacted") {
      if (!filteredContacted || filteredContacted.length === 0) {
        alert("No contacted candidates to export.");
        return;
      }
      const rows = filteredContacted.map((r, idx) => ({
        "S.No": idx + 1,
        "Job Title": jobInfo.title || job.title,
        "Candidate Name": r.candidate_name || "—",
        "Phone": r.candidate_phone || "—",
        "City / Area": [r.area, r.city].filter((x) => x && x !== "—").join(", ") || "—",
        "Unlocked By": r.unlocked_by_name || "Admin",
        "Unlocked At": r.unlocked_at_label || "—",
        "Channel": (r.last_channel || "unlock").toUpperCase(),
        "WhatsApp Clicked": r.whatsapp_clicked_at_label || "No",
        "Call Clicked": r.call_clicked_at_label || "No",
        "Candidate Response": r.response_label || r.response_status,
        "Remark / Notes": r.response_remark || "—",
        "Response Updated By": r.response_updated_by_name || "—",
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Post_Contacted_List");
      const safeTitle = (job.title || "Job").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 25);
      XLSX.writeFile(wb, `${safeTitle}_Contacted_List_${new Date().toISOString().slice(0, 10)}.xlsx`);
      return;
    }

    if (!filtered || filtered.length === 0) {
      alert("No candidates to export.");
      return;
    }

    const rows = filtered.map((c, idx) => ({
      "S.No": idx + 1,
      "Candidate Name": c.name || "—",
      "Contact Status": c.is_unlocked ? "Unlocked" : "Locked",
      "Mobile Number": c.is_unlocked ? (c.phone || "—") : (c.masked_phone || "Locked"),
      "Email Address": c.is_unlocked ? (c.email || "—") : "Locked",
      "Response Status": c.contact_record?.response_label || (c.is_unlocked ? "Pending Response" : "Not Contacted"),
      "Response Remark": c.contact_record?.response_remark || "—",
      "City": c.city || "—",
      "Area": c.area || "—",
      "Distance": c.distance !== null ? `${c.distance} km` : "City Match",
      "Platform": c.platform === "both" ? "Both (Web & App)" : (c.platform === "app" ? "App" : "Web"),
      "Target Job Role": c.jobTitle || "—",
      "Total Experience": c.experience || "—",
      "Key Skills": Array.isArray(c.skills) ? c.skills.join(", ") : "",
      "Applied to this Post": c.is_applied ? "YES (Applied)" : "NO",
      "Registered Date": c.registeredAt || "—",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Nearby_Candidates");

    const safeTitle = (job.title || "Job").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 25);
    const fileName = `${safeTitle}_Database_${radius}KM_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  const bodyContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-purple-100 bg-gradient-to-r from-purple-50 via-white to-blue-50/40 rounded-t-2xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-600/30 shrink-0">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-extrabold text-gray-900 text-sm sm:text-base">
                Candidate Database ({radius} KM Area)
              </h3>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                {candidates.length} Available
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                {contactedStats.total || contactedList.length} Unlocked / Contacted
              </span>
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Post: <strong className="text-gray-800">{job.title}</strong> · {job.location || job.company} — Contacts stay locked per post until clicked &amp; unlocked.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl cursor-pointer transition shrink-0"
          title="Close Database"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Switch Tabs inside Job Post Database */}
      <div className="px-4 pt-3 pb-2 bg-white border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setDbTab("nearby")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              dbTab === "nearby" ? "bg-white text-purple-700 shadow-xs" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Nearby Candidates ({filtered.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setDbTab("contacted")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              dbTab === "contacted" ? "bg-white text-emerald-700 shadow-xs" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Post Contacted List ({contactedList.length})</span>
          </button>
        </div>

        {/* Excel Export Button */}
        <button
          type="button"
          onClick={handleExportExcel}
          disabled={dbTab === "nearby" ? filtered.length === 0 : filteredContacted.length === 0}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50 shrink-0"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Export {dbTab === "contacted" ? "Contacted" : "Database"} ({dbTab === "contacted" ? filteredContacted.length : filtered.length})</span>
        </button>
      </div>

      {/* Toolbar & Filters */}
      <div className="p-3.5 sm:p-4 border-b border-gray-100 bg-gray-50/70 space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              dbTab === "contacted"
                ? "Search contacted candidate name, phone, response remark..."
                : "Search by candidate name, phone, role, skills..."
            }
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        {dbTab === "nearby" ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            {/* Radius Options */}
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mr-1">Radius:</span>
              {[
                { r: 15, label: "15 KM (Exact)" },
                { r: 25, label: "25 KM" },
                { r: 50, label: "50 KM" },
                { r: 100, label: "100 KM" },
              ].map((item) => (
                <button
                  type="button"
                  key={item.r}
                  onClick={() => setRadius(item.r)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    radius === item.r
                      ? "bg-purple-600 text-white shadow-xs"
                      : "bg-white text-gray-600 border border-gray-200 hover:border-purple-300"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Platform Filter */}
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mr-1">Platform:</span>
              {[
                { id: "all", label: "All" },
                { id: "web", label: "🌐 Web" },
                { id: "app", label: "📱 App" },
                { id: "both", label: "🔄 Both" },
              ].map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setPlatform(item.id)}
                  className={`px-2 py-0.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    platform === item.id
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-white text-gray-600 border border-gray-200 hover:border-blue-300"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5 text-xs pt-1">
            {[
              { key: "all", label: `All (${contactedStats.total || contactedList.length})` },
              { key: "interested", label: `Interested (${contactedStats.interested || 0})` },
              { key: "call_back", label: `Call Back (${contactedStats.call_back || 0})` },
              { key: "not_picked", label: `Not Picked (${contactedStats.not_picked || 0})` },
              { key: "not_interested", label: `Not Interested (${contactedStats.not_interested || 0})` },
              { key: "scheduled", label: `Scheduled (${contactedStats.scheduled || 0})` },
              { key: "pending", label: `Pending (${contactedStats.pending || 0})` },
            ].map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setResponseFilter(pill.key)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition ${
                  responseFilter === pill.key
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-100"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div className={`overflow-y-auto ${isInline ? "max-h-[480px]" : "flex-1"} p-3 sm:p-4`}>
        {loading ? (
          <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-7 h-7 animate-spin text-purple-600" />
            <p className="text-xs font-semibold text-gray-600">
              Scanning candidates within {radius} KM radius of {job.location || "job location"}...
            </p>
          </div>
        ) : error ? (
          <div className="py-8 text-center text-red-500 text-xs">{error}</div>
        ) : dbTab === "contacted" ? (
          filteredContacted.length === 0 ? (
            <div className="py-12 text-center text-gray-400 bg-white rounded-xl border border-gray-100">
              <Lock className="w-8 h-8 mx-auto text-gray-300 mb-1.5" />
              <p className="font-semibold text-gray-700 text-xs">No contacts unlocked for this Job Post yet.</p>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Go to "Nearby Candidates" tab and click WhatsApp or Call to unlock &amp; record response.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto bg-white border border-gray-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-emerald-50 border-b border-emerald-200 text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Candidate &amp; Phone</th>
                    <th className="py-2.5 px-3">Unlocked By &amp; Time</th>
                    <th className="py-2.5 px-3">Channel</th>
                    <th className="py-2.5 px-3">Candidate Response</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredContacted.map((r, idx) => {
                    const key = r.candidate_uuid;
                    const draft = drafts[key] || { status: r.response_status || "pending", remark: r.response_remark || "" };
                    const isSaving = savingResponseId === key;
                    return (
                      <tr key={r.uuid} className="hover:bg-emerald-50/20">
                        <td className="py-2.5 px-3 text-gray-400 font-semibold">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <p className="font-bold text-gray-900">{r.candidate_name}</p>
                          <p className="text-[11px] font-mono font-bold text-emerald-700">{r.candidate_phone}</p>
                          <p className="text-[10px] text-gray-400">{[r.area, r.city].filter((x) => x && x !== "—").join(", ")}</p>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="font-bold text-gray-800 block">{r.unlocked_by_name}</span>
                          <span className="text-[10px] text-gray-500">{r.unlocked_at_label}</span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="flex flex-col gap-0.5 text-[10px] font-bold">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase w-fit">
                              {r.last_channel} ({r.contact_count}x)
                            </span>
                            {r.whatsapp_clicked_at_label && <span className="text-green-700">✓ WhatsApp</span>}
                            {r.call_clicked_at_label && <span className="text-blue-700">✓ Call</span>}
                          </div>
                        </td>
                        <td className="py-2 px-3 min-w-[210px]">
                          <div className="flex items-center gap-1.5">
                            <select
                              value={draft.status}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraftValue(key, "status", val);
                                handleSaveResponse(key, val, draft.remark);
                              }}
                              className="py-1 pl-2 pr-7 border border-gray-200 rounded-lg text-[11px] leading-normal font-semibold bg-white outline-none focus:ring-1 focus:ring-emerald-500"
                            >
                              {CONTACT_RESPONSE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                              ))}
                            </select>
                            <div className="relative flex-1 min-w-[110px]">
                              <input
                                type="text"
                                value={draft.remark}
                                onChange={(e) => handleRemarkChange(key, e.target.value, draft.status)}
                                onBlur={(e) => flushRemarkSave(key, draft.status, e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    flushRemarkSave(key, draft.status, e.currentTarget.value);
                                  }
                                }}
                                placeholder="Remark..."
                                className="w-full h-7 pl-2 pr-6 border border-gray-200 rounded-lg text-[11px] bg-white outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                              {(isSaving || savedNoticeId === key) && (
                                <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-600 pointer-events-none">
                                  {isSaving ? "…" : "✓"}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {r.candidate_phone && r.candidate_phone !== "—" && (
                              <>
                                <a
                                  href={buildWaUrl(r.candidate_name, r.candidate_phone)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2 py-1 bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                                >
                                  <MessageCircle className="w-3 h-3" /> WA
                                </a>
                                <a
                                  href={`tel:${r.candidate_phone}`}
                                  className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                                >
                                  <Phone className="w-3 h-3" /> Call
                                </a>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-gray-400 bg-white rounded-xl border border-gray-100">
            <Database className="w-8 h-8 mx-auto text-gray-300 mb-1.5" />
            <p className="font-semibold text-gray-700 text-xs">No candidates found within {radius} KM.</p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Try switching the radius to 25 KM or 50 KM above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto bg-white border border-gray-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-purple-50 border-b border-purple-200 text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Candidate</th>
                  <th className="py-2.5 px-3">Distance &amp; Location</th>
                  <th className="py-2.5 px-3">Role &amp; Experience</th>
                  <th className="py-2.5 px-3">Platform / Applied</th>
                  <th className="py-2.5 px-3 text-right">Direct Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((c, idx) => {
                  const candUuid = c.uuid || c.id;
                  const isUnlocked = Boolean(c.is_unlocked);
                  const isBusy = unlockingId === candUuid;
                  const draft = drafts[candUuid] || {
                    status: c.contact_record?.response_status || "pending",
                    remark: c.contact_record?.response_remark || "",
                  };

                  return (
                    <tr key={candUuid} className={`transition-colors ${isUnlocked ? "bg-emerald-50/20 hover:bg-emerald-50/40" : "hover:bg-purple-50/30"}`}>
                      <td className="py-2.5 px-3 font-semibold text-gray-400">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 text-white font-bold text-[11px] flex items-center justify-center shrink-0 shadow-xs">
                            {(c.name || "C").slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-gray-900">{c.name}</p>
                            <p className="text-[11px] text-gray-400">{c.jobTitle || "Job Seeker"}</p>
                            {isUnlocked ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 mt-0.5">
                                <Unlock className="w-2.5 h-2.5" /> {c.phone}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200 mt-0.5">
                                <Lock className="w-2.5 h-2.5 text-amber-600" /> {c.masked_phone || "Locked"}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 inline-block">
                          📍 {c.distance_text}
                        </span>
                        <span className="whitespace-normal break-words max-w-[170px] block leading-snug text-gray-700 mt-1">
                          {c.area && c.area !== "—" ? `${c.area}, ${c.city}` : c.city}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-semibold text-gray-800">{c.experience}</p>
                        {Array.isArray(c.skills) && c.skills.length > 0 && (
                          <p className="text-[11px] text-gray-500 whitespace-normal break-words max-w-[190px] mt-0.5 leading-snug" title={c.skills.join(", ")}>
                            {c.skills.slice(0, 4).join(", ")}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap space-y-1">
                        <div>
                          {c.platform === "both" ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">🔄 Both</span>
                          ) : c.platform === "app" ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">📱 App</span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">🌐 Web</span>
                          )}
                        </div>
                        <div>
                          {c.is_applied ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
                              <CheckCircle2 className="w-2.5 h-2.5 text-green-600" /> Applied
                            </span>
                          ) : (
                            <span className="text-[10px] text-gray-400">Not Applied</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {!isUnlocked ? (
                          <div className="flex items-center justify-end">
                            {c.has_phone !== false ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleUnlockAndContact(c, "unlock")}
                                className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 border border-amber-300 cursor-pointer"
                                title="Unlock WhatsApp & Call for this job post"
                              >
                                <Lock className="w-3.5 h-3.5 text-amber-600" />
                                <span>{isBusy ? "Unlocking..." : "Unlock"}</span>
                              </button>
                            ) : (
                              <span className="text-[11px] text-gray-400">No Phone</span>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-col items-end gap-1">
                            <div className="flex items-center justify-end gap-1.5">
                              {c.has_phone !== false ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleUnlockAndContact(c, "whatsapp")}
                                    className="px-2.5 py-1 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 border border-green-200 cursor-pointer"
                                    title={`Chat with ${c.name} on WhatsApp (${c.phone})`}
                                  >
                                    <MessageCircle className="w-3.5 h-3.5 text-green-600" />
                                    <span>WhatsApp</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleUnlockAndContact(c, "call")}
                                    className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 border border-blue-200 cursor-pointer"
                                    title={`Call ${c.phone}`}
                                  >
                                    <Phone className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Call</span>
                                  </button>
                                </>
                              ) : (
                                <span className="text-[11px] text-gray-400">No Phone</span>
                              )}
                            </div>

                            {/* Compact auto-save response & remark */}
                            <div className="flex items-center gap-1 w-[235px]">
                              <select
                                value={draft.status}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDraftValue(candUuid, "status", val);
                                  handleSaveResponse(candUuid, val, draft.remark);
                                }}
                                className="py-1 pl-2 pr-6 border border-gray-200 rounded-md text-[11px] leading-tight font-semibold bg-white outline-none max-w-[125px]"
                              >
                                {CONTACT_RESPONSE_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                              </select>
                              <div className="relative flex-1 min-w-0">
                                <input
                                  type="text"
                                  value={draft.remark}
                                  onChange={(e) => handleRemarkChange(candUuid, e.target.value, draft.status)}
                                  onBlur={(e) => flushRemarkSave(candUuid, draft.status, e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      flushRemarkSave(candUuid, draft.status, e.currentTarget.value);
                                    }
                                  }}
                                  placeholder="Note..."
                                  className="w-full h-6 pl-1.5 pr-4 border border-gray-200 rounded-md text-[10px] bg-white outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                                {(savingResponseId === candUuid || savedNoticeId === candUuid) && (
                                  <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px] font-bold text-emerald-600 pointer-events-none">
                                    {savingResponseId === candUuid ? "…" : "✓"}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 sm:px-6 py-2.5 border-t border-purple-100 bg-purple-50/30 flex items-center justify-between rounded-b-2xl">
        <p className="text-[11px] text-gray-500">
          {dbTab === "nearby" ? (
            <>Showing <strong>{filtered.length}</strong> candidates within {radius} KM · <strong>{contactedStats.total || contactedList.length}</strong> unlocked for this post</>
          ) : (
            <>Showing <strong>{filteredContacted.length}</strong> unlocked/contacted records for <strong>{jobInfo.title || job.title}</strong></>
          )}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1 bg-white border border-gray-200 hover:bg-gray-100 rounded-lg text-xs font-bold text-gray-700 cursor-pointer transition shadow-2xs"
        >
          Close
        </button>
      </div>
    </div>
  );

  if (isInline) {
    return (
      <div className="w-full bg-white border-2 border-purple-200 rounded-2xl shadow-sm overflow-hidden">
        {bodyContent}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-3 sm:px-4 backdrop-blur-xs">
      <div className="bg-white rounded-2xl w-full max-w-6xl shadow-2xl border border-gray-100 max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {bodyContent}
      </div>
    </div>
  );
}

function NearbyDatabaseInline({ job, onClose, initialTab = "nearby" }) {
  return <NearbyDatabaseSection job={job} onClose={onClose} isInline={true} initialTab={initialTab} />;
}

function NearbyDatabaseModal({ job, onClose, initialTab = "nearby" }) {
  return <NearbyDatabaseSection job={job} onClose={onClose} isInline={false} initialTab={initialTab} />;
}

export default function Jobs({
  jobs = [],
  teamMembers = [],
  canViewAll = false,
  scope = "your",
}) {
  const { auth, flash } = usePage().props;
  const admin = auth?.admin;
  const canManage = admin?.role === "super_admin" || admin?.role === "admin";
  const permissions = admin?.permissions || [];
  const can = (permission) => admin?.role === "super_admin" || permissions.includes(permission);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedJob, setSelectedJob] = useState(null);
  const detailContentRef = useRef(null);
  const { url: currentPageUrl } = usePage();
  const lastDeepLinkRef = useRef("");

  // Auto-open the exact job from notification deep link (?job=uuid)
  useEffect(() => {
    if (typeof window === "undefined" || !Array.isArray(jobs) || jobs.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get("job");
    const linkKey = `${currentPageUrl}::${window.location.search}`;
    if (targetId && lastDeepLinkRef.current !== linkKey) {
      const matched = jobs.find(
        (j) => j.uuid === targetId || String(j.id) === String(targetId)
      );
      if (matched) {
        lastDeepLinkRef.current = linkKey;
        setStatusFilter("all");
        setSelectedJob(matched);
      }
    }
  }, [currentPageUrl, jobs]);

  // Immediate reload on incoming Admin notifications
  useEffect(() => {
    const onLiveSync = (e) => {
      const detail = e?.detail;
      if (!detail || detail.scope !== "admin") return;
      if (Array.isArray(detail.notifications) && detail.notifications.length > 0) {
        if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
        router.reload({
          only: ["jobs"],
          preserveScroll: true,
          preserveState: true,
        });
      }
    };
    window.addEventListener("ats:live-sync", onLiveSync);
    return () => window.removeEventListener("ats:live-sync", onLiveSync);
  }, []);
  const [databaseModalJob, setDatabaseModalJob] = useState(null);
  const [databaseModalTab, setDatabaseModalTab] = useState("nearby");
  const [expandedDbJobUuid, setExpandedDbJobUuid] = useState(null);
  const [remarkModal, setRemarkModal] = useState(null);
  const [remark, setRemark] = useState("");
  const [assigningJob, setAssigningJob] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const isJobAssignedToCurrent = (job) => {
    if (!job || !admin) return false;
    return Boolean(
      admin.uuid && job.assigned_team_member_uuid && String(job.assigned_team_member_uuid) === String(admin.uuid)
    );
  };
  const isAssignedToCurrent = selectedJob && isJobAssignedToCurrent(selectedJob);
  const canModerateJob = canManage || isAssignedToCurrent;

  // Keep selectedJob in sync with updated jobs prop
  useEffect(() => {
    if (selectedJob?.uuid && Array.isArray(jobs)) {
      const updated = jobs.find((j) => j.uuid === selectedJob.uuid);
      if (updated) {
        setSelectedJob(updated);
      }
    }
  }, [jobs]);

  // Real-time live jobs auto-refresh every 15s without losing scroll/state
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      router.reload({
        only: ["jobs"],
        preserveScroll: true,
        preserveState: true,
      });
    }, 15000);

    return () => clearInterval(timer);
  }, []);

  // Handle Escape key to close in-page side view
  useEffect(() => {
    if (selectedJob) {
      const handleKeyDown = (e) => {
        if (e.key === "Escape") setSelectedJob(null);
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [selectedJob]);

  // Auto-scroll detail panel and selected job card smoothly into view front & center
  useEffect(() => {
    if (selectedJob && typeof window !== "undefined") {
      if (detailContentRef.current) {
        detailContentRef.current.scrollTop = 0;
      }
      requestAnimationFrame(() => {
        const el = document.getElementById("admin-job-detail-panel");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
      const timer = setTimeout(() => {
        const cardEl = document.getElementById(`admin-job-card-${selectedJob.uuid}`);
        if (cardEl) {
          cardEl.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        }
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [selectedJob?.uuid]);

  const updateStatus = (uuid, status, remarkReason = null) => {
    setIsProcessing(true);
    router.post(
      route("admin.jobs.update-status", uuid),
      { status, remark: remarkReason },
      {
        preserveScroll: true,
        onSuccess: () => {
          setSelectedJob((prev) => (prev?.uuid === uuid ? { ...prev, status, remark: remarkReason } : prev));
          setRemarkModal(null);
          setRemark("");
        },
        onFinish: () => setIsProcessing(false),
      }
    );
  };

  const doAssignTM = (jobUuid, teamMemberUuid) => {
    setIsProcessing(true);
    router.post(
      route("admin.jobs.assign-team", jobUuid),
      { team_member_uuid: teamMemberUuid },
      {
        preserveScroll: true,
        onSuccess: () => {
          const tm = teamMembers.find(
            (m) => String(m.uuid) === String(teamMemberUuid) || String(m.id) === String(teamMemberUuid)
          );
          const memberName = tm?.name || null;
          const memberKey = tm ? String(tm.uuid || tm.id) : null;

          setSelectedJob((prev) =>
            prev?.uuid === jobUuid
              ? {
                  ...prev,
                  assigned_team_member_uuid: memberKey,
                  assigned_team_member_id: tm?.id || null,
                  assigned_team_member_name: memberName,
                }
              : prev
          );
          setAssigningJob(null);
        },
        onFinish: () => setIsProcessing(false),
      }
    );
  };

  const filtered = Array.isArray(jobs) ? jobs.filter((j) => {
    const q = search.toLowerCase();
    const matchQuery = !search || (j.title || "").toLowerCase().includes(q) || (j.company || "").toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || j.status === statusFilter;
    return matchQuery && matchStatus;
  }) : [];

  const counts = { all: Array.isArray(jobs) ? jobs.length : 0 };
  Object.keys(STATUS_CONFIG).forEach((s) => {
    counts[s] = Array.isArray(jobs) ? jobs.filter((j) => j.status === s).length : 0;
  });

  return (
    <>
      <Head title="Job Posts & Moderation - ATS TECHNOLOGY PVT LTD Admin" />

      <div className="p-3.5 sm:p-5 lg:p-6 pb-32">
        {flash?.success && (
          <div className="mb-5 flex items-center gap-2 bg-gray-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 text-green-400" /> {flash.success}
          </div>
        )}

        {remarkModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-3 sm:px-4 backdrop-blur-xs">
            <div className="bg-white rounded-2xl p-5 sm:p-6 w-full max-w-sm shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
              <h3 className="font-bold text-gray-900 mb-1">
                {remarkModal.newStatus === "rejected" ? "Reject Job Post" : remarkModal.newStatus === "hold" ? "Put on Hold" : "Update Status"}
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                Reason for <strong>{remarkModal.job?.title}</strong>
              </p>
              <textarea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                rows={3}
                placeholder="Enter reason or remarks..."
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm resize-none focus:ring-2 focus:ring-blue-500 outline-none mb-4"
                autoFocus
              />
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setRemarkModal(null);
                    setRemark("");
                  }}
                  className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => updateStatus(remarkModal.job.uuid, remarkModal.newStatus, remark)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold text-white shadow-md cursor-pointer disabled:opacity-60 ${
                    remarkModal.newStatus === "rejected" ? "bg-red-600 hover:bg-red-700" : "bg-orange-500 hover:bg-orange-600"
                  }`}
                >
                  {isProcessing ? "Updating..." : "Confirm"}
                </button>
              </div>
            </div>
          </div>
        )}

        {assigningJob && (
          <AssignTMModal
            job={assigningJob}
            teamMembers={teamMembers}
            processing={isProcessing}
            onClose={() => setAssigningJob(null)}
            onAssign={(tmUuid) => doAssignTM(assigningJob.uuid, tmUuid)}
          />
        )}

        {databaseModalJob && (
          <NearbyDatabaseModal
            job={databaseModalJob}
            initialTab={databaseModalTab}
            onClose={() => {
              setDatabaseModalJob(null);
              setDatabaseModalTab("nearby");
            }}
          />
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-extrabold text-gray-900">Job Posts</h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold shadow-2xs">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                </span>
                <span>Real-Time Sync</span>
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              {jobs.length} total · {counts.pending || 0} pending review
            </p>
          </div>
          {can("create_jobs") && (
            <Link
              href={route("admin.jobs.create")}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-600/30 transition cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" /> Post Job
            </Link>
          )}
        </div>

        {/* All vs Your Scope Tab (Visible when canViewAll is true) */}
        {canViewAll && (
          <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl w-fit mb-5">
            <button
              type="button"
              onClick={() =>
                router.get(
                  route("admin.jobs.index"),
                  { scope: "all" },
                  { preserveState: true, preserveScroll: true }
                )
              }
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                scope === "all"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              All Jobs
            </button>
            <button
              type="button"
              onClick={() =>
                router.get(
                  route("admin.jobs.index"),
                  { scope: "your" },
                  { preserveState: true, preserveScroll: true }
                )
              }
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                scope === "your"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              Your Jobs
            </button>
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto pb-1 mb-4">
          {[["all", "All"], ...Object.entries(STATUS_CONFIG).map(([k, v]) => [k, v.label])].map(([key, label]) => (
            <button
              type="button"
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`shrink-0 px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                statusFilter === key ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
              }`}
            >
              {label} <span className="ml-1 opacity-60">({counts[key] || 0})</span>
            </button>
          ))}
        </div>

        <div className="relative mb-5 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by job title or company…"
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none shadow-2xs"
          />
        </div>

        <div className="flex flex-col lg:flex-row gap-5 items-start">
          {/* Jobs List (Left Side - Independent Scroll in View Mode) */}
          <div
            className={`w-full ${
              selectedJob
                ? "lg:w-1/2 xl:w-7/12 overflow-y-auto h-[calc(100vh-8rem)] max-h-[calc(100vh-8rem)] pr-2 [scrollbar-width:thin]"
                : "w-full"
            } space-y-3 transition-all duration-300 ease-out`}
          >
          {filtered.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
              <Briefcase className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500 font-medium">No jobs found</p>
            </div>
          ) : (
            filtered.map((job) => (
              <div
                key={job.uuid}
                id={`admin-job-card-${job.uuid}`}
                onClick={() => setSelectedJob(job)}
                className={`bg-white border rounded-2xl p-4 cursor-pointer hover:shadow-md transition-all overflow-hidden break-words min-w-0 ${
                  selectedJob?.uuid === job.uuid ? "border-blue-600 ring-2 ring-blue-500/50 bg-blue-50/40 shadow-md shadow-blue-500/10" : "border-gray-100 hover:border-blue-200"
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2 flex-wrap sm:flex-nowrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-bold text-gray-900 text-base leading-snug whitespace-normal break-words">{job.title}</h3>
                      {job.is_hot && <Flame className="w-3.5 h-3.5 text-orange-500" title="Hot Job" />}
                      <StatusBadge status={job.status} />
                      {(job.is_deleted || job.is_expired) && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Expired
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2.5 sm:gap-3 text-xs text-gray-500 items-center">
                      <span className="flex items-center gap-1 min-w-0">
                        <Briefcase className="w-3 h-3 text-gray-400 shrink-0" />
                        <span className="whitespace-normal break-words max-w-[200px]">{job.company}</span>
                      </span>
                      <span className="flex items-center gap-1 min-w-0">
                        <MapPin className="w-3 h-3 text-gray-400 shrink-0" />
                        <span className="whitespace-normal break-words max-w-[200px]">{job.location}</span>
                      </span>
                      <Link
                        href={route("admin.applications.index", { job_id: job.uuid })}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-800 hover:underline font-semibold whitespace-nowrap"
                        title="Click to view applicants"
                      >
                        <Users className="w-3 h-3 text-blue-500 shrink-0" />
                        {job.applicants ?? 0} applicants
                      </Link>
                      <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 whitespace-nowrap">
                        {job.salary}
                      </span>
                      <span className="font-medium text-gray-700">Posted by {job.posted_by || "System"}</span>
                      {job.work_mode && job.work_mode !== job.type && (
                        <span className="bg-gray-100 px-1.5 py-0.5 rounded text-[11px] whitespace-nowrap">{job.work_mode}</span>
                      )}
                    </div>
                  </div>

                  {(canManage || isJobAssignedToCurrent(job)) && (
                    <div className="flex gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {can("approve_jobs") && job.status !== "approved" && job.status !== "active" && (
                        <button
                          type="button"
                          onClick={() => updateStatus(job.uuid, "approved")}
                          className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-green-50 text-green-700 hover:bg-green-100 font-medium cursor-pointer transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Approve</span>
                        </button>
                      )}
                      {can("reject_jobs") && job.status !== "rejected" && (
                        <button
                          type="button"
                          onClick={() => {
                            setRemarkModal({ job, newStatus: "rejected" });
                            setRemark("");
                          }}
                          className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium cursor-pointer transition"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Reject</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {job.assigned_team_member_name ? (
                  <div className="flex items-center justify-between gap-2 mt-2">
                    <div className="flex items-center gap-1.5 text-xs text-blue-700 bg-blue-50 border border-blue-100 rounded-xl px-2.5 py-1.5 w-fit">
                      <Users className="w-3 h-3 text-blue-600" /> Managed by <strong className="font-semibold">{job.assigned_team_member_name}</strong>
                    </div>
                    {canManage && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAssigningJob(job);
                        }}
                        className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer underline ml-auto"
                      >
                        Re-assign
                      </button>
                    )}
                  </div>
                ) : (
                  canManage && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAssigningJob(job);
                        }}
                        className="text-[11px] text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg px-2.5 py-1 font-medium cursor-pointer inline-flex items-center gap-1"
                      >
                        <Users className="w-3 h-3 text-amber-600" /> Unassigned · Click to Assign
                      </button>
                    </div>
                  )
                )}

                <div className="flex items-center justify-between text-xs text-gray-500 mt-3 pt-2.5 border-t border-gray-100 flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap text-gray-400">
                    <p>
                      Posted {job.posted_at} · {job.type}
                      {job.work_mode && job.work_mode !== job.type && ` · ${job.work_mode}`}
                      · {job.exp} · {job.openings} opening{job.openings > 1 ? "s" : ""}
                    </p>
                    {job.posted_by && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 text-white font-bold text-[11px] shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        Posted by: {job.posted_by}
                      </span>
                    )}
                  </div>

                  {/* Database Button at the Bottom of Post with Total Count */}
                  <div className="inline-flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedDbJobUuid((prev) => (prev === job.uuid ? null : job.uuid));
                      }}
                      className={`inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-xl font-bold cursor-pointer transition shadow-2xs ${
                        expandedDbJobUuid === job.uuid
                          ? "bg-purple-600 text-white shadow-sm ring-2 ring-purple-300"
                          : "bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200"
                      }`}
                      title="View candidate database within 15 KM of this job"
                    >
                      <Database className={`w-3.5 h-3.5 ${expandedDbJobUuid === job.uuid ? "text-white" : "text-purple-600"}`} />
                      <span>{expandedDbJobUuid === job.uuid ? "Close Database" : "Database"}</span>
                      <span
                        className={`text-[11px] px-2 py-0.2 rounded-full font-extrabold ${
                          expandedDbJobUuid === job.uuid
                            ? "bg-white text-purple-700"
                            : "bg-purple-600 text-white"
                        }`}
                        title="Total candidates in 15 KM radius"
                      >
                        {job.nearby_candidates_count ?? 0}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDatabaseModalTab("contacted");
                        setDatabaseModalJob(job);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl font-bold cursor-pointer transition shadow-2xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200"
                      title="View unlocked & contacted candidates list with saved responses for this post"
                    >
                      <ClipboardList className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Contacted</span>
                      <span className="text-[11px] px-2 py-0.2 rounded-full font-extrabold bg-emerald-600 text-white">
                        {job.contacted_candidates_count ?? 0}
                      </span>
                    </button>
                  </div>
                </div>

                {/* 15 KM Candidate Database (Inline at bottom of post) */}
                {expandedDbJobUuid === job.uuid && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-3.5 pt-3.5 border-t-2 border-purple-200 animate-in fade-in slide-in-from-top-2 duration-200"
                  >
                    <NearbyDatabaseInline
                      job={job}
                      onClose={() => setExpandedDbJobUuid(null)}
                    />
                  </div>
                )}
              </div>
            ))
          )}
        </div>

          {/* In-Page Side View for Job Details (Independent Smooth Scroll & Distinct Contrast Header) */}
          {selectedJob && (
            <div
              id="admin-job-detail-panel"
              className="w-full lg:w-1/2 xl:w-5/12 bg-white border-2 border-blue-400/80 rounded-3xl shadow-2xl shadow-blue-950/20 flex flex-col lg:sticky lg:top-3 h-[calc(100vh-8rem)] max-h-[calc(100vh-8rem)] z-20 overflow-hidden animate-in fade-in slide-in-from-right-4 duration-300 ease-out relative"
            >
              {/* Header with High-Contrast Navy/Blue Gradient */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white shrink-0 z-10">
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-white text-base truncate">{selectedJob.title}</h3>
                      {selectedJob.is_hot && <Flame className="w-4 h-4 text-orange-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-cyan-300 font-medium">{selectedJob.company || "ATS Client"} • Job Inspection</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setDatabaseModalTab("nearby");
                      setDatabaseModalJob(selectedJob);
                    }}
                    className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl bg-purple-500/20 text-purple-200 hover:bg-purple-500/30 border border-purple-400/30 font-bold cursor-pointer transition shadow-2xs"
                    title="View candidate database within 15 KM of this job"
                  >
                    <Database className="w-3.5 h-3.5 text-purple-300" />
                    <span className="hidden sm:inline">Database</span>
                    <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-purple-500 text-white font-extrabold">
                      {selectedJob.nearby_candidates_count ?? 0}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDatabaseModalTab("contacted");
                      setDatabaseModalJob(selectedJob);
                    }}
                    className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30 border border-emerald-400/30 font-bold cursor-pointer transition shadow-2xs"
                    title="View unlocked & contacted candidates list for this post"
                  >
                    <ClipboardList className="w-3.5 h-3.5 text-emerald-300" />
                    <span className="hidden sm:inline">Contacted</span>
                    <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-emerald-500 text-white font-extrabold">
                      {selectedJob.contacted_candidates_count ?? 0}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedJob(null)}
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl cursor-pointer transition shrink-0"
                    title="Close (Esc)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Independent Scrollable Content Area */}
              <div ref={detailContentRef} className="p-5 sm:p-6 space-y-4 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge status={selectedJob.status} />
                    {(selectedJob.is_deleted || selectedJob.is_expired) && (
                      <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full font-bold">
                        Expired (Hidden from Candidates)
                      </span>
                    )}
                    <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">
                      {selectedJob.type}
                    </span>
                    {selectedJob.work_mode && selectedJob.work_mode !== selectedJob.type && (
                      <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">
                        {selectedJob.work_mode}
                      </span>
                    )}
                    <span className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-medium">
                      {selectedJob.category}
                    </span>
                  </div>

                  {/* Offered Salary & Payout Badge */}
                  <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
                          Offered Salary ({selectedJob.salary_type ? selectedJob.salary_type.toUpperCase() : "MONTHLY"})
                        </span>
                        <p className="text-xl font-extrabold text-emerald-900 mt-0.5">
                          {selectedJob.salary || "Not Disclosed"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {selectedJob.salary_type && (
                          <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-emerald-100 text-emerald-800 capitalize border border-emerald-200">
                            {selectedJob.salary_type}
                          </span>
                        )}
                        {selectedJob.bonus_offered === "yes" && (
                          <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            + Bonus Offered
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {[
                      { label: "Company", val: selectedJob.company },
                      { label: "Location", val: selectedJob.location },
                      { label: "Experience", val: selectedJob.exp },
                      { label: "Age Limit", val: (selectedJob.min_age || selectedJob.max_age) ? `${selectedJob.min_age || 18} - ${selectedJob.max_age || 60} Years` : "Any Age" },
                      { label: "Openings", val: selectedJob.openings },
                      { label: "Applicants", val: selectedJob.applicants ?? 0, isApplicants: true },
                      { label: "Posted By", val: selectedJob.posted_by, isPostedBy: true },
                      { label: "Posted On", val: selectedJob.posted_at },
                      ...(selectedJob.deadline ? [{ label: "Deadline", val: selectedJob.deadline }] : []),
                    ].map((r) => (
                      <div key={r.label}>
                        <p className="text-xs text-gray-400 font-medium mb-0.5">{r.label}</p>
                        {r.isPostedBy ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 text-white font-bold text-xs shadow-sm shadow-indigo-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                            {r.val || "System"}
                          </span>
                        ) : r.isApplicants ? (
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-gray-900">{r.val || 0}</p>
                            <Link
                              href={route("admin.applications.index", { job_id: selectedJob.uuid })}
                              className="text-[11px] px-2 py-0.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-md font-semibold inline-flex items-center gap-1 transition"
                              title="View all applications for this job"
                            >
                              <Users className="w-3 h-3" /> View All
                            </Link>
                          </div>
                        ) : (
                          <p className="font-semibold text-gray-900">{r.val || "—"}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/40">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Team Assignment</p>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => setAssigningJob(selectedJob)}
                          className="text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer flex items-center gap-1"
                        >
                          {selectedJob.assigned_team_member_name ? "Re-assign" : "Assign"}
                        </button>
                      )}
                    </div>
                    {selectedJob.assigned_team_member_name ? (
                      <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-xl border border-blue-100 shadow-xs">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-xs">
                            {selectedJob.assigned_team_member_name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900">{selectedJob.assigned_team_member_name}</p>
                            <p className="text-xs text-gray-400">Manages all applications for this job</p>
                          </div>
                        </div>
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => setAssigningJob(selectedJob)}
                            className="text-xs px-2.5 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 font-semibold rounded-lg transition cursor-pointer"
                          >
                            Re-assign
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-gray-400">Not assigned · Admin handles applications directly</p>
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => setAssigningJob(selectedJob)}
                            className="text-xs px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-xs transition cursor-pointer"
                          >
                            Assign
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Work Schedule & Interview */}
                  {(selectedJob.shift_timing || selectedJob.working_days || selectedJob.interview_details) && (
                    <div className="border border-gray-100 rounded-xl p-3.5 bg-gray-50/60 space-y-2 text-xs">
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                        Work Schedule & Interview
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedJob.working_days && (
                          <div className="p-2 rounded-lg bg-white border border-gray-100">
                            <span className="text-gray-400 block text-[10px] uppercase font-bold">Working Days</span>
                            <span className="font-semibold text-gray-800">{selectedJob.working_days}</span>
                          </div>
                        )}
                        {selectedJob.shift_timing && (
                          <div className="p-2 rounded-lg bg-white border border-gray-100">
                            <span className="text-gray-400 block text-[10px] uppercase font-bold">Shift Timings</span>
                            <span className="font-semibold text-gray-800">{selectedJob.shift_timing}</span>
                          </div>
                        )}
                        {selectedJob.interview_details && (
                          <div className="p-2 rounded-lg bg-white border border-gray-100 col-span-full">
                            <span className="text-gray-400 block text-[10px] uppercase font-bold">Interview Schedule / Info</span>
                            <span className="font-semibold text-gray-800">{selectedJob.interview_details}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Description</p>
                    <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                      {selectedJob.desc}
                    </p>
                  </div>

                  {selectedJob.responsibilities && selectedJob.responsibilities.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Responsibilities</p>
                      <ul className="space-y-1">
                        {selectedJob.responsibilities.map((r, i) => (
                          <li key={i} className="text-sm text-gray-600 flex gap-2">
                            <span className="text-blue-400">•</span>{r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedJob.requirements && selectedJob.requirements.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Requirements & Education</p>
                      <ul className="space-y-1">
                        {selectedJob.requirements.map((r, i) => (
                          <li key={i} className="text-sm text-gray-600 flex gap-2">
                            <span className="text-green-400">✓</span>{r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedJob.benefits && selectedJob.benefits.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Benefits</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedJob.benefits.map((b, i) => (
                          <span key={i} className="text-xs bg-green-50 text-green-700 border border-green-100 px-2.5 py-1 rounded-xl">
                            {b}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedJob.skills && selectedJob.skills.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Required Skills</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedJob.skills.map((s) => (
                          <span key={s} className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Languages */}
                  {selectedJob.languages && selectedJob.languages.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Required Languages</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedJob.languages.map((lang, i) => (
                          <span key={i} className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-1 rounded-xl font-medium">
                            🗣️ {lang}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Required Assets / Documents */}
                  {selectedJob.assets && selectedJob.assets.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Mandatory Assets / Documents</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedJob.assets.map((asset, i) => (
                          <span key={i} className="text-xs bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-xl font-medium">
                            📦 {asset}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Certifications */}
                  {selectedJob.certifications && selectedJob.certifications.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Required Certifications</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedJob.certifications.map((cert, i) => (
                          <span key={i} className="text-xs bg-teal-50 text-teal-800 border border-teal-200 px-2.5 py-1 rounded-xl font-medium">
                            📜 {cert}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Preferred Industries */}
                  {selectedJob.preferred_industries && selectedJob.preferred_industries.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Preferred Industries</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedJob.preferred_industries.map((ind, i) => (
                          <span key={i} className="text-xs bg-purple-50 text-purple-800 border border-purple-200 px-2.5 py-1 rounded-xl font-medium">
                            🏢 {ind}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recruiter / Contact Details & Company Address */}
                  {(selectedJob.contact_person || selectedJob.contact_phone || selectedJob.contact_email || selectedJob.company_address) && (
                    <div className="border border-gray-100 rounded-xl p-3.5 bg-gray-50/60 space-y-2 text-xs">
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                        Recruiter & Company Contact
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedJob.contact_person && (
                          <div className="p-2 rounded-lg bg-white border border-gray-100">
                            <span className="text-gray-400 block text-[10px] uppercase font-bold">Contact Person</span>
                            <span className="font-semibold text-gray-800">{selectedJob.contact_person}</span>
                          </div>
                        )}
                        {selectedJob.contact_phone && (
                          <div className="p-2 rounded-lg bg-white border border-gray-100">
                            <span className="text-gray-400 block text-[10px] uppercase font-bold">Phone Number</span>
                            <a href={`tel:${selectedJob.contact_phone}`} className="font-semibold text-blue-600 hover:underline">{selectedJob.contact_phone}</a>
                          </div>
                        )}
                        {selectedJob.contact_email && (
                          <div className="p-2 rounded-lg bg-white border border-gray-100 col-span-full">
                            <span className="text-gray-400 block text-[10px] uppercase font-bold">Email Address</span>
                            <a href={`mailto:${selectedJob.contact_email}`} className="font-semibold text-blue-600 hover:underline">{selectedJob.contact_email}</a>
                          </div>
                        )}
                        {selectedJob.company_address && (
                          <div className="p-2 rounded-lg bg-white border border-gray-100 col-span-full">
                            <span className="text-gray-400 block text-[10px] uppercase font-bold">Interview / Office Address</span>
                            <span className="text-gray-700">{selectedJob.company_address}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {selectedJob.remark && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3">
                      <p className="text-xs font-semibold text-yellow-700 mb-1">Remarks / Note</p>
                      <p className="text-sm text-yellow-800">{selectedJob.remark}</p>
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="p-4 border-t border-gray-100 flex flex-wrap gap-2 shrink-0 bg-gray-50/90 backdrop-blur-xs z-10">
                  <button
                    type="button"
                    onClick={() => {
                      setDatabaseModalTab("nearby");
                      setDatabaseModalJob(selectedJob);
                    }}
                    className="flex items-center justify-center gap-2 py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-bold cursor-pointer transition shadow-xs"
                    title="View candidate database within 15 KM of this job"
                  >
                    <Database className="w-4 h-4" />
                    <span>Candidate Database (15 KM)</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-white text-purple-700 font-extrabold shadow-2xs">
                      {selectedJob.nearby_candidates_count ?? 0}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDatabaseModalTab("contacted");
                      setDatabaseModalJob(selectedJob);
                    }}
                    className="flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold cursor-pointer transition shadow-xs"
                    title="View unlocked & contacted candidates list for this post"
                  >
                    <ClipboardList className="w-4 h-4" />
                    <span>Post Contacted List</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-white text-emerald-700 font-extrabold shadow-2xs">
                      {selectedJob.contacted_candidates_count ?? 0}
                    </span>
                  </button>

                  {canModerateJob && (
                    <>
                      {can("approve_jobs") && selectedJob.status !== "approved" && selectedJob.status !== "active" && (
                        <button
                          type="button"
                          onClick={() => updateStatus(selectedJob.uuid, "approved")}
                          className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-bold cursor-pointer transition"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Approve
                        </button>
                      )}
                      {can("reject_jobs") && selectedJob.status !== "rejected" && (
                        <button
                          title="Reject"
                          type="button"
                          onClick={() => {
                            setRemarkModal({ job: selectedJob, newStatus: "rejected" });
                            setRemark("");
                          }}
                          className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-bold cursor-pointer transition"
                        >
                          <XCircle className="w-4 h-4" /> Reject
                        </button>
                      )}
                      {can("hold_jobs") && selectedJob.status !== "hold" && (
                        <button
                          title="Hold"
                          type="button"
                          onClick={() => {
                            setRemarkModal({ job: selectedJob, newStatus: "hold" });
                            setRemark("");
                          }}
                          className="flex items-center gap-1.5 py-2.5 px-4 border-2 border-orange-400 text-orange-600 rounded-xl text-sm font-bold hover:bg-orange-50 cursor-pointer transition"
                        >
                          <Clock className="w-4 h-4" /> Hold
                        </button>
                      )}
                      {can("deactivate_jobs") && (selectedJob.status === "deactivated" ? (
                        <button
                          title="Activate"
                          type="button"
                          onClick={() => updateStatus(selectedJob.uuid, "active")}
                          className="flex items-center gap-1.5 py-2.5 px-4 border-2 border-blue-400 text-blue-600 rounded-xl text-sm font-bold hover:bg-blue-50 cursor-pointer transition"
                        >
                          <Eye className="w-4 h-4" /> Activate
                        </button>
                      ) : (
                        <button
                          title="Deactivate"
                          type="button"
                          onClick={() => updateStatus(selectedJob.uuid, "deactivated")}
                          className="flex items-center gap-1.5 py-2.5 px-4 border-2 border-gray-300 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-100 cursor-pointer transition"
                        >
                          <EyeOff className="w-4 h-4" /> Deactivate
                        </button>
                      ))}
                      {can("deactivate_jobs") && (
                        <button
                          title="Delete / Close Job Post"
                          type="button"
                          onClick={() => {
                            if (window.confirm("Are you sure you want to delete/close this job post? Applied candidates will see 'Job Closed' and all application history will be preserved.")) {
                              router.delete(route("admin.jobs.destroy", selectedJob.uuid));
                            }
                          }}
                          className="flex items-center gap-1.5 py-2.5 px-3.5 border-2 border-red-300 text-red-600 rounded-xl text-sm font-bold hover:bg-red-50 cursor-pointer transition"
                        >
                          <Trash2 className="w-4 h-4" /> Delete
                        </button>
                      )}
                    </>
                  )}
                </div>

              {/* Floating Bottom-Center Scroll Indicator Button */}
              <ViewScrollIndicator containerRef={detailContentRef} bottomOffsetClass="bottom-16" />
            </div>
          )}
        </div>
      </div>
    </>
  );
}

Jobs.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;