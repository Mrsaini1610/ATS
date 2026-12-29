import React, { useState, useEffect } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import { Head, useForm, router } from "@inertiajs/react";
import {
  Mail,
  Search,
  Send,
  CheckCircle2,
  Clock,
  MessageSquare,
  AlertCircle,
  User,
  Calendar,
  Globe,
} from "lucide-react";

const STATUS_BADGES = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  replied: "bg-blue-50 text-blue-700 border-blue-200",
  resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default function Inquiries({ inquiries = [], counts = {}, selectedUuid = null, filters = {} }) {
  const [search, setSearch] = useState(filters.search || "");
  const [statusFilter, setStatusFilter] = useState(filters.status || "all");
  const [activeUuid, setActiveUuid] = useState(selectedUuid || inquiries[0]?.uuid || null);

  const selectedInquiry = inquiries.find((item) => item.uuid === activeUuid) || inquiries[0] || null;

  const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
    subject: selectedInquiry ? `Re: ${selectedInquiry.subject}` : "Re: ATS Support Inquiry",
    body: "",
    mark_resolved: true,
  });

  useEffect(() => {
    if (selectedInquiry) {
      setData("subject", `Re: ${selectedInquiry.subject}`);
      setData("body", "");
      clearErrors();
    }
  }, [selectedInquiry?.uuid]);

  const applyFilters = (nextStatus, nextSearch = search) => {
    router.get(
      route("admin.inquiries.index"),
      { status: nextStatus, search: nextSearch },
      { preserveScroll: true, preserveState: true }
    );
  };

  const handleSelectInquiry = (inq) => {
    setActiveUuid(inq.uuid);
    if (!inq.is_read) {
      router.post(
        route("admin.inquiries.status", inq.uuid),
        { status: inq.status || "pending", is_read: true },
        { preserveScroll: true, preserveState: true }
      );
    }
  };

  const handleReplySubmit = (e) => {
    e.preventDefault();
    if (!selectedInquiry) return;
    post(route("admin.inquiries.reply", selectedInquiry.uuid), {
      preserveScroll: true,
      onSuccess: () => {
        reset("body");
      },
    });
  };

  const handleStatusChange = (newStatus) => {
    if (!selectedInquiry) return;
    router.post(
      route("admin.inquiries.status", selectedInquiry.uuid),
      { status: newStatus, is_read: true },
      { preserveScroll: true }
    );
  };

  return (
    <>
      <Head title="Web Inquiries & Replies - ATS TECHNOLOGY PVT LTD" />
      <div className="p-4 sm:p-6 lg:p-8 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-200">
          <div>
            <h1 className="text-xl font-black text-gray-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-600" />
              <span>Web Contact Inquiries &amp; Reply History</span>
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Website Contact Us se aayi sabhi inquiries dekhein, direct email reply bhejein aur poora record track karein.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              { key: "all", label: `All (${counts.all ?? inquiries.length})` },
              { key: "pending", label: `Pending (${counts.pending ?? 0})` },
              { key: "replied", label: `Replied (${counts.replied ?? 0})` },
              { key: "resolved", label: `Resolved (${counts.resolved ?? 0})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.key);
                  applyFilters(tab.key);
                }}
                className={`px-3 py-1.5 rounded-xl font-bold border transition cursor-pointer ${
                  statusFilter === tab.key
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters(statusFilter, search);
          }}
          className="flex gap-2 max-w-lg"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, subject or message..."
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl bg-white text-xs outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Split Layout */}
        {inquiries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
            <Mail className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="font-bold text-gray-700 text-sm">No Inquiries Found</p>
            <p className="text-xs text-gray-400 mt-1">Website Contact Us messages will appear here automatically.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left List */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 overflow-hidden divide-y divide-gray-100 max-h-[75vh] overflow-y-auto">
              {inquiries.map((inq) => {
                const isSelected = selectedInquiry?.uuid === inq.uuid;
                return (
                  <button
                    key={inq.uuid}
                    type="button"
                    onClick={() => handleSelectInquiry(inq)}
                    className={`w-full text-left p-4 transition cursor-pointer ${
                      isSelected ? "bg-blue-50/80 border-l-4 border-l-blue-600" : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        {!inq.is_read && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                        <span className="font-extrabold text-gray-900 text-xs truncate">{inq.name}</span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize shrink-0 ${
                          STATUS_BADGES[inq.status] || STATUS_BADGES.pending
                        }`}
                      >
                        {inq.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-blue-700 font-semibold truncate">{inq.email}</p>
                    <p className="text-xs font-bold text-gray-800 truncate mt-1">{inq.subject}</p>
                    <p className="text-[11px] text-gray-500 line-clamp-2 mt-0.5">{inq.message}</p>
                    <div className="flex items-center justify-between text-[10px] text-gray-400 mt-2">
                      <span>{inq.created_at}</span>
                      <span>{(inq.replies || []).length} {(inq.replies || []).length === 1 ? "reply" : "replies"}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Detail + Reply */}
            {selectedInquiry && (
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
                    <div>
                      <h2 className="text-base font-black text-gray-900">{selectedInquiry.subject}</h2>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mt-1">
                        <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                          <User className="w-3.5 h-3.5 text-blue-600" /> {selectedInquiry.name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                          <Mail className="w-3.5 h-3.5" /> {selectedInquiry.email}
                        </span>
                        {selectedInquiry.created_at && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" /> {selectedInquiry.created_at}
                          </span>
                        )}
                        {selectedInquiry.ip && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
                            <Globe className="w-3 h-3" /> {selectedInquiry.ip}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={selectedInquiry.status}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className="text-xs font-bold border border-gray-200 rounded-xl px-3 py-1.5 bg-gray-50 cursor-pointer"
                      >
                        <option value="pending">Pending</option>
                        <option value="replied">Replied</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Inquiry Message</p>
                    <p className="text-xs sm:text-sm text-gray-800 whitespace-pre-line leading-relaxed">
                      {selectedInquiry.message}
                    </p>
                  </div>

                  {/* Reply History */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-black text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      <span>Sent Reply History ({(selectedInquiry.replies || []).length})</span>
                    </h3>
                    {(selectedInquiry.replies || []).length === 0 ? (
                      <p className="text-xs text-gray-400 italic bg-gray-50 border border-dashed border-gray-200 rounded-xl p-3">
                        Abhi tak is inquiry par koi reply send nahi kiya gaya hai.
                      </p>
                    ) : (
                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {selectedInquiry.replies.map((rep) => (
                          <div
                            key={rep.uuid}
                            className={`p-3.5 rounded-xl border text-xs ${
                              rep.status === "sent"
                                ? "bg-emerald-50/50 border-emerald-200"
                                : "bg-red-50/60 border-red-200"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                              <div className="font-bold text-gray-900">
                                {rep.sender_name} <span className="text-gray-400 font-normal">→ {rep.to_email}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    rep.status === "sent"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-red-100 text-red-800"
                                  }`}
                                >
                                  {rep.status === "sent" ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                                  {rep.status === "sent" ? "Email Sent" : "Failed"}
                                </span>
                                <span className="text-[10px] text-gray-500">{rep.created_at}</span>
                              </div>
                            </div>
                            <p className="font-bold text-gray-800 mb-1">Subject: {rep.subject}</p>
                            <p className="text-gray-700 whitespace-pre-line">{rep.body}</p>
                            {rep.error_message && (
                              <p className="text-[11px] text-red-600 mt-1 font-semibold">Error: {rep.error_message}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Reply Form */}
                  <form onSubmit={handleReplySubmit} className="pt-4 border-t border-gray-200 space-y-3">
                    <h3 className="text-xs font-black text-gray-900 flex items-center gap-1.5">
                      <Send className="w-3.5 h-3.5 text-blue-600" />
                      <span>Send Email Reply to {selectedInquiry.email}</span>
                    </h3>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">Email Subject *</label>
                      <input
                        type="text"
                        required
                        value={data.subject}
                        onChange={(e) => setData("subject", e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      {errors.subject && <p className="text-xs text-red-600 mt-1">{errors.subject}</p>}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">Reply Message *</label>
                      <textarea
                        rows={4}
                        required
                        value={data.body}
                        onChange={(e) => setData("body", e.target.value)}
                        placeholder="Write your official reply here..."
                        className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      {errors.body && <p className="text-xs text-red-600 mt-1">{errors.body}</p>}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(data.mark_resolved)}
                          onChange={(e) => setData("mark_resolved", e.target.checked)}
                          className="rounded border-gray-300 text-blue-600"
                        />
                        Mark inquiry as Resolved after sending
                      </label>
                      <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {processing ? "Sending Email..." : "Send Reply & Save Record"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

Inquiries.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
