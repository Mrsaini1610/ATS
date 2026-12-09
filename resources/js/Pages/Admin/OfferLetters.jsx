import React, { useState, useEffect, useMemo, useRef } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import { Head, usePage, router, Link } from "@inertiajs/react";
import {
  FileCheck2,
  CheckCircle2,
  XCircle,
  Clock,
  Link2,
  Copy,
  Check,
  Send,
  Mail,
  MessageCircle,
  FileText,
  Download,
  ExternalLink,
  Search,
  Lock,
  Unlock,
  Briefcase,
  Building2,
  MapPin,
  UserCheck,
  AlertCircle,
  X,
  Plus,
  RefreshCw,
} from "lucide-react";

const toWANum = (phone) => {
  const digits = (phone || "").replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
};

const waUrl = (phone, msg) =>
  `https://wa.me/${toWANum(phone)}?text=${encodeURIComponent(msg)}`;

function JobOfferModal({ app, onClose }) {
  const defaults = app.offerDefaults || {};
  const [designation, setDesignation] = useState(
    app.offerDesignation || defaults.designation || app.jobTitle || ""
  );
  const [salary, setSalary] = useState(
    app.offerSalaryPackage || defaults.salary || ""
  );
  const [joiningDate, setJoiningDate] = useState(
    app.offerJoiningDate || defaults.joiningDate || ""
  );
  const [workLocation, setWorkLocation] = useState(
    app.offerWorkLocation || defaults.workLocation || app.jobLocation || ""
  );
  const [workingDays, setWorkingDays] = useState(
    defaults.workingDays || app.workingDays || "Mon - Sat"
  );
  const [shiftTiming, setShiftTiming] = useState(
    defaults.shiftTiming || app.shiftTiming || "9:30 AM - 6:30 PM"
  );
  const [facilities, setFacilities] = useState(
    Array.isArray(app.offerFacilities) && app.offerFacilities.length > 0
      ? app.offerFacilities
      : Array.isArray(defaults.facilities)
      ? defaults.facilities
      : []
  );
  const [customPerk, setCustomPerk] = useState("");
  const [terms, setTerms] = useState(
    app.offerTerms || defaults.terms || ""
  );
  const [sendEmail, setSendEmail] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");

  const COMMON_PERKS = [
    "Health Insurance (Mediclaim)",
    "Provident Fund (PF) & ESI",
    "Annual Performance Bonus",
    "Paid Leaves (CL/SL/PL)",
    "Laptop / Workstation",
    "Travel / Cab Allowance",
    "Free Meals / Snacks",
    "Flexible Work Timings",
  ];

  const togglePerk = (perk) => {
    setFacilities((prev) =>
      prev.includes(perk) ? prev.filter((p) => p !== perk) : [...prev, perk]
    );
  };

  const addPerk = (e) => {
    e.preventDefault();
    if (customPerk.trim() && !facilities.includes(customPerk.trim())) {
      setFacilities((prev) => [...prev, customPerk.trim()]);
      setCustomPerk("");
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!designation.trim() || !salary.trim() || !joiningDate || !workLocation.trim()) {
      setErr("Designation, Salary, Joining Date, and Work Location are required.");
      return;
    }
    setErr("");
    setSubmitting(true);

    router.post(
      route("admin.offer-letters.generate", app.uuid),
      {
        designation,
        salary,
        joining_date: joiningDate,
        work_location: workLocation,
        working_days: workingDays,
        shift_timing: shiftTiming,
        facilities,
        terms,
        send_email: sendEmail,
      },
      {
        preserveScroll: true,
        onSuccess: () => {
          setSubmitting(false);
          onClose();
        },
        onError: () => {
          setSubmitting(false);
          setErr("Failed to generate offer letter. Please verify all fields.");
        },
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-xs">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl max-h-[92vh] overflow-y-auto border border-gray-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-emerald-50 to-teal-50 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-base">
                Create Job-Dependent Offer Letter
              </h3>
              <p className="text-xs text-gray-500">
                {app.userName} • {app.jobTitle} ({app.company})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:bg-gray-200/70 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-3.5 text-xs text-blue-900">
            <strong>Job-Linked Defaults Loaded:</strong> Compensation, perks, shift timing, working days, and terms are automatically pulled from the job post <strong>{app.jobTitle}</strong>. You can fine-tune before generating the PDF.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Job Title / Designation *
              </label>
              <input
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Offered Salary / Package *
              </label>
              <input
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                placeholder="e.g. ₹25,000 per month or ₹4.5 LPA"
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Date of Joining *
              </label>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Work Location *
              </label>
              <input
                value={workLocation}
                onChange={(e) => setWorkLocation(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Working Days
              </label>
              <input
                value={workingDays}
                onChange={(e) => setWorkingDays(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Shift Timing
              </label>
              <input
                value={shiftTiming}
                onChange={(e) => setShiftTiming(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>

          {/* Perks */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-2">
              Job Perks &amp; Facilities
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {COMMON_PERKS.map((perk) => (
                <button
                  type="button"
                  key={perk}
                  onClick={() => togglePerk(perk)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer transition ${
                    facilities.includes(perk)
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  {facilities.includes(perk) ? "✓ " : "+ "}
                  {perk}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={customPerk}
                onChange={(e) => setCustomPerk(e.target.value)}
                placeholder="Add custom perk (e.g. Incentive + Fuel Allowance)"
                className="flex-1 px-3 py-1.5 border border-gray-200 rounded-xl text-xs outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={addPerk}
                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          {/* Terms */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Job-Specific Terms &amp; Conditions
            </label>
            <textarea
              rows={4}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(e) => setSendEmail(e.target.checked)}
              className="rounded border-gray-300 text-emerald-600"
            />
            <span>
              Generate PDF &amp; immediately send Offer Letter via Email to{" "}
              <strong className="text-blue-700">{app.userEmail || "candidate"}</strong>
            </span>
          </label>

          {err && (
            <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {err}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>
                {submitting
                  ? "Generating PDF..."
                  : sendEmail
                  ? "Generate PDF & Send Mail"
                  : "Generate Offer PDF"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function OfferLetters({
  applications = [],
  canViewAll = false,
  scope = "your",
}) {
  const [stageTab, setStageTab] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("latest"); // latest | scheduler_asc | company_asc
  const [selected, setSelected] = useState(applications[0] || null);
  const [copiedId, setCopiedId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null); // { appUuid, docUuid, label }
  const [rejectReason, setRejectReason] = useState("");
  const [offerModalApp, setOfferModalApp] = useState(null);
  const { url } = usePage();
  const lastDeepLinkRef = useRef("");
  const offerDetailRef = useRef(null);

  useEffect(() => {
    if (selected && typeof window !== "undefined") {
      if (offerDetailRef.current) {
        offerDetailRef.current.scrollTop = 0;
      }
      requestAnimationFrame(() => {
        const panel = document.getElementById("admin-offer-detail-panel");
        const split = document.getElementById("admin-offers-split-view");
        if (window.innerWidth < 1024 && panel) {
          panel.scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (split) {
          split.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
      const timer = setTimeout(() => {
        const cardEl = document.getElementById(`admin-offer-card-${selected.uuid}`);
        if (cardEl) {
          cardEl.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        }
      }, 90);
      return () => clearTimeout(timer);
    }
  }, [selected?.uuid]);

  // Auto-open the exact application from notification deep link (?application=uuid)
  useEffect(() => {
    if (typeof window === "undefined" || applications.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get("application");
    const linkKey = `${url}::${window.location.search}`;
    if (targetId && lastDeepLinkRef.current !== linkKey) {
      const matched = applications.find(
        (a) => a.uuid === targetId || String(a.id) === String(targetId)
      );
      if (matched) {
        lastDeepLinkRef.current = linkKey;
        setStageTab("all");
        setSelected(matched);
      }
    }
  }, [url, applications]);

  // Real-time live reload when new document/offer notifications arrive
  useEffect(() => {
    const onLiveSync = (e) => {
      const detail = e?.detail;
      if (!detail || detail.scope !== "admin") return;
      if (Array.isArray(detail.notifications) && detail.notifications.length > 0) {
        router.reload({
          only: ["applications"],
          preserveScroll: true,
          preserveState: true,
        });
      }
    };
    window.addEventListener("ats:live-sync", onLiveSync);
    return () => window.removeEventListener("ats:live-sync", onLiveSync);
  }, []);

  useEffect(() => {
    if (selected) {
      const updated = applications.find((a) => a.uuid === selected.uuid);
      if (updated) setSelected(updated);
    } else if (applications.length > 0) {
      setSelected(applications[0]);
    }
  }, [applications]);

  const getStage = (app) => {
    if (app.offerLetterPath || app.status === "offer_letter_generated" || app.status === "hired") {
      return "offer_generated";
    }
    if (app.canGenerateOffer) {
      return "ready_for_offer";
    }
    if (app.hasPassedInterview && (app.documentsStatus === "submitted" || app.documentsStatus === "rejected")) {
      return "docs_pending_approval";
    }
    if (app.hasPassedInterview) {
      return "need_docs";
    }
    return "interview_stage";
  };

  const counts = useMemo(() => {
    const map = {
      all: applications.length,
      interview_stage: 0,
      need_docs: 0,
      docs_pending_approval: 0,
      ready_for_offer: 0,
      offer_generated: 0,
    };
    applications.forEach((a) => {
      map[getStage(a)]++;
    });
    return map;
  }, [applications]);

  const filtered = useMemo(() => {
    const list = applications.filter((a) => {
      if (stageTab !== "all" && getStage(a) !== stageTab) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          (a.userName || "").toLowerCase().includes(q) ||
          (a.userPhone || "").toLowerCase().includes(q) ||
          (a.jobTitle || "").toLowerCase().includes(q) ||
          (a.company || "").toLowerCase().includes(q) ||
          (a.interview?.scheduled_by || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
    if (sortBy === "scheduler_asc") {
      return [...list].sort((a, b) =>
        (a.interview?.scheduled_by || a.assignedToName || "").localeCompare(b.interview?.scheduled_by || b.assignedToName || "")
      );
    }
    if (sortBy === "company_asc") {
      return [...list].sort((a, b) => (a.company || "").localeCompare(b.company || ""));
    }
    return list;
  }, [applications, stageTab, search, sortBy]);

  const copyLink = (url, id) => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleMarkInterviewResult = (interviewUuid, result) => {
    router.post(
      route("admin.interviews.update-result", interviewUuid),
      { result },
      { preserveScroll: true }
    );
  };

  const handleGenerateDocLink = (appUuid, refresh = false) => {
    router.post(
      route("admin.offer-letters.generate-link", appUuid),
      { refresh, send_email: true },
      { preserveScroll: true }
    );
  };

  const handleDocReview = (appUuid, action, docUuid = null, reason = "") => {
    router.post(
      route("admin.offer-letters.review-documents", appUuid),
      { action, document_id: docUuid, reason },
      {
        preserveScroll: true,
        onSuccess: () => {
          setRejectTarget(null);
          setRejectReason("");
        },
      }
    );
  };

  const handleSendOfferEmail = (appUuid) => {
    router.post(
      route("admin.offer-letters.send-email", appUuid),
      {},
      { preserveScroll: true }
    );
  };

  const stageTabs = [
    { key: "all", label: `All Pipeline (${counts.all})` },
    { key: "interview_stage", label: `Interview Scheduled (${counts.interview_stage})` },
    { key: "need_docs", label: `Passed • Need Docs (${counts.need_docs})` },
    { key: "docs_pending_approval", label: `Verify Docs (${counts.docs_pending_approval})` },
    { key: "ready_for_offer", label: `Ready for Offer (${counts.ready_for_offer})` },
    { key: "offer_generated", label: `Offer Issued (${counts.offer_generated})` },
  ];

  const renderBadge = (app) => {
    const st = getStage(app);
    if (st === "offer_generated") {
      return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">Offer Generated ✓</span>;
    }
    if (st === "ready_for_offer") {
      return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800">Docs Approved • Ready</span>;
    }
    if (st === "docs_pending_approval") {
      return (
        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${app.documentsStatus === "rejected" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>
          {app.documentsStatus === "rejected" ? "Docs Rejected" : "Docs Need Approval"}
        </span>
      );
    }
    if (st === "need_docs") {
      return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700">Passed • Waiting Docs</span>;
    }
    return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-700">Interview Stage</span>;
  };

  return (
    <>
      <Head title="Offer Letters & Verification Pipeline - ATS TECHNOLOGY PVT LTD Admin" />

      <div className="p-4 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-gray-900 flex items-center gap-2">
              <FileCheck2 className="w-6 h-6 text-blue-600" />
              <span>Offer Letters &amp; Document Verification</span>
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Job Apply → Interview Pass → Document Link → Candidate Upload → Admin/Team Approval → Job-Dependent Offer Letter &amp; Mail
            </p>
          </div>

          {canViewAll && (
            <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 text-xs">
              <button
                type="button"
                onClick={() => router.get(route("admin.offer-letters.index"), { scope: "all" })}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  scope === "all" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                All Candidates
              </button>
              <button
                type="button"
                onClick={() => router.get(route("admin.offer-letters.index"), { scope: "your" })}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  scope === "your" ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                Your Assigned
              </button>
            </div>
          )}
        </div>

        {/* Search, Sort & Stage Filter Pills */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search candidate, phone, scheduler name, company..."
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-xl text-xs font-bold bg-gray-50 text-gray-700 outline-none"
            >
              <option value="latest">Sort: Latest</option>
              <option value="scheduler_asc">Sort: Scheduled By (A → Z)</option>
              <option value="company_asc">Sort: Company Name (A → Z)</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            {stageTabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setStageTab(t.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                  stageTab === t.key
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Split View */}
        <div id="admin-offers-split-view" className="flex flex-col-reverse lg:flex-row gap-5 items-start">
          {/* Left List */}
          <div className={`w-full ${selected ? "lg:w-1/2 lg:h-[calc(100vh-11.5rem)] lg:max-h-[calc(100vh-11.5rem)] max-h-[60vh] overflow-y-auto pr-2 [scrollbar-width:thin]" : "lg:w-1/2"} space-y-2.5`}>
            {filtered.map((app) => (
              <div
                key={app.uuid}
                id={`admin-offer-card-${app.uuid}`}
                onClick={() => setSelected(app)}
                className={`bg-white rounded-2xl border p-4 cursor-pointer transition shadow-2xs ${
                  selected?.uuid === app.uuid
                    ? "border-blue-500 ring-2 ring-blue-100"
                    : "border-gray-100 hover:border-blue-300"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-gray-900 truncate">{app.userName}</h3>
                    <p className="text-xs text-gray-500 truncate">
                      {app.jobTitle} • <strong>{app.company}</strong>
                    </p>
                  </div>
                  {renderBadge(app)}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-gray-500">
                  <span>📞 {app.userPhone}</span>
                  <span>📄 Docs: {app.documents.length}</span>
                  {(app.interview?.scheduled_by || app.assignedToName) && (
                    <span className="text-blue-700 font-semibold">
                      👤 Scheduled by: {app.interview?.scheduled_by || app.assignedToName}
                    </span>
                  )}
                </div>
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
                <FileCheck2 className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-gray-700">No candidates in this stage</p>
                <p className="text-xs text-gray-400 mt-1">
                  Schedule an interview from <Link href="/admin/interviews" className="text-blue-600 underline">Interviews</Link> or <Link href="/admin/applications" className="text-blue-600 underline">Applications</Link> first.
                </p>
              </div>
            )}
          </div>

          {/* Right Inspection Panel */}
          {selected && (
            <div
              id="admin-offer-detail-panel"
              ref={offerDetailRef}
              className="w-full lg:w-1/2 bg-white rounded-3xl border border-blue-200 shadow-lg p-5 space-y-5 lg:sticky lg:top-3 lg:h-[calc(100vh-11.5rem)] lg:max-h-[calc(100vh-11.5rem)] max-h-[75vh] overflow-y-auto overscroll-contain [scrollbar-width:thin]"
            >
              {/* Candidate Top Summary */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-100">
                <div>
                  <h2 className="text-lg font-black text-gray-900">{selected.userName}</h2>
                  <p className="text-xs text-gray-600 mt-0.5">
                    {selected.jobTitle} • <strong>{selected.company}</strong> ({selected.jobLocation})
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    📞 +91 {selected.userPhone} {selected.userEmail ? `• ✉️ ${selected.userEmail}` : ""}
                  </p>
                </div>
                {renderBadge(selected)}
              </div>

              {/* 5-Step Pipeline Stepper */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Offer Letter Verification Gate
                </p>

                {/* Step 1 & 2: Interview Status */}
                <div className="flex items-start justify-between gap-3 bg-white rounded-xl p-3 border border-slate-200">
                  <div className="flex items-start gap-2.5">
                    {selected.hasPassedInterview ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                    )}
                    <div className="text-xs">
                      <p className="font-bold text-gray-900">
                        Step 1 &amp; 2: Job Applied &amp; Interview Result
                      </p>
                      <p className="text-gray-500 mt-0.5">
                        {selected.interview
                          ? `${selected.interview.round} on ${selected.interview.date} (${selected.interview.result?.toUpperCase()})`
                          : "Interview scheduled / applied"}
                      </p>
                    </div>
                  </div>
                  {selected.interview && !selected.hasPassedInterview && (
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMarkInterviewResult(selected.interview.uuid, "passed")}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Pass &amp; Generate Link
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkInterviewResult(selected.interview.uuid, "failed")}
                        className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Fail
                      </button>
                    </div>
                  )}
                </div>

                {/* Step 3: Document Upload Link */}
                <div className="bg-white rounded-xl p-3 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      {selected.documentUploadUrl ? (
                        <Link2 className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Lock className="w-4 h-4 text-gray-400" />
                      )}
                      <span className="font-bold text-gray-900">
                        Step 3: Document Upload Link for Candidate
                      </span>
                    </div>
                    {selected.hasPassedInterview && (
                      <button
                        type="button"
                        onClick={() => handleGenerateDocLink(selected.uuid, !!selected.documentUploadUrl)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-[11px] font-bold border border-blue-200 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>{selected.documentUploadUrl ? "Regenerate / Resend" : "Generate & Send Link"}</span>
                      </button>
                    )}
                  </div>

                  {selected.documentUploadUrl ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 bg-blue-50/70 border border-blue-200 rounded-lg px-2.5 py-1.5 text-[11px]">
                        <span className="truncate flex-1 font-mono text-blue-900">
                          {selected.documentUploadUrl}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyLink(selected.documentUploadUrl, selected.uuid)}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-blue-200 rounded text-blue-700 font-bold cursor-pointer shrink-0"
                        >
                          {copiedId === selected.uuid ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedId === selected.uuid ? "Copied" : "Copy"}</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <a
                          href={waUrl(
                            selected.userPhone,
                            `Congratulations ${selected.userName}! You have passed your interview for ${selected.jobTitle} at ${selected.company}.\n\nPlease upload your verification documents using this secure link so we can issue your Offer Letter:\n${selected.documentUploadUrl}`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-[11px] font-bold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Send Link via WhatsApp
                        </a>
                        <a
                          href={selected.documentUploadUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-[11px] font-bold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Open Upload Page
                        </a>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-gray-400">
                      Link will be generated automatically once the candidate passes the interview.
                    </p>
                  )}
                </div>

                {/* Step 4: Document Verification & Approval */}
                <div className="bg-white rounded-xl p-3 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      {selected.documentsStatus === "approved" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <UserCheck className="w-4 h-4 text-amber-600" />
                      )}
                      <span className="font-bold text-gray-900">
                        Step 4: Uploaded Documents &amp; Admin/Team Approval
                      </span>
                    </div>
                    {selected.documents.length > 0 && selected.documentsStatus !== "approved" && (
                      <button
                        type="button"
                        onClick={() => handleDocReview(selected.uuid, "approve_all")}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Approve All Docs
                      </button>
                    )}
                  </div>

                  {selected.documents.length === 0 ? (
                    <p className="text-[11px] text-gray-500">
                      Required for this job: {(selected.requiredDocuments || []).join(", ")} — Waiting for candidate upload.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {selected.documents.map((doc) => (
                        <div
                          key={doc.uuid}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 truncate">{doc.documentType}</p>
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-blue-600 underline inline-flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" /> {doc.fileName}
                            </a>
                            {doc.rejectionReason && (
                              <p className="text-[11px] text-red-600 mt-0.5">Reason: {doc.rejectionReason}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {doc.status === "approved" ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                                Approved ✓
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDocReview(selected.uuid, "approve_doc", doc.uuid)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectTarget({ appUuid: selected.uuid, docUuid: doc.uuid, label: doc.documentType });
                                    setRejectReason("");
                                  }}
                                  className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {selected.documentsReviewedAt && (
                    <p className="text-[11px] text-emerald-700 font-medium">
                      Reviewed by {selected.documentsReviewer || "Staff"} on {selected.documentsReviewedAt}
                    </p>
                  )}
                </div>

                {/* Step 5: Offer Letter Gate & Action */}
                <div
                  className={`rounded-xl p-3.5 border space-y-2.5 ${
                    selected.canGenerateOffer
                      ? "bg-emerald-50/70 border-emerald-200"
                      : "bg-gray-100 border-gray-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs">
                      {selected.canGenerateOffer ? (
                        <Unlock className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Lock className="w-4 h-4 text-gray-500" />
                      )}
                      <span className="font-bold text-gray-900">
                        Step 5: Offer / Joining Letter (Job-Dependent)
                      </span>
                    </div>
                  </div>

                  {!selected.canGenerateOffer ? (
                    <p className="text-xs text-gray-600 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        {!selected.hasPassedInterview
                          ? "Locked: Offer / Joining Letter tabhi banega jab candidate Interview me PASS hoga."
                          : "Locked: Candidate documents must be uploaded and approved by Admin or Team Member before creating Offer / Joining Letter."}
                      </span>
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {selected.offerLetterPath && (
                        <div className="bg-white rounded-xl border border-emerald-200 p-3 text-xs space-y-1">
                          <p className="font-bold text-emerald-900">
                            Offer Generated: {selected.offerDesignation} ({selected.offerSalaryPackage})
                          </p>
                          <p className="text-gray-600">
                            Joining: {selected.offerJoiningDisplay} • Location: {selected.offerWorkLocation}
                          </p>
                          {selected.offerLetterSentAt && (
                            <p className="text-emerald-700 font-semibold">
                              ✓ Last emailed on {selected.offerLetterSentAt}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setOfferModalApp(selected)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                        >
                          <FileText className="w-4 h-4" />
                          <span>{selected.offerLetterPath ? "Edit / Regenerate Offer PDF" : "Create Offer Letter PDF"}</span>
                        </button>

                        {selected.offerLetterPdfUrl && (
                          <a
                            href={selected.offerLetterPdfUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 rounded-xl text-xs font-bold"
                          >
                            <Download className="w-4 h-4" /> Preview / Download PDF
                          </a>
                        )}

                        {selected.offerLetterPath && selected.userEmail && (
                          <button
                            type="button"
                            onClick={() => handleSendOfferEmail(selected.uuid)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                          >
                            <Mail className="w-4 h-4" /> Send Mail
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3 shadow-2xl">
            <h3 className="font-bold text-gray-900 text-sm">
              Reject Document: {rejectTarget.label}
            </h3>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain why (e.g. Image is blurry, please upload clear Aadhaar front & back)"
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-red-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!rejectReason.trim()}
                onClick={() =>
                  handleDocReview(
                    rejectTarget.appUuid,
                    "reject_doc",
                    rejectTarget.docUuid,
                    rejectReason
                  )
                }
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                Reject &amp; Request Re-upload
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offer Letter Modal */}
      {offerModalApp && (
        <JobOfferModal app={offerModalApp} onClose={() => setOfferModalApp(null)} />
      )}
    </>
  );
}

OfferLetters.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
