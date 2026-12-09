import React, { useState, useMemo } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import { Head, router, usePage } from "@inertiajs/react";
import {
  FileText,
  Award,
  Plus,
  Download,
  Mail,
  Trash2,
  Search,
  Building2,
  User,
  CheckCircle2,
  Send,
  X,
  IndianRupee,
  Calendar,
} from "lucide-react";

const MONTHS = [
  { val: 1, label: "January" }, { val: 2, label: "February" }, { val: 3, label: "March" },
  { val: 4, label: "April" }, { val: 5, label: "May" }, { val: 6, label: "June" },
  { val: 7, label: "July" }, { val: 8, label: "August" }, { val: 9, label: "September" },
  { val: 10, label: "October" }, { val: 11, label: "November" }, { val: 12, label: "December" },
];

export default function HrDocuments({
  salarySlips = [],
  experienceLetters = [],
  candidates = [],
  companies = [],
}) {
  const { auth } = usePage().props;
  const admin = auth?.admin;
  const perms = admin?.permissions || [];
  const can = (perm) => admin?.role === "super_admin" || perms.includes(perm) || perms.includes("manage_hr_documents");

  const [activeTab, setActiveTab] = useState("salary"); // salary | experience
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [candidateFilter, setCandidateFilter] = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [emailModal, setEmailModal] = useState(null); // { type: 'salary'|'experience', item }
  const [emailInput, setEmailInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const now = new Date();
  const [salaryForm, setSalaryForm] = useState({
    candidate_uuid: "",
    candidate_name: "",
    candidate_email: "",
    candidate_phone: "",
    employee_code: "",
    designation: "",
    department: "",
    company_uuid: "",
    company_name: "ATS TECHNOLOGY PVT LTD",
    company_address: "Jaipur, Rajasthan, India",
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    working_days: 30,
    paid_days: 30,
    basic_salary: "",
    hra: 0,
    conveyance: 0,
    special_allowance: 0,
    bonus: 0,
    pf_deduction: 0,
    esi_deduction: 0,
    tds_deduction: 0,
    other_deductions: 0,
    bank_name: "",
    account_number: "",
    pan_number: "",
    uan_number: "",
    remarks: "",
    send_email: true,
  });

  const [expForm, setExpForm] = useState({
    candidate_uuid: "",
    candidate_name: "",
    candidate_email: "",
    candidate_phone: "",
    employee_code: "",
    designation: "",
    department: "",
    company_uuid: "",
    company_name: "ATS TECHNOLOGY PVT LTD",
    company_address: "Jaipur, Rajasthan, India",
    joining_date: "",
    relieving_date: new Date().toISOString().split("T")[0],
    issue_date: new Date().toISOString().split("T")[0],
    responsibilities_summary: "",
    performance_remarks: "",
    signatory_name: "Authorized Signatory",
    signatory_designation: "Human Resources Department",
    send_email: true,
  });

  const handleCandidateSelect = (uuid, mode) => {
    const c = candidates.find((x) => x.uuid === uuid);
    const updater = (prev) => ({
      ...prev,
      candidate_uuid: uuid,
      candidate_name: c ? c.name : prev.candidate_name,
      candidate_email: c?.email || prev.candidate_email,
      candidate_phone: c?.phone || prev.candidate_phone,
      designation: c?.job_title || prev.designation,
    });
    if (mode === "salary") setSalaryForm(updater);
    else setExpForm(updater);
  };

  const handleCompanySelect = (uuid, mode) => {
    if (!uuid) {
      const resetComp = (prev) => ({
        ...prev,
        company_uuid: "",
        company_name: "ATS TECHNOLOGY PVT LTD",
        company_address: "Jaipur, Rajasthan, India",
      });
      if (mode === "salary") setSalaryForm(resetComp);
      else setExpForm(resetComp);
      return;
    }
    const comp = companies.find((x) => x.uuid === uuid);
    if (!comp) return;
    const upd = (prev) => ({
      ...prev,
      company_uuid: comp.uuid,
      company_name: comp.name,
      company_address: comp.address || "",
    });
    if (mode === "salary") setSalaryForm(upd);
    else setExpForm(upd);
  };

  const liveSalarySummary = useMemo(() => {
    const gross =
      (parseFloat(salaryForm.basic_salary) || 0) +
      (parseFloat(salaryForm.hra) || 0) +
      (parseFloat(salaryForm.conveyance) || 0) +
      (parseFloat(salaryForm.special_allowance) || 0) +
      (parseFloat(salaryForm.bonus) || 0);
    const ded =
      (parseFloat(salaryForm.pf_deduction) || 0) +
      (parseFloat(salaryForm.esi_deduction) || 0) +
      (parseFloat(salaryForm.tds_deduction) || 0) +
      (parseFloat(salaryForm.other_deductions) || 0);
    return { gross, ded, net: Math.max(0, gross - ded) };
  }, [salaryForm]);

  const filteredSlips = useMemo(() => {
    const q = search.toLowerCase().trim();
    return salarySlips.filter((s) => {
      if (companyFilter !== "all" && s.company_name !== companyFilter) return false;
      if (candidateFilter !== "all" && s.candidate_uuid !== candidateFilter && s.candidate_name !== candidateFilter) return false;
      if (!q) return true;
      return (
        (s.candidate_name || "").toLowerCase().includes(q) ||
        (s.company_name || "").toLowerCase().includes(q) ||
        (s.slip_number || "").toLowerCase().includes(q) ||
        (s.designation || "").toLowerCase().includes(q)
      );
    });
  }, [salarySlips, search, companyFilter, candidateFilter]);

  const filteredLetters = useMemo(() => {
    const q = search.toLowerCase().trim();
    return experienceLetters.filter((l) => {
      if (companyFilter !== "all" && l.company_name !== companyFilter) return false;
      if (candidateFilter !== "all" && l.candidate_uuid !== candidateFilter && l.candidate_name !== candidateFilter) return false;
      if (!q) return true;
      return (
        (l.candidate_name || "").toLowerCase().includes(q) ||
        (l.company_name || "").toLowerCase().includes(q) ||
        (l.letter_number || "").toLowerCase().includes(q) ||
        (l.designation || "").toLowerCase().includes(q)
      );
    });
  }, [experienceLetters, search, companyFilter, candidateFilter]);

  const uniqueCompanyNames = useMemo(() => {
    const names = new Set([
      "ATS TECHNOLOGY PVT LTD",
      ...companies.map((c) => c.name),
      ...salarySlips.map((s) => s.company_name),
      ...experienceLetters.map((l) => l.company_name),
    ]);
    return Array.from(names).filter(Boolean);
  }, [companies, salarySlips, experienceLetters]);

  const submitSalarySlip = (e) => {
    e.preventDefault();
    setSubmitting(true);
    router.post(route("admin.hr-documents.salary-slips.store"), salaryForm, {
      preserveScroll: true,
      onSuccess: () => setShowCreateModal(false),
      onFinish: () => setSubmitting(false),
    });
  };

  const submitExperienceLetter = (e) => {
    e.preventDefault();
    setSubmitting(true);
    router.post(route("admin.hr-documents.experience-letters.store"), expForm, {
      preserveScroll: true,
      onSuccess: () => setShowCreateModal(false),
      onFinish: () => setSubmitting(false),
    });
  };

  const handleSendEmail = (e) => {
    e.preventDefault();
    if (!emailModal) return;
    setSubmitting(true);
    const url =
      emailModal.type === "salary"
        ? route("admin.hr-documents.salary-slips.send-email", emailModal.item.uuid)
        : route("admin.hr-documents.experience-letters.send-email", emailModal.item.uuid);

    router.post(
      url,
      { email: emailInput },
      {
        preserveScroll: true,
        onSuccess: () => setEmailModal(null),
        onFinish: () => setSubmitting(false),
      }
    );
  };

  return (
    <>
      <Head title="Salary Slips & Experience Letters - ATS TECHNOLOGY PVT LTD Admin" />
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              <span>Salary Slips & Experience Letters</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Candidate-wise & Company-wise official PDF generation with direct email dispatch.
            </p>
          </div>
          {can("create_hr_documents") && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{activeTab === "salary" ? "Generate Salary Slip" : "Generate Experience Letter"}</span>
            </button>
          )}
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab("salary")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === "salary"
                  ? "bg-white text-blue-700 shadow-xs border border-gray-200"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <IndianRupee className="w-3.5 h-3.5" />
              <span>Salary Slips ({salarySlips.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("experience")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === "experience"
                  ? "bg-white text-indigo-700 shadow-xs border border-gray-200"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Experience Letters ({experienceLetters.length})</span>
            </button>
          </div>
        </div>

        {/* Filters: Search + Company-wise + Candidate-wise */}
        <div className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate, company, ref no..."
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-xs bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-gray-400 shrink-0" />
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 bg-gray-50 focus:bg-white outline-none"
            >
              <option value="all">All Companies (Company-wise)</option>
              {uniqueCompanyNames.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-gray-400 shrink-0" />
            <select
              value={candidateFilter}
              onChange={(e) => setCandidateFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 bg-gray-50 focus:bg-white outline-none"
            >
              <option value="all">All Candidates (Candidate-wise)</option>
              {candidates.map((c) => (
                <option key={c.uuid} value={c.uuid}>{c.name} ({c.phone || c.email || "ID"})</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            {activeTab === "salary" ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Slip No & Period</th>
                    <th className="px-4 py-3">Candidate / Employee</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Gross / Net</th>
                    <th className="px-4 py-3">Mail Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredSlips.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                        No salary slips generated yet. Click "Generate Salary Slip" above.
                      </td>
                    </tr>
                  ) : (
                    filteredSlips.map((s) => (
                      <tr key={s.uuid} className="hover:bg-blue-50/30">
                        <td className="px-4 py-3">
                          <span className="font-bold text-blue-700 block">{s.slip_number}</span>
                          <span className="text-[11px] text-gray-500">{s.pay_period}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-gray-900 block">{s.candidate_name}</span>
                          <span className="text-[11px] text-gray-500">{s.designation} {s.employee_code ? `• ${s.employee_code}` : ""}</span>
                          {s.candidate_email && <span className="block text-[10px] text-gray-400">{s.candidate_email}</span>}
                        </td>
                        <td className="px-4 py-3 font-semibold text-gray-800">{s.company_name}</td>
                        <td className="px-4 py-3">
                          <span className="font-black text-emerald-700 block">₹{Number(s.net_salary).toLocaleString("en-IN")} Net</span>
                          <span className="text-[10px] text-gray-400">Gross: ₹{Number(s.gross_salary).toLocaleString("en-IN")}</span>
                        </td>
                        <td className="px-4 py-3">
                          {s.email_sent_at ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Sent {s.email_sent_at}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                              Not Sent Yet
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          {can("view_hr_documents") && (
                            <a
                              href={route("admin.hr-documents.salary-slips.download", s.uuid)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-gray-800 rounded-lg font-bold text-[11px]"
                            >
                              <Download className="w-3.5 h-3.5" /> PDF
                            </a>
                          )}
                          {can("email_hr_documents") && (
                            <button
                              type="button"
                              onClick={() => {
                                setEmailInput(s.candidate_email || "");
                                setEmailModal({ type: "salary", item: s });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-[11px] cursor-pointer"
                            >
                              <Mail className="w-3.5 h-3.5" /> Mail
                            </button>
                          )}
                          {can("delete_hr_documents") && (
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm("Delete this Salary Slip?")) {
                                  router.delete(route("admin.hr-documents.salary-slips.destroy", s.uuid), { preserveScroll: true });
                                }
                              }}
                              className="inline-flex items-center p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Ref No</th>
                    <th className="px-4 py-3">Candidate / Employee</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Tenure</th>
                    <th className="px-4 py-3">Mail Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredLetters.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                        No experience letters generated yet. Click "Generate Experience Letter" above.
                      </td>
                    </tr>
                  ) : (
                    filteredLetters.map((l) => (
                      <tr key={l.uuid} className="hover:bg-blue-50/30">
                        <td className="px-4 py-3">
                          <span className="font-bold text-indigo-700 block">{l.letter_number}</span>
                          <span className="text-[11px] text-gray-400">{l.created_at}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-gray-900 block">{l.candidate_name}</span>
                          <span className="text-[11px] text-gray-500">{l.designation} {l.employee_code ? `• ${l.employee_code}` : ""}</span>
                          {l.candidate_email && <span className="block text-[10px] text-gray-400">{l.candidate_email}</span>}
                        </td>
                        <td className="px-4 py-3 font-semibold text-gray-800">{l.company_name}</td>
                        <td className="px-4 py-3 text-gray-700">
                          {l.joining_date_display} → {l.relieving_date_display}
                        </td>
                        <td className="px-4 py-3">
                          {l.email_sent_at ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" /> Sent {l.email_sent_at}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                              Not Sent Yet
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          {can("view_hr_documents") && (
                            <a
                              href={route("admin.hr-documents.experience-letters.download", l.uuid)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-gray-800 rounded-lg font-bold text-[11px]"
                            >
                              <Download className="w-3.5 h-3.5" /> PDF
                            </a>
                          )}
                          {can("email_hr_documents") && (
                            <button
                              type="button"
                              onClick={() => {
                                setEmailInput(l.candidate_email || "");
                                setEmailModal({ type: "experience", item: l });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-[11px] cursor-pointer"
                            >
                              <Mail className="w-3.5 h-3.5" /> Mail
                            </button>
                          )}
                          {can("delete_hr_documents") && (
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm("Delete this Experience Letter?")) {
                                  router.delete(route("admin.hr-documents.experience-letters.destroy", l.uuid), { preserveScroll: true });
                                }
                              }}
                              className="inline-flex items-center p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-gray-100 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-base font-black text-gray-900">
                {activeTab === "salary" ? "Generate Candidate Salary Slip" : "Generate Experience Certificate"}
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="p-1.5 text-gray-400 hover:bg-gray-200 rounded-full cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeTab === "salary" ? (
              <form onSubmit={submitSalarySlip} className="p-6 overflow-y-auto space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-blue-50/50 p-3.5 rounded-2xl border border-blue-100">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Select Registered Candidate (Optional)</label>
                    <select
                      value={salaryForm.candidate_uuid}
                      onChange={(e) => handleCandidateSelect(e.target.value, "salary")}
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
                    >
                      <option value="">-- Enter Manually or Pick Candidate --</option>
                      {candidates.map((c) => (
                        <option key={c.uuid} value={c.uuid}>{c.name} ({c.phone || c.email})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Select Issuing Company Letterhead</label>
                    <select
                      value={salaryForm.company_uuid}
                      onChange={(e) => handleCompanySelect(e.target.value, "salary")}
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
                    >
                      <option value="">ATS TECHNOLOGY PVT LTD (Default)</option>
                      {companies.map((c) => (
                        <option key={c.uuid} value={c.uuid}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Candidate / Employee Name *</label>
                    <input type="text" required value={salaryForm.candidate_name} onChange={(e) => setSalaryForm({ ...salaryForm, candidate_name: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Candidate Email</label>
                    <input type="email" value={salaryForm.candidate_email} onChange={(e) => setSalaryForm({ ...salaryForm, candidate_email: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Employee Code</label>
                    <input type="text" value={salaryForm.employee_code} onChange={(e) => setSalaryForm({ ...salaryForm, employee_code: e.target.value })} placeholder="e.g. ATS-EMP-024" className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Designation *</label>
                    <input type="text" required value={salaryForm.designation} onChange={(e) => setSalaryForm({ ...salaryForm, designation: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Company Name (Letterhead) *</label>
                    <input type="text" required value={salaryForm.company_name} onChange={(e) => setSalaryForm({ ...salaryForm, company_name: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Department</label>
                    <input type="text" value={salaryForm.department} onChange={(e) => setSalaryForm({ ...salaryForm, department: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Month *</label>
                    <select value={salaryForm.month} onChange={(e) => setSalaryForm({ ...salaryForm, month: Number(e.target.value) })} className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white">
                      {MONTHS.map((m) => <option key={m.val} value={m.val}>{m.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Year *</label>
                    <input type="number" required value={salaryForm.year} onChange={(e) => setSalaryForm({ ...salaryForm, year: Number(e.target.value) })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Working Days *</label>
                    <input type="number" step="0.5" required value={salaryForm.working_days} onChange={(e) => setSalaryForm({ ...salaryForm, working_days: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Paid Days *</label>
                    <input type="number" step="0.5" required value={salaryForm.paid_days} onChange={(e) => setSalaryForm({ ...salaryForm, paid_days: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-2.5">
                    <p className="font-black text-emerald-800 uppercase tracking-wider text-[11px]">Earnings (₹)</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold mb-0.5">Basic Salary *</label>
                        <input type="number" step="0.01" required value={salaryForm.basic_salary} onChange={(e) => setSalaryForm({ ...salaryForm, basic_salary: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white" />
                      </div>
                      <div>
                        <label className="block font-semibold mb-0.5">HRA</label>
                        <input type="number" step="0.01" value={salaryForm.hra} onChange={(e) => setSalaryForm({ ...salaryForm, hra: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white" />
                      </div>
                      <div>
                        <label className="block font-semibold mb-0.5">Conveyance</label>
                        <input type="number" step="0.01" value={salaryForm.conveyance} onChange={(e) => setSalaryForm({ ...salaryForm, conveyance: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white" />
                      </div>
                      <div>
                        <label className="block font-semibold mb-0.5">Special Allowance</label>
                        <input type="number" step="0.01" value={salaryForm.special_allowance} onChange={(e) => setSalaryForm({ ...salaryForm, special_allowance: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white" />
                      </div>
                      <div className="col-span-2">
                        <label className="block font-semibold mb-0.5">Bonus / Incentive</label>
                        <input type="number" step="0.01" value={salaryForm.bonus} onChange={(e) => setSalaryForm({ ...salaryForm, bonus: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white" />
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-2.5">
                    <p className="font-black text-rose-800 uppercase tracking-wider text-[11px]">Deductions (₹)</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold mb-0.5">PF Deduction</label>
                        <input type="number" step="0.01" value={salaryForm.pf_deduction} onChange={(e) => setSalaryForm({ ...salaryForm, pf_deduction: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white" />
                      </div>
                      <div>
                        <label className="block font-semibold mb-0.5">ESI Deduction</label>
                        <input type="number" step="0.01" value={salaryForm.esi_deduction} onChange={(e) => setSalaryForm({ ...salaryForm, esi_deduction: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white" />
                      </div>
                      <div>
                        <label className="block font-semibold mb-0.5">TDS / Tax</label>
                        <input type="number" step="0.01" value={salaryForm.tds_deduction} onChange={(e) => setSalaryForm({ ...salaryForm, tds_deduction: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white" />
                      </div>
                      <div>
                        <label className="block font-semibold mb-0.5">Other Deductions</label>
                        <input type="number" step="0.01" value={salaryForm.other_deductions} onChange={(e) => setSalaryForm({ ...salaryForm, other_deductions: e.target.value })} className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white" />
                      </div>
                    </div>
                    <div className="mt-2 p-2.5 rounded-xl bg-white border border-gray-200 flex items-center justify-between">
                      <span className="font-bold text-gray-600">Net Payable Salary:</span>
                      <span className="text-sm font-black text-emerald-700">₹ {liveSalarySummary.net.toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <input type="text" placeholder="Bank Name" value={salaryForm.bank_name} onChange={(e) => setSalaryForm({ ...salaryForm, bank_name: e.target.value })} className="px-3 py-2 border border-gray-200 rounded-xl" />
                  <input type="text" placeholder="Account Number" value={salaryForm.account_number} onChange={(e) => setSalaryForm({ ...salaryForm, account_number: e.target.value })} className="px-3 py-2 border border-gray-200 rounded-xl" />
                  <input type="text" placeholder="PAN Number" value={salaryForm.pan_number} onChange={(e) => setSalaryForm({ ...salaryForm, pan_number: e.target.value })} className="px-3 py-2 border border-gray-200 rounded-xl" />
                  <input type="text" placeholder="UAN Number" value={salaryForm.uan_number} onChange={(e) => setSalaryForm({ ...salaryForm, uan_number: e.target.value })} className="px-3 py-2 border border-gray-200 rounded-xl" />
                </div>

                <label className="flex items-center gap-2 font-bold text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={salaryForm.send_email} onChange={(e) => setSalaryForm({ ...salaryForm, send_email: e.target.checked })} className="rounded text-blue-600" />
                  <span>Generate PDF & Send Immediately via Email (if candidate email provided)</span>
                </label>

                <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 border border-gray-200 rounded-xl font-bold text-gray-600 cursor-pointer">Cancel</button>
                  <button type="submit" disabled={submitting} className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-50">
                    {submitting ? "Generating..." : "Generate Salary Slip PDF"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={submitExperienceLetter} className="p-6 overflow-y-auto space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-indigo-50/50 p-3.5 rounded-2xl border border-indigo-100">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Select Registered Candidate (Optional)</label>
                    <select value={expForm.candidate_uuid} onChange={(e) => handleCandidateSelect(e.target.value, "experience")} className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white">
                      <option value="">-- Enter Manually or Pick Candidate --</option>
                      {candidates.map((c) => <option key={c.uuid} value={c.uuid}>{c.name} ({c.phone || c.email})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Select Issuing Company Letterhead</label>
                    <select value={expForm.company_uuid} onChange={(e) => handleCompanySelect(e.target.value, "experience")} className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white">
                      <option value="">ATS TECHNOLOGY PVT LTD (Default)</option>
                      {companies.map((c) => <option key={c.uuid} value={c.uuid}>{c.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Candidate Name *</label>
                    <input type="text" required value={expForm.candidate_name} onChange={(e) => setExpForm({ ...expForm, candidate_name: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Email Address</label>
                    <input type="email" value={expForm.candidate_email} onChange={(e) => setExpForm({ ...expForm, candidate_email: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Employee Code</label>
                    <input type="text" value={expForm.employee_code} onChange={(e) => setExpForm({ ...expForm, employee_code: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Designation *</label>
                    <input type="text" required value={expForm.designation} onChange={(e) => setExpForm({ ...expForm, designation: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Company Name (Letterhead) *</label>
                    <input type="text" required value={expForm.company_name} onChange={(e) => setExpForm({ ...expForm, company_name: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Department</label>
                    <input type="text" value={expForm.department} onChange={(e) => setExpForm({ ...expForm, department: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Joining Date *</label>
                    <input type="date" required value={expForm.joining_date} onChange={(e) => setExpForm({ ...expForm, joining_date: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Relieving Date *</label>
                    <input type="date" required value={expForm.relieving_date} onChange={(e) => setExpForm({ ...expForm, relieving_date: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Issue Date</label>
                    <input type="date" value={expForm.issue_date} onChange={(e) => setExpForm({ ...expForm, issue_date: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Responsibilities Summary (Optional)</label>
                  <textarea rows={2} value={expForm.responsibilities_summary} onChange={(e) => setExpForm({ ...expForm, responsibilities_summary: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" placeholder="Handled full-cycle recruitment / software delivery..." />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Performance & Conduct Remarks</label>
                  <textarea rows={2} value={expForm.performance_remarks} onChange={(e) => setExpForm({ ...expForm, performance_remarks: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" placeholder="Leave blank for standard professional appreciation paragraph..." />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Signatory Name</label>
                    <input type="text" value={expForm.signatory_name} onChange={(e) => setExpForm({ ...expForm, signatory_name: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Signatory Designation</label>
                    <input type="text" value={expForm.signatory_designation} onChange={(e) => setExpForm({ ...expForm, signatory_designation: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                  </div>
                </div>

                <label className="flex items-center gap-2 font-bold text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={expForm.send_email} onChange={(e) => setExpForm({ ...expForm, send_email: e.target.checked })} className="rounded text-indigo-600" />
                  <span>Generate PDF & Send Immediately via Email (if candidate email provided)</span>
                </label>

                <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 border border-gray-200 rounded-xl font-bold text-gray-600 cursor-pointer">Cancel</button>
                  <button type="submit" disabled={submitting} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-50">
                    {submitting ? "Generating..." : "Generate Experience Letter PDF"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Email Modal */}
      {emailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <form onSubmit={handleSendEmail} className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-gray-100 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-gray-900">Send Document PDF via Email</h3>
              <button type="button" onClick={() => setEmailModal(null)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-gray-600">
              Recipient: <strong>{emailModal.item.candidate_name}</strong> ({emailModal.item.company_name})
            </p>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="candidate@example.com"
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEmailModal(null)} className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-bold cursor-pointer">Cancel</button>
              <button type="submit" disabled={submitting} className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer">
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? "Sending..." : "Send PDF Email"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

HrDocuments.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
