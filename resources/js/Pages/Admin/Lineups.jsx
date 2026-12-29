import React, { useState, useMemo } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import { Head, usePage, useForm, router } from "@inertiajs/react";
import {
  UserPlus,
  Search,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  Building2,
  Calendar,
  FileText,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Trash2,
  X,
  Users,
  Layers,
  UserCheck,
  Filter,
  TrendingUp,
  FileSpreadsheet,
  Download,
  ClipboardCheck,
  ArrowUpDown,
  ChevronRight,
  Plus,
} from "lucide-react";

const STATUS_META = {
  lined_up: { label: "Lined Up", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  shortlisted: { label: "Shortlisted", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  interview_scheduled: { label: "Interview Scheduled", cls: "bg-purple-50 text-purple-700 border-purple-200" },
  joined: { label: "Joined", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  on_hold: { label: "On Hold", cls: "bg-gray-100 text-gray-700 border-gray-200" },
  rejected: { label: "Rejected", cls: "bg-red-50 text-red-700 border-red-200" },
};

const QUALIFICATIONS = [
  "10th Pass / Matriculate",
  "12th Pass / Intermediate",
  "Diploma / ITI",
  "Graduate - B.A.",
  "Graduate - B.Com.",
  "Graduate - B.Sc.",
  "Graduate - B.Tech / B.E.",
  "Graduate - BCA / BBA",
  "Post Graduate - M.A. / M.Com. / M.Sc.",
  "Post Graduate - MBA / PGDM",
  "Post Graduate - M.Tech / MCA",
  "Doctorate / Ph.D",
  "Other Qualification",
];

const STATES = [
  "Rajasthan",
  "Delhi / NCR",
  "Maharashtra",
  "Gujarat",
  "Uttar Pradesh",
  "Madhya Pradesh",
  "Haryana",
  "Punjab",
  "Karnataka",
  "Tamil Nadu",
  "Telangana",
  "West Bengal",
  "Bihar",
  "Other State",
];

export default function Lineups({
  lineups = [],
  hierarchySummary = [],
  adminsList = [],
  membersList = [],
  referralAdmins = [],
  categories = [],
  companies = [],
  isSuperAdmin = false,
  initialTab = "direct_lineups",
  interviewLineups = [],
  passedInterviews = [],
  recruiterStats = [],
  companyStats = [],
  joinings = [],
  metrics = {},
  recruitersList = [],
  companiesList = [],
  pipelineFilters = {},
  filters = {},
}) {
  const { auth, flash } = usePage().props;
  const currentAdmin = auth?.admin;
  const perms = currentAdmin?.permissions || [];
  const can = (perm) => currentAdmin?.role === "super_admin" || perms.includes(perm);
  const canPickOtherReference =
    currentAdmin?.role === "super_admin" ||
    currentAdmin?.role === "admin" ||
    perms.includes("manage_referrals");
  const canExportPipeline =
    can("export_recruiter_pipeline") ||
    can("view_recruiter_pipeline") ||
    can("view_all_recruiter_pipeline") ||
    can("view_interviews") ||
    can("view_all_interviews") ||
    can("view_lineups");

  const validTabs = ["direct_lineups", "interview_flow", "recruiters", "companies", "joinings"];
  const [activeTab, setActiveTab] = useState(validTabs.includes(initialTab) ? initialTab : "direct_lineups");

  // Direct Lineups state & filters
  const [search, setSearch] = useState(filters.search || "");
  const [adminFilter, setAdminFilter] = useState(filters.admin_filter || "all");
  const [memberFilter, setMemberFilter] = useState(filters.member_filter || "all");
  const [statusFilter, setStatusFilter] = useState(filters.status || "all");

  // Pipeline / Interview flow filters
  const [period, setPeriod] = useState(pipelineFilters.period || "month");
  const [date, setDate] = useState(pipelineFilters.date || new Date().toISOString().split("T")[0]);
  const [month, setMonth] = useState(pipelineFilters.month || new Date().toISOString().slice(0, 7));
  const [fromDate, setFromDate] = useState(pipelineFilters.from_date || "");
  const [toDate, setToDate] = useState(pipelineFilters.to_date || "");
  const [recruiter, setRecruiter] = useState(pipelineFilters.recruiter || "all");
  const [company, setCompany] = useState(pipelineFilters.company || "all");
  const [stage, setStage] = useState(pipelineFilters.stage || "all");

  const [lineupSort, setLineupSort] = useState({ field: "date", dir: "desc" });
  const [joiningSort, setJoiningSort] = useState({ field: "date", dir: "desc" });
  const [joiningSchedulerFilter, setJoiningSchedulerFilter] = useState("all");
  const [joiningCompanyFilter, setJoiningCompanyFilter] = useState("all");
  const [joiningSearch, setJoiningSearch] = useState("");
  const [drilldown, setDrilldown] = useState(null);

  // Modals
  const [formModal, setFormModal] = useState(null); // { mode: 'add' | 'edit', item? }
  const [joiningModal, setJoiningModal] = useState(null); // { mode: 'lineup' | 'pipeline', lineupItem?, row? }
  const [joiningErrors, setJoiningErrors] = useState({});
  const [savingJoining, setSavingJoining] = useState(false);

  const [joiningData, setJoiningData] = useState({
    interview_uuid: "",
    candidate_name: "",
    candidate_phone: "",
    candidate_email: "",
    recruiter_uuid: "",
    recruiter_name: "",
    company_uuid: "",
    company_name: "",
    job_title: "",
    designation: "",
    employee_code: "",
    salary_package: "",
    joining_date: new Date().toISOString().split("T")[0],
    work_location: "",
    joining_status: "joined",
    remarks: "",
  });

  const { data, setData, post, put, processing, reset, errors, clearErrors, setError } = useForm({
    name: "",
    phone: "",
    dob: "",
    qualification: "Graduate - B.Tech / B.E.",
    state: "Rajasthan",
    city: "Jaipur",
    area: "",
    email: "",
    jobTitle: "",
    experience: "Fresher",
    category: "",
    company_name: "",
    lineup_date: new Date().toISOString().split("T")[0],
    status: "lined_up",
    remarks: "",
    referred_by_admin_id: currentAdmin?.uuid || "",
    referral_code: currentAdmin?.referral_code || "",
  });

  const maxDobString = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 14);
    return d.toISOString().split("T")[0];
  }, []);

  const filteredMembers = useMemo(() => {
    if (adminFilter === "all") return membersList;
    return membersList.filter((m) => m.admin_uuid === adminFilter || m.uuid === adminFilter);
  }, [membersList, adminFilter]);

  const sortedInterviewLineups = useMemo(() => {
    const arr = [...interviewLineups];
    const mult = lineupSort.dir === "asc" ? 1 : -1;
    arr.sort((a, b) => {
      if (lineupSort.field === "scheduler") {
        return mult * (a.scheduled_by || a.recruiter_name || "").localeCompare(b.scheduled_by || b.recruiter_name || "");
      }
      if (lineupSort.field === "company") {
        return mult * (a.company_name || "").localeCompare(b.company_name || "");
      }
      return mult * (a.interview_date || "").localeCompare(b.interview_date || "");
    });
    return arr;
  }, [interviewLineups, lineupSort]);

  const joiningSchedulers = useMemo(
    () => Array.from(new Set(joinings.map((j) => j.scheduled_by || j.recruiter_name).filter(Boolean))).sort(),
    [joinings]
  );
  const joiningCompanies = useMemo(
    () => Array.from(new Set(joinings.map((j) => j.company_name).filter(Boolean))).sort(),
    [joinings]
  );

  const sortedJoinings = useMemo(() => {
    const q = joiningSearch.trim().toLowerCase();
    const filtered = joinings.filter((j) => {
      const sched = j.scheduled_by || j.recruiter_name || "";
      if (joiningSchedulerFilter !== "all" && sched !== joiningSchedulerFilter) return false;
      if (joiningCompanyFilter !== "all" && (j.company_name || "") !== joiningCompanyFilter) return false;
      if (q) {
        const hay = `${j.candidate_name || ""} ${j.candidate_phone || ""} ${j.company_name || ""} ${j.designation || ""} ${sched}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const mult = joiningSort.dir === "asc" ? 1 : -1;
    return filtered.sort((a, b) => {
      if (joiningSort.field === "scheduler") {
        return mult * (a.scheduled_by || a.recruiter_name || "").localeCompare(b.scheduled_by || b.recruiter_name || "");
      }
      if (joiningSort.field === "company") {
        return mult * (a.company_name || "").localeCompare(b.company_name || "");
      }
      return mult * (a.joining_date || "").localeCompare(b.joining_date || "");
    });
  }, [joinings, joiningSchedulerFilter, joiningCompanyFilter, joiningSearch, joiningSort]);

  const toggleSort = (setter, field) => {
    setter((prev) => ({
      field,
      dir: prev.field === field && prev.dir === "asc" ? "desc" : "asc",
    }));
  };

  const applyServerFilters = (overrides = {}) => {
    router.get(
      route("admin.lineups.index"),
      {
        tab: overrides.tab ?? activeTab,
        search: overrides.search ?? search,
        admin_filter: overrides.admin_filter ?? adminFilter,
        member_filter: overrides.member_filter ?? memberFilter,
        status: overrides.status ?? statusFilter,
        period: overrides.period ?? period,
        date: overrides.date ?? date,
        month: overrides.month ?? month,
        from_date: overrides.from_date ?? fromDate,
        to_date: overrides.to_date ?? toDate,
        recruiter: overrides.recruiter ?? recruiter,
        company: overrides.company ?? company,
        stage: overrides.stage ?? stage,
      },
      { preserveScroll: true, preserveState: true }
    );
  };

  const triggerExport = (format) => {
    const params = new URLSearchParams({
      period,
      date,
      month,
      from_date: fromDate,
      to_date: toDate,
      recruiter,
      company,
      stage,
      format,
    });
    window.location.href = `${route("admin.recruiter-pipeline.export")}?${params.toString()}`;
  };

  const openDrilldown = ({ title, subtitle = "", recruiterName = null, companyName = null, filterType = "all", customRows = null }) => {
    const base = customRows ?? interviewLineups.filter((row) => {
      if (recruiterName && (row.recruiter_name || "").toLowerCase() !== recruiterName.toLowerCase()) return false;
      if (companyName && (row.company_name || "").toLowerCase() !== companyName.toLowerCase()) return false;
      if (filterType === "scheduled") return row.status === "scheduled";
      if (filterType === "conducted") return row.status === "done" || row.result === "passed" || row.result === "failed";
      if (filterType === "passed") return row.result === "passed";
      if (filterType === "failed") return row.result === "failed";
      if (filterType === "no_show") return row.status === "no_show";
      if (filterType === "joined") return row.joining?.joining_status === "joined";
      return true;
    });
    setDrilldown({ title, subtitle, rows: base });
  };

  const openAddModal = () => {
    clearErrors();
    reset();
    setData({
      name: "",
      phone: "",
      dob: "",
      qualification: "Graduate - B.Tech / B.E.",
      state: "Rajasthan",
      city: "Jaipur",
      area: "",
      email: "",
      jobTitle: "",
      experience: "Fresher",
      category: "",
      company_name: "",
      lineup_date: new Date().toISOString().split("T")[0],
      status: "lined_up",
      remarks: "",
      referred_by_admin_id: currentAdmin?.uuid || "",
      referral_code: currentAdmin?.referral_code || "",
    });
    setFormModal({ mode: "add" });
  };

  const openEditModal = (item) => {
    clearErrors();
    setData({
      name: item.name || "",
      phone: item.phone || "",
      dob: item.dob || "",
      qualification: item.qualification || "Graduate - B.Tech / B.E.",
      state: item.state || "Rajasthan",
      city: item.city || "",
      area: item.area || "",
      email: item.email || "",
      jobTitle: item.job_title || "",
      experience: item.experience || "Fresher",
      category: item.category || "",
      company_name: item.company_name || "",
      lineup_date: item.lineup_date || new Date().toISOString().split("T")[0],
      status: item.status || "lined_up",
      remarks: item.remarks || "",
      referred_by_admin_id: item.referred_by_admin_uuid || item.creator_uuid || currentAdmin?.uuid || "",
      referral_code: item.referral_code || "",
    });
    setFormModal({ mode: "edit", item });
  };

  const handleSubmitLineup = (e) => {
    e.preventDefault();
    clearErrors();

    const phoneDigits = String(data.phone || "").replace(/\D+/g, "").slice(-10);
    let hasErr = false;
    if (!data.name.trim()) {
      setError("name", "Candidate name is required.");
      hasErr = true;
    }
    if (!/^\d{10}$/.test(phoneDigits)) {
      setError("phone", "Enter a valid 10-digit mobile number.");
      hasErr = true;
    }
    if (!data.dob) {
      setError("dob", "Date of birth is required.");
      hasErr = true;
    }
    if (!data.city.trim()) {
      setError("city", "City is required.");
      hasErr = true;
    }
    if (!data.area.trim()) {
      setError("area", "Area is required.");
      hasErr = true;
    }
    if (hasErr) return;

    if (formModal?.mode === "edit" && formModal.item) {
      put(route("admin.lineups.update", formModal.item.uuid), {
        preserveScroll: true,
        onSuccess: () => setFormModal(null),
      });
    } else {
      post(route("admin.lineups.store"), {
        preserveScroll: true,
        onSuccess: () => setFormModal(null),
      });
    }
  };

  const openJoiningForDirectLineup = (item) => {
    setJoiningErrors({});
    setJoiningData({
      interview_uuid: "",
      candidate_name: item.name || "",
      candidate_phone: item.phone || "",
      candidate_email: item.email || "",
      recruiter_uuid: item.creator_uuid || "",
      recruiter_name: item.creator_name || "",
      company_uuid: "",
      company_name: item.joining?.company_name || item.company_name || "ATS Partner Client",
      job_title: item.job_title || "",
      designation: item.joining?.designation || item.job_title || "Executive",
      employee_code: item.joining?.employee_code || "",
      salary_package: item.joining?.salary_package || "",
      joining_date: item.joining?.joining_date || new Date().toISOString().split("T")[0],
      work_location: item.joining?.work_location || [item.city, item.state].filter(Boolean).join(", "),
      joining_status: item.joining?.joining_status || "joined",
      remarks: item.joining?.remarks || "",
    });
    setJoiningModal({ mode: "lineup", lineupItem: item });
  };

  const openJoiningForPipeline = (row = null) => {
    setJoiningErrors({});
    if (row) {
      setJoiningData({
        interview_uuid: row.uuid,
        candidate_name: row.candidate_name || "",
        candidate_phone: row.candidate_phone || "",
        candidate_email: row.candidate_email || "",
        recruiter_uuid: row.recruiter_uuid || "",
        recruiter_name: row.recruiter_name || "",
        company_uuid: row.company_uuid || "",
        company_name: row.company_name || "",
        job_title: row.job_title || "",
        designation: row.joining?.designation || row.job_title || "",
        employee_code: row.joining?.employee_code || "",
        salary_package: row.joining?.salary_package || "",
        joining_date: row.joining?.joining_date || new Date().toISOString().split("T")[0],
        work_location: row.joining?.work_location || "",
        joining_status: row.joining?.joining_status || "joined",
        remarks: row.joining?.remarks || "",
      });
    } else {
      setJoiningData({
        interview_uuid: "",
        candidate_name: "",
        candidate_phone: "",
        candidate_email: "",
        recruiter_uuid: currentAdmin?.uuid || "",
        recruiter_name: currentAdmin?.name || "",
        company_uuid: "",
        company_name: "",
        job_title: "",
        designation: "",
        employee_code: "",
        salary_package: "",
        joining_date: new Date().toISOString().split("T")[0],
        work_location: "",
        joining_status: "joined",
        remarks: "",
      });
    }
    setJoiningModal({ mode: "pipeline", row });
  };

  const handleSelectInterviewQuickFill = (interviewUuid) => {
    const iv = passedInterviews.find((x) => x.uuid === interviewUuid);
    if (!iv) {
      setJoiningData((prev) => ({ ...prev, interview_uuid: "" }));
      return;
    }
    setJoiningData((prev) => ({
      ...prev,
      interview_uuid: iv.uuid,
      candidate_name: iv.candidate_name || "",
      candidate_phone: iv.candidate_phone || "",
      candidate_email: iv.candidate_email || "",
      recruiter_uuid: iv.recruiter_uuid || "",
      recruiter_name: iv.recruiter_name || "",
      company_uuid: iv.company_uuid || "",
      company_name: iv.company_name || "",
      job_title: iv.job_title || "",
      designation: prev.designation || iv.job_title || "",
    }));
  };

  const handleSubmitJoining = (e) => {
    e.preventDefault();
    if (!joiningModal || savingJoining) return;
    setSavingJoining(true);
    setJoiningErrors({});

    const targetUrl =
      joiningModal.mode === "lineup" && joiningModal.lineupItem
        ? route("admin.lineups.joining.store", joiningModal.lineupItem.uuid)
        : route("admin.recruiter-pipeline.joinings.store");

    router.post(targetUrl, joiningData, {
      preserveScroll: true,
      onError: (errs) => setJoiningErrors(errs || {}),
      onSuccess: () => setJoiningModal(null),
      onFinish: () => setSavingJoining(false),
    });
  };

  const handleDeleteLineup = (item) => {
    if (!confirm(`Remove ${item.name} from Lineup?`)) return;
    router.delete(route("admin.lineups.destroy", item.uuid), { preserveScroll: true });
  };

  return (
    <>
      <Head title="Lineup & Joining · Recruiter Pipeline - ATS TECHNOLOGY PVT LTD" />

      <div className="p-4 sm:p-5 lg:p-6 space-y-5">
        {flash?.error && (
          <div className="flex items-center gap-2 bg-red-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {flash.error}
          </div>
        )}

        {/* Unified Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-gray-200">
          <div>
            <h1 className="text-xl font-black text-gray-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              <span>Lineup &amp; Joining · Recruiter Pipeline</span>
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {isSuperAdmin
                ? "Direct Candidate Lineup Form, Admin → Team Member hierarchy, Recruiter Analytics, Joining Form aur Joining Letter PDF ek hi jagah."
                : "Lineup candidates add karein (Users me auto-add + Reference track hoga), pipeline report dekhein aur direct Joining Letter PDF banayein."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" /> Add Lineup Candidate
            </button>
            <button
              type="button"
              onClick={() => openJoiningForPipeline(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Joining Form
            </button>
            {canExportPipeline && (
              <>
                <button
                  type="button"
                  onClick={() => triggerExport("xlsx")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                </button>
                <button
                  type="button"
                  onClick={() => triggerExport("csv")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </>
            )}
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { label: "Direct Lineups", value: lineups.length, onClick: () => setActiveTab("direct_lineups"), color: "text-blue-700 bg-blue-50 border-blue-200 hover:border-blue-400" },
            { label: "Interview Flow", value: metrics.total_lineups || interviewLineups.length, onClick: () => openDrilldown({ title: `Interview Flow (${interviewLineups.length})`, filterType: "all" }), color: "text-indigo-700 bg-indigo-50 border-indigo-200 hover:border-indigo-400" },
            { label: "Scheduled", value: metrics.scheduled || 0, onClick: () => openDrilldown({ title: `Scheduled (${metrics.scheduled || 0})`, filterType: "scheduled" }), color: "text-purple-700 bg-purple-50 border-purple-200 hover:border-purple-400" },
            { label: "Passed", value: metrics.passed || 0, onClick: () => openDrilldown({ title: `Passed (${metrics.passed || 0})`, filterType: "passed" }), color: "text-emerald-700 bg-emerald-50 border-emerald-200 hover:border-emerald-400" },
            { label: "Failed", value: metrics.failed || 0, onClick: () => openDrilldown({ title: `Failed (${metrics.failed || 0})`, filterType: "failed" }), color: "text-rose-700 bg-rose-50 border-rose-200 hover:border-rose-400" },
            { label: "Joining Records", value: joinings.length, onClick: () => setActiveTab("joinings"), color: "text-teal-700 bg-teal-50 border-teal-200 hover:border-teal-400" },
          ].map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={m.onClick}
              className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer shadow-2xs ${m.color}`}
            >
              <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">{m.label}</p>
              <p className="text-xl font-black mt-0.5 leading-tight">{m.value}</p>
            </button>
          ))}
        </div>

        {/* Unified Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 w-fit">
          {[
            { id: "direct_lineups", label: `Lineup Candidates (${lineups.length})` },
            { id: "interview_flow", label: `Interview Pipeline (${interviewLineups.length})` },
            { id: "recruiters", label: `Recruiter Summary (${recruiterStats.length})` },
            { id: "companies", label: `Company Breakdown (${companyStats.length})` },
            { id: "joinings", label: `Joining Records (${joinings.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === tab.id ? "bg-white text-blue-700 shadow-xs" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: Direct Candidate Lineups */}
        {activeTab === "direct_lineups" && (
          <div className="space-y-4">
            {isSuperAdmin && hierarchySummary.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-black text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-purple-600" />
                    <span>Admin &amp; Team Member Wise Lineup Breakdown</span>
                  </h2>
                  {(adminFilter !== "all" || memberFilter !== "all") && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdminFilter("all");
                        setMemberFilter("all");
                        applyServerFilters({ tab: "direct_lineups", admin_filter: "all", member_filter: "all" });
                      }}
                      className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      Clear Hierarchy Filter
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {hierarchySummary.map((grp) => (
                    <div
                      key={grp.admin_uuid}
                      className={`p-3 rounded-xl border transition ${
                        adminFilter === grp.admin_uuid ? "bg-purple-50/70 border-purple-300" : "bg-slate-50/70 border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next = adminFilter === grp.admin_uuid ? "all" : grp.admin_uuid;
                            setAdminFilter(next);
                            setMemberFilter("all");
                            applyServerFilters({ tab: "direct_lineups", admin_filter: next, member_filter: "all" });
                          }}
                          className="text-left font-extrabold text-xs text-gray-900 hover:text-purple-700 cursor-pointer truncate"
                        >
                          {grp.admin_name} <span className="text-[10px] font-semibold text-purple-700">({grp.admin_role.replace("_", " ")})</span>
                        </button>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-black text-slate-700 shrink-0">
                          {grp.total} lineups · {grp.joined} joined
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(grp.members || []).map((mem) => (
                          <button
                            key={mem.uuid}
                            type="button"
                            onClick={() => {
                              const next = memberFilter === mem.uuid ? "all" : mem.uuid;
                              setMemberFilter(next);
                              applyServerFilters({ tab: "direct_lineups", member_filter: next });
                            }}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                              memberFilter === mem.uuid
                                ? "bg-blue-600 text-white border-blue-600"
                                : "bg-white text-gray-700 border-gray-200 hover:border-blue-300"
                            }`}
                          >
                            {mem.name}: {mem.total}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-gray-200 p-3.5 flex flex-wrap items-center gap-2.5 text-xs">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && applyServerFilters({ tab: "direct_lineups", search })}
                  placeholder="Search candidate name, phone, email, city, company..."
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {isSuperAdmin && (
                <>
                  <select
                    value={adminFilter}
                    onChange={(e) => {
                      setAdminFilter(e.target.value);
                      setMemberFilter("all");
                      applyServerFilters({ tab: "direct_lineups", admin_filter: e.target.value, member_filter: "all" });
                    }}
                    className="px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 font-semibold"
                  >
                    <option value="all">All Admins</option>
                    {adminsList.map((a) => (
                      <option key={a.uuid} value={a.uuid}>{a.name} ({a.role.replace("_", " ")})</option>
                    ))}
                  </select>
                  <select
                    value={memberFilter}
                    onChange={(e) => {
                      setMemberFilter(e.target.value);
                      applyServerFilters({ tab: "direct_lineups", member_filter: e.target.value });
                    }}
                    className="px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 font-semibold"
                  >
                    <option value="all">All Team Members</option>
                    {filteredMembers.map((m) => (
                      <option key={m.uuid} value={m.uuid}>{m.name} ({m.role.replace("_", " ")})</option>
                    ))}
                  </select>
                </>
              )}

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  applyServerFilters({ tab: "direct_lineups", status: e.target.value });
                }}
                className="px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 font-semibold"
              >
                <option value="all">All Statuses</option>
                {Object.entries(STATUS_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => applyServerFilters({ tab: "direct_lineups" })}
                className="px-3.5 py-2 bg-gray-900 hover:bg-black text-white rounded-xl font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5" /> Apply
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-gray-200 text-gray-600 uppercase text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Candidate</th>
                      <th className="py-3 px-3">Location &amp; Qualification</th>
                      <th className="py-3 px-3">Role / Company</th>
                      <th className="py-3 px-3">Added By &amp; Reference</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-4 text-right">Joining Form &amp; Letter</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {lineups.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-gray-400">
                          No Lineup candidates added yet. Click <strong>Add Lineup Candidate</strong> to create one.
                        </td>
                      </tr>
                    ) : (
                      lineups.map((item) => {
                        const st = STATUS_META[item.status] || STATUS_META.lined_up;
                        return (
                          <tr key={item.uuid} className="hover:bg-slate-50/60">
                            <td className="py-3 px-4">
                              <p className="font-extrabold text-gray-900">{item.name}</p>
                              <p className="text-[11px] text-gray-600 flex items-center gap-1 mt-0.5">
                                <Phone className="w-3 h-3 text-gray-400" /> {item.phone}
                              </p>
                              {item.email && (
                                <p className="text-[11px] text-blue-700 flex items-center gap-1">
                                  <Mail className="w-3 h-3" /> {item.email}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <p className="font-semibold text-gray-800 flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-gray-400" />
                                {[item.area, item.city, item.state].filter(Boolean).join(", ")}
                              </p>
                              <p className="text-[11px] text-gray-500 mt-0.5">
                                {item.qualification || "—"} · DOB: {item.dob_label}
                              </p>
                            </td>
                            <td className="py-3 px-3">
                              <p className="font-bold text-gray-800 flex items-center gap-1">
                                <Briefcase className="w-3 h-3 text-gray-400" /> {item.job_title || "General Candidate"}
                              </p>
                              <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                                <Building2 className="w-3 h-3 text-gray-400" /> {item.company_name || "No Company Specified"}
                              </p>
                              <p className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5">
                                <Calendar className="w-3 h-3" /> {item.lineup_date_label}
                              </p>
                            </td>
                            <td className="py-3 px-3">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200 text-purple-900 font-bold text-[11px]">
                                <UserCheck className="w-3 h-3 text-purple-600 shrink-0" />
                                {isSuperAdmin ? item.hierarchy_label : (item.creator_name || "Self")}
                              </span>
                              <div className="text-[10px] text-indigo-700 font-semibold mt-1">
                                Ref: {item.referred_by_name}
                                {item.referral_code ? ` (${item.referral_code})` : ""}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${st.cls}`}>
                                {st.label}
                              </span>
                              {item.joining && (
                                <p className="text-[10px] text-emerald-700 font-bold mt-1">
                                  Joining: {item.joining.joining_status.replace("_", " ")}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                              <button
                                type="button"
                                onClick={() => openJoiningForDirectLineup(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                {item.joining ? "Edit Joining" : "Joining Form"}
                              </button>
                              {item.joining?.letter_url && (
                                <a
                                  href={item.joining.letter_url}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
                                >
                                  <FileText className="w-3 h-3" /> Letter PDF
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer"
                                title="Edit Lineup"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteLineup(item)}
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                                title="Delete Lineup"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Pipeline Filters Bar (Shared across Interview Pipeline, Recruiter Summary, Company Breakdown, Joining Records) */}
        {activeTab !== "direct_lineups" && (
          <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-2xs space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-bold text-gray-600 flex items-center gap-1 mr-1">
                <Filter className="w-3 h-3 text-blue-600" /> Timeframe:
              </span>
              {[
                { id: "day", label: "Day-wise" },
                { id: "week", label: "Week-wise" },
                { id: "month", label: "Month-wise" },
                { id: "range", label: "Custom Dates" },
                { id: "all", label: "All Time" },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPeriod(p.id);
                    applyServerFilters({ tab: activeTab, period: p.id });
                  }}
                  className={`h-7 px-2.5 rounded-md font-semibold transition cursor-pointer text-[11px] ${
                    period === p.id ? "bg-blue-600 text-white shadow-2xs" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {p.label}
                </button>
              ))}

              {(period === "day" || period === "week") && (
                <input
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    applyServerFilters({ tab: activeTab, period, date: e.target.value });
                  }}
                  className="py-1 px-2 border border-gray-200 rounded-md text-xs"
                />
              )}
              {period === "month" && (
                <input
                  type="month"
                  value={month}
                  onChange={(e) => {
                    setMonth(e.target.value);
                    applyServerFilters({ tab: activeTab, period: "month", month: e.target.value });
                  }}
                  className="py-1 px-2 border border-gray-200 rounded-md text-xs"
                />
              )}
              {period === "range" && (
                <div className="flex items-center gap-1.5">
                  <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="py-1 px-2 border border-gray-200 rounded-md text-xs" />
                  <span>to</span>
                  <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="py-1 px-2 border border-gray-200 rounded-md text-xs" />
                  <button
                    type="button"
                    onClick={() => applyServerFilters({ tab: activeTab, period: "range", from_date: fromDate, to_date: toDate })}
                    className="px-2.5 py-1 bg-blue-600 text-white rounded-md font-bold cursor-pointer"
                  >
                    Go
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <select
                value={recruiter}
                onChange={(e) => {
                  setRecruiter(e.target.value);
                  applyServerFilters({ tab: activeTab, recruiter: e.target.value });
                }}
                className="py-1.5 px-2.5 border border-gray-200 rounded-lg bg-gray-50 font-medium"
              >
                <option value="all">All Recruiters / Staff</option>
                {recruitersList.map((r) => (
                  <option key={r.uuid} value={r.uuid}>{r.name}</option>
                ))}
              </select>

              <select
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value);
                  applyServerFilters({ tab: activeTab, company: e.target.value });
                }}
                className="py-1.5 px-2.5 border border-gray-200 rounded-lg bg-gray-50 font-medium"
              >
                <option value="all">All Client Companies</option>
                {companiesList.map((c) => (
                  <option key={c.uuid} value={c.uuid}>{c.name}</option>
                ))}
              </select>

              <select
                value={stage}
                onChange={(e) => {
                  setStage(e.target.value);
                  applyServerFilters({ tab: activeTab, stage: e.target.value });
                }}
                className="py-1.5 px-2.5 border border-gray-200 rounded-lg bg-gray-50 font-medium"
              >
                <option value="all">All Flow Stages</option>
                <option value="scheduled">Scheduled (Lineup)</option>
                <option value="done">Interview Happened (Done)</option>
                <option value="passed">Passed</option>
                <option value="failed">Failed</option>
                <option value="no_show">No Show</option>
                <option value="joined">Joined</option>
              </select>
            </div>
          </div>
        )}

        {/* TAB 2: Interview Pipeline */}
        {activeTab === "interview_flow" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 border-b border-gray-200 text-[10px] font-bold uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-2.5 cursor-pointer hover:text-blue-700" onClick={() => toggleSort(setLineupSort, "date")}>
                      <span className="inline-flex items-center gap-1">Date &amp; Time <ArrowUpDown className="w-3 h-3" /></span>
                    </th>
                    <th className="px-3 py-2.5 cursor-pointer hover:text-blue-700" onClick={() => toggleSort(setLineupSort, "scheduler")}>
                      <span className="inline-flex items-center gap-1">Scheduled By <ArrowUpDown className="w-3 h-3" /></span>
                    </th>
                    <th className="px-3 py-2.5">Candidate</th>
                    <th className="px-3 py-2.5 cursor-pointer hover:text-blue-700" onClick={() => toggleSort(setLineupSort, "company")}>
                      <span className="inline-flex items-center gap-1">Company &amp; Role <ArrowUpDown className="w-3 h-3" /></span>
                    </th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Result</th>
                    <th className="px-3 py-2.5">Joining</th>
                    <th className="px-3 py-2.5 text-right">Joining Form &amp; Letter</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sortedInterviewLineups.length === 0 ? (
                    <tr><td colSpan={8} className="px-4 py-10 text-center text-gray-400">No interview lineups found for selected filter.</td></tr>
                  ) : (
                    sortedInterviewLineups.map((row) => (
                      <tr
                        key={row.uuid}
                        onClick={() => openDrilldown({
                          title: `${row.candidate_name} — ${row.company_name}`,
                          subtitle: `Scheduled by ${row.scheduled_by || row.recruiter_name} • ${row.interview_date_label}`,
                          customRows: [row],
                        })}
                        className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                      >
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className="font-bold text-gray-900 block">{row.interview_date_label}</span>
                          <span className="text-[11px] text-gray-500">{row.interview_time}</span>
                        </td>
                        <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openDrilldown({ title: `Recruiter: ${row.recruiter_name || row.scheduled_by}`, recruiterName: row.recruiter_name })}
                            className="font-bold text-blue-700 hover:underline text-left cursor-pointer block"
                          >
                            {row.scheduled_by || row.recruiter_name}
                          </button>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-bold text-gray-900">{row.candidate_name}</p>
                          <p className="text-[11px] text-gray-500">{row.candidate_phone || "—"}</p>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-bold text-gray-800">{row.company_name}</p>
                          <p className="text-[11px] text-gray-500">{row.job_title}</p>
                        </td>
                        <td className="px-3 py-2.5 uppercase font-bold text-[10px]">{(row.status || "").replace("_", " ")}</td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            row.result === "passed"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : row.result === "failed"
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-slate-100 text-slate-600"
                          }`}>
                            {row.result}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          {row.joining ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-teal-50 text-teal-700 border border-teal-200">
                              {row.joining.joining_status.replace("_", " ")}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-[11px]">Pending</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openJoiningForPipeline(row)}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg font-bold text-[11px] cursor-pointer"
                          >
                            <ClipboardCheck className="w-3 h-3" />
                            <span>{row.joining ? "Edit Joining" : "Fill Joining"}</span>
                          </button>
                          {row.joining?.uuid && (
                            <a
                              href={route("admin.recruiter-pipeline.joinings.letter", row.joining.uuid)}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px]"
                            >
                              <FileText className="w-3 h-3" /> Letter
                            </a>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Recruiter Summary */}
        {activeTab === "recruiters" && (
          <div className="space-y-2.5">
            {recruiterStats.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-xs text-gray-400">
                No recruiter activity for this period.
              </div>
            ) : (
              recruiterStats.map((r) => (
                <div key={r.recruiter_name} className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-2xs space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => openDrilldown({ title: `${r.recruiter_name} — All Lineups (${r.total_lineups})`, subtitle: `Pass Conversion Rate: ${r.pass_rate}%`, recruiterName: r.recruiter_name })}
                      className="text-left group cursor-pointer"
                    >
                      <h4 className="text-sm font-black text-gray-900 group-hover:text-blue-700 inline-flex items-center gap-1">
                        <span>{r.recruiter_name}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                      </h4>
                      <p className="text-[11px] text-gray-500">Pass Conversion Rate: <strong className="text-emerald-700">{r.pass_rate}%</strong></p>
                    </button>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {[
                        { key: "all", label: `Lineups: ${r.total_lineups}`, cls: "bg-blue-50 text-blue-700 border-blue-200" },
                        { key: "conducted", label: `Conducted: ${r.conducted}`, cls: "bg-purple-50 text-purple-700 border-purple-200" },
                        { key: "passed", label: `Passed: ${r.passed}`, cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                        { key: "failed", label: `Failed: ${r.failed}`, cls: "bg-rose-50 text-rose-700 border-rose-200" },
                        { key: "joined", label: `Joined: ${r.joined}`, cls: "bg-teal-50 text-teal-700 border-teal-200" },
                      ].map((pill) => (
                        <button
                          key={pill.key}
                          type="button"
                          onClick={() => openDrilldown({ title: `${r.recruiter_name} — ${pill.label}`, recruiterName: r.recruiter_name, filterType: pill.key })}
                          className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${pill.cls}`}
                        >
                          {pill.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="border-t border-gray-100 pt-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1.5">Companies Sent To:</p>
                    <div className="flex flex-wrap gap-2">
                      {(r.companies_sent || []).map((cs) => (
                        <button
                          key={cs.company_name}
                          type="button"
                          onClick={() => openDrilldown({ title: cs.company_name, subtitle: `Sent by ${r.recruiter_name}`, recruiterName: r.recruiter_name, companyName: cs.company_name })}
                          className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200 text-xs text-left cursor-pointer"
                        >
                          <div className="font-bold text-gray-900">{cs.company_name}</div>
                          <span className="text-gray-500 text-[11px]">Sent: {cs.sent_count} · Pass: {cs.passed} · Joined: {cs.joined}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: Company Breakdown */}
        {activeTab === "companies" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 border-b border-gray-200 text-[10px] font-bold uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-2.5">Company</th>
                    <th className="px-3 py-2.5">Candidates Sent</th>
                    <th className="px-3 py-2.5">Conducted</th>
                    <th className="px-3 py-2.5">Passed</th>
                    <th className="px-3 py-2.5">Joined</th>
                    <th className="px-3 py-2.5">Recruiters</th>
                    <th className="px-3 py-2.5">Latest Interview</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {companyStats.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No company activity for this period.</td></tr>
                  ) : (
                    companyStats.map((c) => (
                      <tr
                        key={c.company_name}
                        onClick={() => openDrilldown({ title: `${c.company_name} — Candidates`, subtitle: `Recruiters: ${(c.recruiters || []).join(", ")}`, companyName: c.company_name })}
                        className="hover:bg-blue-50/40 cursor-pointer"
                      >
                        <td className="px-3 py-2.5 font-bold text-gray-900">{c.company_name}</td>
                        <td className="px-3 py-2.5 font-bold text-blue-700">{c.sent_count}</td>
                        <td className="px-3 py-2.5 font-bold text-purple-700">{c.conducted}</td>
                        <td className="px-3 py-2.5 font-bold text-emerald-700">{c.passed}</td>
                        <td className="px-3 py-2.5 font-bold text-teal-700">{c.joined}</td>
                        <td className="px-3 py-2.5 text-gray-600">{(c.recruiters || []).join(", ")}</td>
                        <td className="px-3 py-2.5 text-gray-500">{c.latest_date || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: Unified Joining Records */}
        {activeTab === "joinings" && (
          <div className="space-y-3">
            <div className="bg-white rounded-xl border border-gray-200 p-3 flex flex-wrap gap-2 items-center text-xs">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={joiningSearch}
                  onChange={(e) => setJoiningSearch(e.target.value)}
                  placeholder="Search candidate, company, phone, designation..."
                  className="w-full pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg"
                />
              </div>
              <select
                value={joiningSchedulerFilter}
                onChange={(e) => setJoiningSchedulerFilter(e.target.value)}
                className="py-1.5 px-2.5 border border-gray-200 rounded-lg bg-gray-50 font-medium"
              >
                <option value="all">All Staff / Recruiters</option>
                {joiningSchedulers.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select
                value={joiningCompanyFilter}
                onChange={(e) => setJoiningCompanyFilter(e.target.value)}
                className="py-1.5 px-2.5 border border-gray-200 rounded-lg bg-gray-50 font-medium"
              >
                <option value="all">All Companies</option>
                {joiningCompanies.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 border-b border-gray-200 text-[10px] font-bold uppercase text-gray-600">
                    <tr>
                      <th className="px-3 py-2.5 cursor-pointer" onClick={() => toggleSort(setJoiningSort, "date")}>
                        <span className="inline-flex items-center gap-1">Joining Date <ArrowUpDown className="w-3 h-3" /></span>
                      </th>
                      <th className="px-3 py-2.5">Candidate</th>
                      <th className="px-3 py-2.5 cursor-pointer" onClick={() => toggleSort(setJoiningSort, "company")}>
                        <span className="inline-flex items-center gap-1">Company &amp; Role <ArrowUpDown className="w-3 h-3" /></span>
                      </th>
                      <th className="px-3 py-2.5 cursor-pointer" onClick={() => toggleSort(setJoiningSort, "scheduler")}>
                        <span className="inline-flex items-center gap-1">Added / Scheduled By <ArrowUpDown className="w-3 h-3" /></span>
                      </th>
                      <th className="px-3 py-2.5">Package &amp; Code</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Joining Letter</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {sortedJoinings.length === 0 ? (
                      <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-400">No joining records yet.</td></tr>
                    ) : (
                      sortedJoinings.map((j) => (
                        <tr key={j.uuid} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5 font-bold text-gray-900 whitespace-nowrap">{j.joining_date_label || "—"}</td>
                          <td className="px-3 py-2.5">
                            <p className="font-bold text-gray-900">{j.candidate_name}</p>
                            <p className="text-[11px] text-gray-500">{j.candidate_phone || "—"}</p>
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="font-bold text-gray-900">{j.company_name}</p>
                            <p className="text-[11px] text-gray-500">{j.designation}</p>
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-blue-800">{j.scheduled_by || j.recruiter_name}</td>
                          <td className="px-3 py-2.5">
                            <span className="font-semibold text-emerald-700 block">{j.salary_package || "—"}</span>
                            {j.employee_code && <span className="text-[10px] text-gray-400">{j.employee_code}</span>}
                          </td>
                          <td className="px-3 py-2.5 uppercase font-bold text-[10px]">
                            <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                              {(j.joining_status || "").replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <a
                              href={j.joining_letter_url || route("admin.recruiter-pipeline.joinings.letter", j.uuid)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-bold text-[11px]"
                            >
                              <FileText className="w-3 h-3" /> PDF
                            </a>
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
      </div>

      {/* Add / Edit Lineup Modal */}
      {formModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-black text-gray-900">
                  {formModal.mode === "edit" ? "Edit Lineup Candidate" : "Add Candidate to Lineup (Also Adds to Users)"}
                </h3>
                <p className="text-[11px] text-gray-500">Duplicate mobile number aur email automatically block honge.</p>
              </div>
              <button type="button" onClick={() => setFormModal(null)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitLineup} className="p-6 space-y-4 text-xs">
              {Object.keys(errors).length > 0 && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Please fix the following errors:</span>
                  </div>
                  {Object.entries(errors).map(([k, v]) => (
                    <p key={k} className="pl-5">• {Array.isArray(v) ? v[0] : v}</p>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Full Name *</label>
                  <input type="text" required value={data.name} onChange={(e) => setData("name", e.target.value)} className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                  {errors.name && <p className="text-red-600 mt-0.5">{errors.name}</p>}
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">10-Digit Mobile No *</label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={data.phone}
                    onChange={(e) => setData("phone", e.target.value.replace(/\D+/g, "").slice(0, 10))}
                    placeholder="9876543210"
                    className={`w-full h-9 px-3 border rounded-xl ${errors.phone ? "border-red-500 bg-red-50/40" : "border-gray-200"}`}
                  />
                  {errors.phone && <p className="text-red-600 mt-0.5 font-semibold">{errors.phone}</p>}
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Email (Duplicate Checked)</label>
                  <input
                    type="email"
                    value={data.email}
                    onChange={(e) => setData("email", e.target.value)}
                    placeholder="candidate@example.com"
                    className={`w-full h-9 px-3 border rounded-xl ${errors.email ? "border-red-500 bg-red-50/40" : "border-gray-200"}`}
                  />
                  {errors.email && <p className="text-red-600 mt-0.5 font-semibold">{errors.email}</p>}
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Date of Birth *</label>
                  <input type="date" required max={maxDobString} value={data.dob} onChange={(e) => setData("dob", e.target.value)} className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                  {errors.dob && <p className="text-red-600 mt-0.5">{errors.dob}</p>}
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Qualification *</label>
                  <select value={data.qualification} onChange={(e) => setData("qualification", e.target.value)} className="w-full h-9 px-3 border border-gray-200 rounded-xl bg-white">
                    {QUALIFICATIONS.map((q) => <option key={q} value={q}>{q}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">State *</label>
                  <select value={data.state} onChange={(e) => setData("state", e.target.value)} className="w-full h-9 px-3 border border-gray-200 rounded-xl bg-white">
                    {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">City *</label>
                  <input type="text" required value={data.city} onChange={(e) => setData("city", e.target.value)} placeholder="Jaipur" className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Area / Locality *</label>
                  <input type="text" required value={data.area} onChange={(e) => setData("area", e.target.value)} placeholder="Malviya Nagar" className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Job Title / Target Role</label>
                  <input type="text" value={data.jobTitle} onChange={(e) => setData("jobTitle", e.target.value)} placeholder="Sales Executive / Telecaller" className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Experience</label>
                  <input type="text" value={data.experience} onChange={(e) => setData("experience", e.target.value)} placeholder="Fresher / 2 Years" className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Category</label>
                  <select value={data.category} onChange={(e) => setData("category", e.target.value)} className="w-full h-9 px-3 border border-gray-200 rounded-xl bg-white">
                    <option value="">-- Optional Category --</option>
                    {categories.map((c) => <option key={c.uuid} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Lineup Company</label>
                  <input
                    type="text"
                    list="lineup-companies-list"
                    value={data.company_name}
                    onChange={(e) => setData("company_name", e.target.value)}
                    placeholder="Select or type company name"
                    className="w-full h-9 px-3 border border-gray-200 rounded-xl"
                  />
                  <datalist id="lineup-companies-list">
                    {companies.map((c) => <option key={c.uuid} value={c.name} />)}
                  </datalist>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Lineup Date</label>
                  <input type="date" value={data.lineup_date} onChange={(e) => setData("lineup_date", e.target.value)} className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Lineup Status</label>
                  <select value={data.status} onChange={(e) => setData("status", e.target.value)} className="w-full h-9 px-3 border border-gray-200 rounded-xl bg-white">
                    {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
              </div>

              {/* Added By & Reference Attribution */}
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-indigo-950 text-[11px]">
                    Added By (Auto): {currentAdmin?.name} ({(currentAdmin?.role || "").replace("_", " ")})
                  </span>
                  {currentAdmin?.referral_code && (
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-indigo-200 text-indigo-700">
                      Your Code: {currentAdmin.referral_code}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-indigo-900 mb-1">Reference By (Staff / Admin)</label>
                    {canPickOtherReference ? (
                      <select
                        value={data.referred_by_admin_id}
                        onChange={(e) => {
                          const uuid = e.target.value;
                          const matched = referralAdmins.find((a) => String(a.uuid) === String(uuid));
                          setData((prev) => ({
                            ...prev,
                            referred_by_admin_id: uuid,
                            referral_code: matched?.referral_code || "",
                          }));
                        }}
                        className="w-full h-9 px-3 border border-indigo-200 rounded-xl bg-white"
                      >
                        <option value={currentAdmin?.uuid || ""}>
                          {currentAdmin?.name || "Self"} (Default - Logged In)
                        </option>
                        {referralAdmins
                          .filter((a) => String(a.uuid) !== String(currentAdmin?.uuid))
                          .map((a) => (
                            <option key={a.uuid} value={a.uuid}>
                              {a.name} ({(a.role || "").replace("_", " ")}) {a.referral_code ? `— ${a.referral_code}` : ""}
                            </option>
                          ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        readOnly
                        value={`${currentAdmin?.name || "Self"} (${(currentAdmin?.role || "").replace("_", " ")})`}
                        className="w-full h-9 px-3 border border-indigo-200 rounded-xl bg-white/70 text-gray-700 cursor-not-allowed font-semibold"
                      />
                    )}
                    {errors.referred_by_admin_id && <p className="text-red-600 mt-0.5">{errors.referred_by_admin_id}</p>}
                  </div>
                  <div>
                    <label className="block font-bold text-indigo-900 mb-1">Reference / Referral Code</label>
                    <input
                      type="text"
                      readOnly={!canPickOtherReference}
                      value={data.referral_code}
                      onChange={(e) => {
                        const code = e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);
                        const matched = referralAdmins.find((a) => (a.referral_code || "").toUpperCase() === code);
                        setData((prev) => ({
                          ...prev,
                          referral_code: code,
                          referred_by_admin_id: matched ? matched.uuid : prev.referred_by_admin_id,
                        }));
                      }}
                      placeholder="Auto-filled from staff referral code"
                      className={`w-full h-9 px-3 border border-indigo-200 rounded-xl font-mono uppercase ${canPickOtherReference ? "bg-white" : "bg-white/70 text-gray-700 cursor-not-allowed"}`}
                    />
                    {errors.referral_code && <p className="text-red-600 mt-0.5">{errors.referral_code}</p>}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Remarks</label>
                <textarea rows={2} value={data.remarks} onChange={(e) => setData("remarks", e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button type="button" onClick={() => setFormModal(null)} className="px-4 py-2 border border-gray-200 rounded-xl font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={processing} className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-50">
                  {processing ? "Saving..." : (formModal.mode === "edit" ? "Update Lineup" : "Save to Lineup & Users")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Unified Joining Form Modal (Direct Lineups + Pipeline Interviews + Standalone) */}
      {joiningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-xs">
          <form onSubmit={handleSubmitJoining} className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-gray-100 overflow-hidden text-xs">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-black text-gray-900">Joining Form &amp; Joining Letter</h3>
                <p className="text-[11px] text-emerald-700 font-semibold">
                  {joiningModal.mode === "lineup" && joiningModal.lineupItem
                    ? `${joiningModal.lineupItem.name} (${joiningModal.lineupItem.phone})`
                    : "Fill Joining Details & Generate Joining Letter directly ✓"}
                </p>
              </div>
              <button type="button" onClick={() => setJoiningModal(null)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="p-6 space-y-3 max-h-[75vh] overflow-y-auto">
              {Object.keys(joiningErrors).length > 0 && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 space-y-1">
                  {Object.entries(joiningErrors).map(([k, v]) => (
                    <p key={k}>• {Array.isArray(v) ? v[0] : v}</p>
                  ))}
                </div>
              )}

              {joiningModal.mode === "pipeline" && !joiningModal.row && passedInterviews.length > 0 && (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <label className="block font-bold text-emerald-900 mb-1 text-[11px]">Quick-Fill from Interview Candidate (Optional)</label>
                  <select
                    value={joiningData.interview_uuid}
                    onChange={(e) => handleSelectInterviewQuickFill(e.target.value)}
                    className="w-full py-1.5 pl-3 pr-8 border border-emerald-300 rounded-lg bg-white text-xs"
                  >
                    <option value="">-- Enter Details Manually or Choose Candidate --</option>
                    {passedInterviews.map((iv) => (
                      <option key={iv.uuid} value={iv.uuid}>
                        {iv.candidate_name} ({iv.candidate_phone || "No Phone"}) — {iv.company_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {joiningModal.mode === "pipeline" && (
                  <>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Candidate Name *</label>
                      <input type="text" required value={joiningData.candidate_name} onChange={(e) => setJoiningData({ ...joiningData, candidate_name: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Candidate Phone</label>
                      <input type="text" value={joiningData.candidate_phone} onChange={(e) => setJoiningData({ ...joiningData, candidate_phone: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                    </div>
                  </>
                )}
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Company Name *</label>
                  <input type="text" required value={joiningData.company_name} onChange={(e) => setJoiningData({ ...joiningData, company_name: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Joined Designation *</label>
                  <input type="text" required value={joiningData.designation} onChange={(e) => setJoiningData({ ...joiningData, designation: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Joining Date *</label>
                  <input type="date" required value={joiningData.joining_date} onChange={(e) => setJoiningData({ ...joiningData, joining_date: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Joining Status *</label>
                  <select value={joiningData.joining_status} onChange={(e) => setJoiningData({ ...joiningData, joining_status: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-xl bg-white">
                    <option value="joined">Joined</option>
                    <option value="offer_accepted">Offer Accepted</option>
                    <option value="pending_joining">Pending Joining</option>
                    <option value="backed_out">Backed Out</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Salary Package</label>
                  <input type="text" value={joiningData.salary_package} onChange={(e) => setJoiningData({ ...joiningData, salary_package: e.target.value })} placeholder="₹20,000 / month" className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Employee Code</label>
                  <input type="text" value={joiningData.employee_code} onChange={(e) => setJoiningData({ ...joiningData, employee_code: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-gray-700 mb-1">Work Location</label>
                  <input type="text" value={joiningData.work_location} onChange={(e) => setJoiningData({ ...joiningData, work_location: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-xl" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-gray-700 mb-1">Remarks</label>
                  <textarea rows={2} value={joiningData.remarks} onChange={(e) => setJoiningData({ ...joiningData, remarks: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-2 bg-slate-50">
              <button type="button" onClick={() => setJoiningModal(null)} className="px-4 py-2 border border-gray-200 rounded-xl font-bold cursor-pointer">Cancel</button>
              <button type="submit" disabled={savingJoining} className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-50">
                {savingJoining ? "Saving..." : "Save Joining & Enable PDF"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Drilldown Candidate Modal */}
      {drilldown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-gray-200 max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-extrabold text-gray-900">{drilldown.title}</h3>
                {drilldown.subtitle && <p className="text-[11px] text-gray-500 mt-0.5">{drilldown.subtitle}</p>}
              </div>
              <button type="button" onClick={() => setDrilldown(null)} className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto flex-1">
              {(!drilldown.rows || drilldown.rows.length === 0) ? (
                <p className="text-center py-10 text-xs text-gray-400">No candidates in this category.</p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-gray-200 text-[10px] uppercase text-gray-600">
                    <tr>
                      <th className="px-3 py-2">Candidate</th>
                      <th className="px-3 py-2">Company &amp; Role</th>
                      <th className="px-3 py-2">Recruiter</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Status / Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {drilldown.rows.map((r) => (
                      <tr key={r.uuid} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-bold text-gray-900">
                          {r.candidate_name}
                          <div className="text-[10px] font-normal text-gray-500">{r.candidate_phone || "—"}</div>
                        </td>
                        <td className="px-3 py-2">
                          <span className="font-semibold text-gray-800 block">{r.company_name}</span>
                          <span className="text-[10px] text-gray-500">{r.job_title}</span>
                        </td>
                        <td className="px-3 py-2 text-blue-700 font-semibold">{r.scheduled_by || r.recruiter_name}</td>
                        <td className="px-3 py-2 text-gray-600">{r.interview_date_label || "—"}</td>
                        <td className="px-3 py-2 uppercase font-bold text-[10px]">
                          {(r.status || "").replace("_", " ")} · {r.result}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

Lineups.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
