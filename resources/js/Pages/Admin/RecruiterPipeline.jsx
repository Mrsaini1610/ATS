import React, { useState, useMemo } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import { Head, router, usePage } from "@inertiajs/react";
import {
  Users,
  Calendar,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  Building2,
  UserCheck,
  Filter,
  Plus,
  X,
  TrendingUp,
  Briefcase,
  ClipboardCheck,
  Download,
  Lock,
  FileText,
  AlertCircle,
  ArrowUpDown,
  ChevronRight,
  Search,
} from "lucide-react";

export default function RecruiterPipeline({
  lineups = [],
  passedInterviews = [],
  recruiterStats = [],
  companyStats = [],
  joinings = [],
  metrics = {},
  recruitersList = [],
  companiesList = [],
  filters = {},
}) {
  const { auth } = usePage().props;
  const admin = auth?.admin;
  const perms = admin?.permissions || [];
  const can = (perm) => admin?.role === "super_admin" || perms.includes(perm);
  const canManageJoining = can("manage_joining_forms") || can("update_application_status") || can("status_interviews");
  const canExportPipeline = can("export_recruiter_pipeline") || can("view_recruiter_pipeline") || can("view_all_recruiter_pipeline") || can("view_interviews") || can("view_all_interviews");
  const [period, setPeriod] = useState(filters.period || "month");
  const [date, setDate] = useState(filters.date || new Date().toISOString().split("T")[0]);
  const [month, setMonth] = useState(filters.month || new Date().toISOString().slice(0, 7));
  const [fromDate, setFromDate] = useState(filters.from_date || "");
  const [toDate, setToDate] = useState(filters.to_date || "");
  const [recruiter, setRecruiter] = useState(filters.recruiter || "all");
  const [company, setCompany] = useState(filters.company || "all");
  const [stage, setStage] = useState(filters.stage || "all");

  const [activeView, setActiveView] = useState("lineups"); // lineups | recruiters | companies | joinings
  const [lineupSort, setLineupSort] = useState({ field: "date", dir: "desc" }); // date | scheduler | company
  const [joiningSort, setJoiningSort] = useState({ field: "date", dir: "desc" }); // date | scheduler | company
  const [joiningSchedulerFilter, setJoiningSchedulerFilter] = useState("all");
  const [joiningCompanyFilter, setJoiningCompanyFilter] = useState("all");
  const [joiningSearch, setJoiningSearch] = useState("");
  const [drilldown, setDrilldown] = useState(null); // { title, subtitle, rows }
  const [joiningModal, setJoiningModal] = useState(null);
  const [savingJoining, setSavingJoining] = useState(false);

  const openDrilldown = ({ title, subtitle = "", recruiterName = null, companyName = null, filterType = "all", customRows = null }) => {
    const base = customRows ?? lineups.filter((row) => {
      if (recruiterName && (row.recruiter_name || "").toLowerCase() !== recruiterName.toLowerCase()) {
        return false;
      }
      if (companyName && (row.company_name || "").toLowerCase() !== companyName.toLowerCase()) {
        return false;
      }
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

  const toggleSort = (setter, field) => {
    setter((prev) => ({
      field,
      dir: prev.field === field && prev.dir === "asc" ? "desc" : "asc",
    }));
  };

  const sortedLineups = useMemo(() => {
    const arr = [...lineups];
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
  }, [lineups, lineupSort]);

  const joiningSchedulers = useMemo(() => {
    return Array.from(new Set(joinings.map((j) => j.scheduled_by || j.recruiter_name).filter(Boolean))).sort();
  }, [joinings]);

  const joiningCompanies = useMemo(() => {
    return Array.from(new Set(joinings.map((j) => j.company_name).filter(Boolean))).sort();
  }, [joinings]);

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

  const [joiningForm, setJoiningForm] = useState({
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

  const applyFilter = (overrides = {}) => {
    const query = {
      period: overrides.period ?? period,
      date: overrides.date ?? date,
      month: overrides.month ?? month,
      from_date: overrides.from_date ?? fromDate,
      to_date: overrides.to_date ?? toDate,
      recruiter: overrides.recruiter ?? recruiter,
      company: overrides.company ?? company,
      stage: overrides.stage ?? stage,
    };
    router.get(route("admin.recruiter-pipeline.index"), query, {
      preserveScroll: true,
      preserveState: true,
    });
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

  const handleSelectPassedInterview = (interviewUuid) => {
    const iv = passedInterviews.find((x) => x.uuid === interviewUuid);
    if (!iv) {
      setJoiningForm((prev) => ({ ...prev, interview_uuid: "" }));
      return;
    }
    setJoiningForm((prev) => ({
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

  const openJoiningForRow = (row = null) => {
    if (row) {
      if (row.result !== "passed") {
        return;
      }
      setJoiningForm({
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
      const firstPassed = passedInterviews[0] || null;
      setJoiningForm({
        interview_uuid: firstPassed?.uuid || "",
        candidate_name: firstPassed?.candidate_name || "",
        candidate_phone: firstPassed?.candidate_phone || "",
        candidate_email: firstPassed?.candidate_email || "",
        recruiter_uuid: firstPassed?.recruiter_uuid || "",
        recruiter_name: firstPassed?.recruiter_name || "",
        company_uuid: firstPassed?.company_uuid || "",
        company_name: firstPassed?.company_name || "",
        job_title: firstPassed?.job_title || "",
        designation: firstPassed?.job_title || "",
        employee_code: "",
        salary_package: "",
        joining_date: new Date().toISOString().split("T")[0],
        work_location: "",
        joining_status: "joined",
        remarks: "",
      });
    }
    setJoiningModal(true);
  };

  const submitJoining = (e) => {
    e.preventDefault();
    setSavingJoining(true);
    router.post(route("admin.recruiter-pipeline.joinings.store"), joiningForm, {
      preserveScroll: true,
      onSuccess: () => setJoiningModal(false),
      onFinish: () => setSavingJoining(false),
    });
  };

  return (
    <>
      <Head title="Recruiter Pipeline & Joining Tracker - ATS TECHNOLOGY PVT LTD" />
      <div className="p-4 sm:p-5 lg:p-6 max-w-7xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              <span>Recruiter → Lineup → Pass → Joining Pipeline</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Day / Week / Month lineup analytics, company-wise candidate submissions, pass rate &amp; joining records.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canManageJoining && (
              <button
                type="button"
                onClick={() => openJoiningForRow(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Joining Form</span>
              </button>
            )}
            {canExportPipeline && (
              <>
                <button
                  type="button"
                  onClick={() => triggerExport("xlsx")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Export Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerExport("csv")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Metrics Strip (Clickable to view candidate list) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { key: "all", label: "Total Lineups", value: metrics.total_lineups || 0, color: "text-blue-700 bg-blue-50 border-blue-200 hover:border-blue-400" },
            { key: "scheduled", label: "Scheduled", value: metrics.scheduled || 0, color: "text-indigo-700 bg-indigo-50 border-indigo-200 hover:border-indigo-400" },
            { key: "conducted", label: "Interview Happened", value: metrics.conducted || 0, color: "text-purple-700 bg-purple-50 border-purple-200 hover:border-purple-400" },
            { key: "passed", label: "Passed", value: metrics.passed || 0, color: "text-emerald-700 bg-emerald-50 border-emerald-200 hover:border-emerald-400" },
            { key: "failed", label: "Failed", value: metrics.failed || 0, color: "text-rose-700 bg-rose-50 border-rose-200 hover:border-rose-400" },
            { key: "joined", label: "Joined", value: metrics.joined || 0, color: "text-teal-700 bg-teal-50 border-teal-200 hover:border-teal-400" },
          ].map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={() => openDrilldown({ title: `${m.label} (${m.value})`, subtitle: "Filtered candidates in current pipeline window", filterType: m.key })}
              className={`rounded-xl border px-3 py-2.5 text-left transition cursor-pointer shadow-2xs ${m.color}`}
              title={`Click to view ${m.label} list`}
            >
              <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">{m.label}</p>
              <p className="text-xl font-black mt-0.5 leading-tight">{m.value}</p>
            </button>
          ))}
        </div>

        {/* Compact Day / Week / Month + Recruiter + Company Filters */}
        <div className="bg-white rounded-xl border border-gray-200 p-2.5 shadow-2xs space-y-2">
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
                  applyFilter({ period: p.id });
                }}
                className={`h-7 px-2.5 rounded-md font-semibold transition cursor-pointer text-[11px] ${period === p.id ? "bg-blue-600 text-white shadow-2xs" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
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
                  applyFilter({ period, date: e.target.value });
                }}
                className="py-1 px-2 border border-gray-200 rounded-md font-medium font-sans text-xs leading-normal text-gray-700 bg-white outline-none focus:ring-1 focus:ring-blue-500"
              />
            )}
            {period === "month" && (
              <input
                type="month"
                value={month}
                onChange={(e) => {
                  setMonth(e.target.value);
                  applyFilter({ period: "month", month: e.target.value });
                }}
                className="py-1 px-2 border border-gray-200 rounded-md font-medium font-sans text-xs leading-normal text-gray-700 bg-white outline-none focus:ring-1 focus:ring-blue-500"
              />
            )}
            {period === "range" && (
              <div className="flex items-center gap-1 flex-wrap">
                <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="py-1 px-2 border border-gray-200 rounded-md text-xs leading-normal font-sans" />
                <span className="text-gray-400">to</span>
                <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="py-1 px-2 border border-gray-200 rounded-md text-xs leading-normal font-sans" />
                <button type="button" onClick={() => applyFilter({ period: "range", from_date: fromDate, to_date: toDate })} className="py-1 px-2.5 bg-blue-600 text-white rounded-md font-semibold text-xs cursor-pointer">
                  Apply
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-gray-100">
            <select
              value={recruiter}
              onChange={(e) => {
                setRecruiter(e.target.value);
                applyFilter({ recruiter: e.target.value });
              }}
              className="w-full py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-gray-50 hover:bg-white text-xs leading-normal font-medium font-sans text-gray-700 outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Recruiters / Team Members</option>
              {recruitersList.map((r) => (
                <option key={r.uuid} value={r.uuid}>{r.name} ({r.role.replace("_", " ")})</option>
              ))}
            </select>

            <select
              value={company}
              onChange={(e) => {
                setCompany(e.target.value);
                applyFilter({ company: e.target.value });
              }}
              className="w-full py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-gray-50 hover:bg-white text-xs leading-normal font-medium font-sans text-gray-700 outline-none focus:ring-1 focus:ring-blue-500"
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
                applyFilter({ stage: e.target.value });
              }}
              className="w-full py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-gray-50 hover:bg-white text-xs leading-normal font-medium font-sans text-gray-700 outline-none focus:ring-1 focus:ring-blue-500"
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

        {/* Sub Views */}
        <div className="flex flex-wrap gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200 w-fit">
          {[
            { id: "lineups", label: `Lineup → Pass Flow (${lineups.length})` },
            { id: "recruiters", label: `Recruiter Report (${recruiterStats.length})` },
            { id: "companies", label: `Company-wise Breakdown (${companyStats.length})` },
            { id: "joinings", label: `Joining Records (${joinings.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveView(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${activeView === tab.id ? "bg-white text-blue-700 shadow-xs" : "text-gray-600 hover:text-gray-900"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* View 1: Lineups Flow */}
        {activeView === "lineups" && (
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
                    <th className="px-3 py-2.5 text-right">Joining Form</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sortedLineups.length === 0 ? (
                    <tr><td colSpan={8} className="px-4 py-10 text-center text-gray-400">No lineups found for selected filter.</td></tr>
                  ) : (
                    sortedLineups.map((row) => (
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
                            onClick={() => openDrilldown({
                              title: `Recruiter: ${row.recruiter_name || row.scheduled_by}`,
                              subtitle: "All candidates scheduled by this recruiter",
                              recruiterName: row.recruiter_name,
                            })}
                            className="font-bold text-blue-700 hover:underline text-left cursor-pointer block"
                            title="Click to see recruiter's full candidate list"
                          >
                            {row.scheduled_by || row.recruiter_name}
                          </button>
                          {row.recruiter_name && row.scheduled_by && row.recruiter_name !== row.scheduled_by && (
                            <span className="text-[10px] text-gray-500">Recruiter: {row.recruiter_name}</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-bold text-gray-900 block">{row.candidate_name}</span>
                          <span className="text-[11px] text-gray-500">{row.candidate_phone}</span>
                        </td>
                        <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openDrilldown({
                              title: `Company: ${row.company_name}`,
                              subtitle: "All candidates sent to this company",
                              companyName: row.company_name,
                            })}
                            className="font-bold text-gray-800 hover:text-blue-700 hover:underline text-left cursor-pointer block"
                            title="Click to view all candidates sent to this company"
                          >
                            {row.company_name}
                          </button>
                          <span className="text-[11px] text-gray-500">{row.job_title}</span>
                        </td>
                        <td className="px-3 py-2.5 uppercase font-bold text-[10px]">{row.status.replace("_", " ")}</td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${row.result === "passed" ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : row.result === "failed" ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-slate-100 text-slate-600"
                            }`}>
                            {row.result}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          {row.joining ? (
                            <div>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-teal-50 text-teal-700 border border-teal-200">
                                {row.joining.joining_status.replace("_", " ")}
                              </span>
                              <span className="block text-[10px] text-gray-500 mt-0.5">{row.joining.joining_date_label}</span>
                            </div>
                          ) : (
                            <span className="text-gray-400 text-[11px]">Pending</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1.5" onClick={(e) => e.stopPropagation()}>
                          {row.result !== "passed" ? (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-500 border border-gray-200 rounded-lg font-bold text-[10px] cursor-not-allowed"
                              title="Joining Letter / Joining Form tabhi banega jab interview PASS hoga"
                            >
                              <Lock className="w-3 h-3 text-amber-600" />
                              <span>Pass First</span>
                            </span>
                          ) : (
                            <>
                              {canManageJoining ? (
                                <button
                                  type="button"
                                  onClick={() => openJoiningForRow(row)}
                                  className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg font-bold text-[11px] cursor-pointer"
                                >
                                  <ClipboardCheck className="w-3 h-3" />
                                  <span>{row.joining ? "Edit Joining" : "Fill Joining"}</span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-gray-400">Read-Only</span>
                              )}
                              {row.joining?.uuid && (
                                <a
                                  href={route("admin.recruiter-pipeline.joinings.letter", row.joining.uuid)}
                                  className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px]"
                                  title="Download Official Joining Letter PDF"
                                >
                                  <FileText className="w-3 h-3" /> Letter
                                </a>
                              )}
                            </>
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

        {/* View 2: Recruiter Breakdown */}
        {activeView === "recruiters" && (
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
                      onClick={() => openDrilldown({
                        title: `${r.recruiter_name} — All Lineups (${r.total_lineups})`,
                        subtitle: `Pass Conversion Rate: ${r.pass_rate}%`,
                        recruiterName: r.recruiter_name,
                      })}
                      className="text-left group cursor-pointer"
                      title="Click to view all candidates scheduled by this recruiter"
                    >
                      <h4 className="text-sm font-black text-gray-900 group-hover:text-blue-700 inline-flex items-center gap-1">
                        <span>{r.recruiter_name}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-blue-600" />
                      </h4>
                      <p className="text-[11px] text-gray-500">Pass Conversion Rate: <strong className="text-emerald-700">{r.pass_rate}%</strong></p>
                    </button>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {[
                        { key: "all", label: `Lineups: ${r.total_lineups}`, cls: "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200" },
                        { key: "conducted", label: `Conducted: ${r.conducted}`, cls: "bg-purple-50 hover:bg-purple-100 text-purple-700 border-purple-200" },
                        { key: "passed", label: `Passed: ${r.passed}`, cls: "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200" },
                        { key: "failed", label: `Failed: ${r.failed}`, cls: "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200" },
                        { key: "joined", label: `Joined: ${r.joined}`, cls: "bg-teal-50 hover:bg-teal-100 text-teal-700 border-teal-200" },
                      ].map((pill) => (
                        <button
                          key={pill.key}
                          type="button"
                          onClick={() => openDrilldown({
                            title: `${r.recruiter_name} — ${pill.label}`,
                            subtitle: "Filtered candidate list",
                            recruiterName: r.recruiter_name,
                            filterType: pill.key,
                          })}
                          className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition ${pill.cls}`}
                        >
                          {pill.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="border-t border-gray-100 pt-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1.5">Companies Sent To (Click to view candidates):</p>
                    <div className="flex flex-wrap gap-2">
                      {r.companies_sent.map((cs) => (
                        <button
                          key={cs.company_name}
                          type="button"
                          onClick={() => openDrilldown({
                            title: cs.company_name,
                            subtitle: `Sent by ${r.recruiter_name} • ${cs.sent_count} candidate(s)`,
                            recruiterName: r.recruiter_name,
                            companyName: cs.company_name,
                          })}
                          className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 text-xs text-left cursor-pointer transition group"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-gray-900 group-hover:text-blue-700">{cs.company_name}</span>
                            <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-blue-600 shrink-0" />
                          </div>
                          <span className="text-gray-500 text-[11px]">Sent: <strong className="text-gray-800">{cs.sent_count}</strong> · Pass: <strong className="text-emerald-700">{cs.passed}</strong> · Joined: <strong className="text-teal-700">{cs.joined}</strong></span>
                          <span className="block text-[10px] text-gray-400">Last: {cs.last_sent_date}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* View 3: Company-wise Summary */}
        {activeView === "companies" && (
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
                        onClick={() => openDrilldown({
                          title: `${c.company_name} — All Candidates (${c.sent_count})`,
                          subtitle: `Recruiters: ${c.recruiters.join(", ")}`,
                          companyName: c.company_name,
                        })}
                        className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                      >
                        <td className="px-3 py-2.5 font-bold text-gray-900">
                          <span className="inline-flex items-center gap-1 hover:text-blue-700">
                            {c.company_name} <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                          </span>
                        </td>
                        <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openDrilldown({ title: `${c.company_name} — Sent (${c.sent_count})`, companyName: c.company_name, filterType: "all" })}
                            className="px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold cursor-pointer"
                          >
                            {c.sent_count}
                          </button>
                        </td>
                        <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openDrilldown({ title: `${c.company_name} — Conducted (${c.conducted})`, companyName: c.company_name, filterType: "conducted" })}
                            className="px-2 py-0.5 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold cursor-pointer"
                          >
                            {c.conducted}
                          </button>
                        </td>
                        <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openDrilldown({ title: `${c.company_name} — Passed (${c.passed})`, companyName: c.company_name, filterType: "passed" })}
                            className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold cursor-pointer"
                          >
                            {c.passed}
                          </button>
                        </td>
                        <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openDrilldown({ title: `${c.company_name} — Joined (${c.joined})`, companyName: c.company_name, filterType: "joined" })}
                            className="px-2 py-0.5 rounded-md bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold cursor-pointer"
                          >
                            {c.joined}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-gray-600">{c.recruiters.join(", ")}</td>
                        <td className="px-3 py-2.5 text-gray-500">{c.latest_date}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* View 4: Joining Records */}
        {activeView === "joinings" && (
          <div className="space-y-2.5">
            {/* Compact Filter & Sort Controls */}
            <div className="bg-white rounded-xl border border-gray-200 p-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={joiningSearch}
                    onChange={(e) => setJoiningSearch(e.target.value)}
                    placeholder="Search candidate, phone..."
                    className="py-1.5 pl-8 pr-2.5 w-44 sm:w-52 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white text-xs leading-normal font-medium font-sans text-gray-800 outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <select
                  value={joiningSchedulerFilter}
                  onChange={(e) => setJoiningSchedulerFilter(e.target.value)}
                  className="py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-gray-50 hover:bg-white text-xs leading-normal font-medium font-sans text-gray-700 outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="all">All Schedulers ({joiningSchedulers.length})</option>
                  {joiningSchedulers.map((s) => (
                    <option key={s} value={s}>By: {s}</option>
                  ))}
                </select>
                <select
                  value={joiningCompanyFilter}
                  onChange={(e) => setJoiningCompanyFilter(e.target.value)}
                  className="py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-gray-50 hover:bg-white text-xs leading-normal font-medium font-sans text-gray-700 outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="all">All Companies ({joiningCompanies.length})</option>
                  {joiningCompanies.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {(joiningSchedulerFilter !== "all" || joiningCompanyFilter !== "all" || joiningSearch !== "") && (
                  <button
                    type="button"
                    onClick={() => {
                      setJoiningSchedulerFilter("all");
                      setJoiningCompanyFilter("all");
                      setJoiningSearch("");
                    }}
                    className="py-1.5 px-2 text-rose-600 text-xs font-bold hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-gray-500">Sort:</span>
                <select
                  value={`${joiningSort.field}_${joiningSort.dir}`}
                  onChange={(e) => {
                    const [field, dir] = e.target.value.split("_");
                    setJoiningSort({ field, dir });
                  }}
                  className="py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-blue-50/70 text-blue-900 text-xs leading-normal font-semibold font-sans outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="date_desc">Joining Date (Newest)</option>
                  <option value="date_asc">Joining Date (Oldest)</option>
                  <option value="scheduler_asc">Scheduled By (A → Z)</option>
                  <option value="scheduler_desc">Scheduled By (Z → A)</option>
                  <option value="company_asc">Company (A → Z)</option>
                  <option value="company_desc">Company (Z → A)</option>
                </select>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px] table-auto">
                  <thead className="bg-slate-100 border-b border-gray-200 text-[10px] font-bold uppercase text-gray-600">
                    <tr>
                      <th className="px-2.5 py-2 cursor-pointer hover:text-blue-700 whitespace-nowrap" onClick={() => toggleSort(setJoiningSort, "date")}>
                        <span className="inline-flex items-center gap-1">Joining <ArrowUpDown className="w-3 h-3" /></span>
                      </th>
                      <th className="px-2.5 py-2">Candidate</th>
                      <th className="px-2.5 py-2 cursor-pointer hover:text-blue-700" onClick={() => toggleSort(setJoiningSort, "company")}>
                        <span className="inline-flex items-center gap-1">Company &amp; Role <ArrowUpDown className="w-3 h-3" /></span>
                      </th>
                      <th className="px-2.5 py-2 cursor-pointer hover:text-blue-700" onClick={() => toggleSort(setJoiningSort, "scheduler")}>
                        <span className="inline-flex items-center gap-1">Scheduled By <ArrowUpDown className="w-3 h-3" /></span>
                      </th>
                      <th className="px-2.5 py-2 whitespace-nowrap">Salary / Code</th>
                      <th className="px-2.5 py-2">Status</th>
                      <th className="px-2.5 py-2 text-right whitespace-nowrap">Letter</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {sortedJoinings.length === 0 ? (
                      <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400 text-xs">No joining form records match this filter.</td></tr>
                    ) : (
                      sortedJoinings.map((j) => {
                        const schedName = j.scheduled_by || j.recruiter_name || "Admin";
                        return (
                          <tr key={j.uuid} className="hover:bg-blue-50/30">
                            <td className="px-2.5 py-2 whitespace-nowrap">
                              <span className="font-bold text-gray-900 block">{j.joining_date_label || j.joining_date}</span>
                              {j.interview_date && (
                                <span className="text-[10px] text-gray-400">IV: {j.interview_date}</span>
                              )}
                            </td>
                            <td className="px-2.5 py-2">
                              <span className="font-bold text-gray-900 block leading-tight">{j.candidate_name}</span>
                              <span className="text-[10px] text-gray-500">{j.candidate_phone || "—"}</span>
                            </td>
                            <td className="px-2.5 py-2 max-w-[200px]">
                              <button
                                type="button"
                                onClick={() => setJoiningCompanyFilter(joiningCompanyFilter === j.company_name ? "all" : j.company_name)}
                                className="font-bold text-gray-900 hover:text-blue-700 hover:underline block text-left cursor-pointer leading-tight break-words"
                                title="Filter by this company"
                              >
                                {j.company_name}
                              </button>
                              <span className="text-[10px] text-gray-500 block leading-tight break-words">{j.designation}</span>
                            </td>
                            <td className="px-2.5 py-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setJoiningSchedulerFilter(joiningSchedulerFilter === schedName ? "all" : schedName)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-semibold text-[10px] cursor-pointer"
                                title="Filter by who scheduled this interview"
                              >
                                <UserCheck className="w-2.5 h-2.5 shrink-0" />
                                <span>{schedName}</span>
                              </button>
                              {j.recruiter_name && j.recruiter_name !== schedName && (
                                <span className="block text-[10px] text-gray-400 mt-0.5">Rec: {j.recruiter_name}</span>
                              )}
                            </td>
                            <td className="px-2.5 py-2 whitespace-nowrap">
                              <span className="block font-semibold text-emerald-700">{j.salary_package || "—"}</span>
                              {j.employee_code && <span className="text-[10px] text-gray-400">{j.employee_code}</span>}
                            </td>
                            <td className="px-2.5 py-2 whitespace-nowrap uppercase font-bold text-[10px]">
                              <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                                {j.joining_status.replace("_", " ")}
                              </span>
                            </td>
                            <td className="px-2.5 py-2 text-right whitespace-nowrap">
                              {j.can_generate_letter && j.joining_letter_url ? (
                                <a
                                  href={j.joining_letter_url}
                                  className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-bold text-[10px]"
                                  title="Download Joining Letter PDF"
                                >
                                  <FileText className="w-3 h-3" /> PDF
                                </a>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 text-gray-500 font-bold text-[10px]">
                                  <Lock className="w-2.5 h-2.5 text-amber-600" /> Locked
                                </span>
                              )}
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
      </div>

      {/* Drilldown Candidate List Modal (Clickable items across Lineup, Recruiter & Company tabs) */}
      {drilldown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-gray-200 max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-extrabold text-gray-900">{drilldown.title}</h3>
                {drilldown.subtitle && <p className="text-[11px] text-gray-500 mt-0.5">{drilldown.subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={() => setDrilldown(null)}
                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200/70 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto flex-1">
              {(!drilldown.rows || drilldown.rows.length === 0) ? (
                <div className="py-12 text-center text-xs text-gray-400">No candidates match this selection.</div>
              ) : (
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-100 border-b border-gray-200 text-[10px] font-bold uppercase text-gray-600 sticky top-0">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Candidate</th>
                      <th className="px-3 py-2">Company &amp; Role</th>
                      <th className="px-3 py-2">Scheduled By</th>
                      <th className="px-3 py-2">Status / Result</th>
                      <th className="px-3 py-2 text-right">Joining</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {drilldown.rows.map((row, idx) => (
                      <tr key={row.uuid || idx} className="hover:bg-blue-50/30">
                        <td className="px-3 py-2 text-gray-400 font-semibold">{idx + 1}</td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <span className="font-bold text-gray-900 block">{row.interview_date_label}</span>
                          <span className="text-[10px] text-gray-500">{row.interview_time}</span>
                        </td>
                        <td className="px-3 py-2">
                          <span className="font-bold text-gray-900 block">{row.candidate_name}</span>
                          <span className="text-[10px] text-gray-500">{row.candidate_phone}</span>
                        </td>
                        <td className="px-3 py-2">
                          <span className="font-bold text-gray-800 block">{row.company_name}</span>
                          <span className="text-[10px] text-gray-500">{row.job_title}</span>
                        </td>
                        <td className="px-3 py-2 font-semibold text-blue-700">{row.scheduled_by || row.recruiter_name}</td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <span className="uppercase font-bold text-[10px] text-gray-600 mr-1.5">{row.status.replace("_", " ")}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${row.result === "passed" ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : row.result === "failed" ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-slate-100 text-slate-600"
                            }`}>
                            {row.result}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          {row.joining ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-teal-50 text-teal-700 border border-teal-200">
                                {row.joining.joining_status.replace("_", " ")}
                              </span>
                              {row.joining.uuid && (
                                <a
                                  href={route("admin.recruiter-pipeline.joinings.letter", row.joining.uuid)}
                                  className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-bold"
                                >
                                  Letter
                                </a>
                              )}
                            </div>
                          ) : row.result === "passed" && canManageJoining ? (
                            <button
                              type="button"
                              onClick={() => {
                                setDrilldown(null);
                                openJoiningForRow(row);
                              }}
                              className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded font-bold text-[10px] cursor-pointer"
                            >
                              Fill Joining
                            </button>
                          ) : (
                            <span className="text-[10px] text-gray-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="px-4 py-2.5 border-t border-gray-100 bg-slate-50 flex items-center justify-between text-[11px]">
              <span className="text-gray-500">Total <strong>{drilldown.rows?.length || 0}</strong> record(s)</span>
              <button
                type="button"
                onClick={() => setDrilldown(null)}
                className="px-3 py-1 bg-white border border-gray-200 hover:bg-gray-100 rounded-lg font-bold text-gray-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Joining Form Modal */}
      {joiningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <form onSubmit={submitJoining} className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-black text-gray-900">Joining Form &amp; Joining Letter</h3>
                <p className="text-[11px] text-emerald-700 font-semibold">Allowed only for Interview Passed candidates ✓</p>
              </div>
              <button type="button" onClick={() => setJoiningModal(false)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-3 text-xs max-h-[75vh] overflow-y-auto">
              {passedInterviews.length === 0 ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Joining Letter / Form Locked</p>
                    <p className="text-[11px] mt-0.5">
                      Abhi kisi bhi candidate ka interview <strong>PASS</strong> mark nahi hua hai. Pehle Interviews / Lineup me candidate ko Pass karein, uske baad hi Joining Form aur Joining Letter banega.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <label className="block font-bold text-emerald-900 mb-1 text-[11px]">Select Passed Interview Candidate *</label>
                  <select
                    required
                    value={joiningForm.interview_uuid}
                    onChange={(e) => handleSelectPassedInterview(e.target.value)}
                    className="w-full py-1.5 pl-3 pr-8 border border-emerald-300 rounded-lg bg-white text-xs leading-normal font-medium font-sans text-gray-800"
                  >
                    <option value="">-- Choose Passed Candidate --</option>
                    {passedInterviews.map((iv) => (
                      <option key={iv.uuid} value={iv.uuid}>
                        {iv.candidate_name} ({iv.candidate_phone || "No Phone"}) — {iv.company_name} ({iv.job_title || "Role"}) • {iv.interview_date || "Passed"}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-[11px] text-gray-700">Candidate Name *</label>
                  <input type="text" required value={joiningForm.candidate_name} onChange={(e) => setJoiningForm({ ...joiningForm, candidate_name: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-[11px] text-gray-700">Candidate Phone</label>
                  <input type="text" value={joiningForm.candidate_phone} onChange={(e) => setJoiningForm({ ...joiningForm, candidate_phone: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-[11px] text-gray-700">Company Name *</label>
                  <input type="text" required value={joiningForm.company_name} onChange={(e) => setJoiningForm({ ...joiningForm, company_name: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-[11px] text-gray-700">Joined Designation *</label>
                  <input type="text" required value={joiningForm.designation} onChange={(e) => setJoiningForm({ ...joiningForm, designation: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-[11px] text-gray-700">Recruiter</label>
                  <input type="text" value={joiningForm.recruiter_name} onChange={(e) => setJoiningForm({ ...joiningForm, recruiter_name: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-[11px] text-gray-700">Joining Date *</label>
                  <input type="date" required value={joiningForm.joining_date} onChange={(e) => setJoiningForm({ ...joiningForm, joining_date: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-[11px] text-gray-700">Joining Status *</label>
                  <select value={joiningForm.joining_status} onChange={(e) => setJoiningForm({ ...joiningForm, joining_status: e.target.value })} className="w-full py-1.5 pl-3 pr-8 border border-gray-200 rounded-lg bg-white text-xs leading-normal font-medium font-sans text-gray-800">
                    <option value="joined">Joined</option>
                    <option value="offer_accepted">Offer Accepted</option>
                    <option value="pending_joining">Pending Joining</option>
                    <option value="backed_out">Backed Out</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1 text-[11px] text-gray-700">Salary Package</label>
                  <input type="text" value={joiningForm.salary_package} onChange={(e) => setJoiningForm({ ...joiningForm, salary_package: e.target.value })} placeholder="e.g. ₹22,000 / month" className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-[11px] text-gray-700">Employee Code</label>
                  <input type="text" value={joiningForm.employee_code} onChange={(e) => setJoiningForm({ ...joiningForm, employee_code: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-[11px] text-gray-700">Work Location</label>
                  <input type="text" value={joiningForm.work_location} onChange={(e) => setJoiningForm({ ...joiningForm, work_location: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1 text-[11px] text-gray-700">Remarks / Notes</label>
                <textarea rows={2} value={joiningForm.remarks} onChange={(e) => setJoiningForm({ ...joiningForm, remarks: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-sans" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-2 bg-slate-50">
              <button type="button" onClick={() => setJoiningModal(false)} className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-bold cursor-pointer">Cancel</button>
              <button
                type="submit"
                disabled={savingJoining || !joiningForm.interview_uuid || passedInterviews.length === 0}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                {savingJoining ? "Saving..." : "Save Joining Record"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

RecruiterPipeline.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
