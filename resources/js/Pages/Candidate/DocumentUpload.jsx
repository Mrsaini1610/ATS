import React, { useState } from "react";
import { Head, router, usePage } from "@inertiajs/react";
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  FileText,
  Trash2,
  ExternalLink,
  ShieldCheck,
  Briefcase,
  Building2,
  MapPin,
  Clock,
  Award,
  Plus,
} from "lucide-react";

export default function DocumentUpload({
  token,
  isExpired = false,
  application = {},
  job = {},
  requiredDocuments = [],
  uploadedDocuments = [],
}) {
  const { flash, errors } = usePage().props;
  const [uploadingKey, setUploadingKey] = useState(null);
  const [customType, setCustomType] = useState("");
  const [customFile, setCustomFile] = useState(null);

  const findDocForType = (docType) =>
    uploadedDocuments.find(
      (d) => d.documentType.toLowerCase() === docType.toLowerCase()
    );

  const extraDocs = uploadedDocuments.filter(
    (d) =>
      !requiredDocuments.some(
        (req) => req.toLowerCase() === d.documentType.toLowerCase()
      )
  );

  const handleUploadFile = (docType, file) => {
    if (!file || !docType.trim()) return;
    setUploadingKey(docType);

    router.post(
      `/documents/upload/${token}`,
      {
        document_type: docType.trim(),
        file,
      },
      {
        forceFormData: true,
        preserveScroll: true,
        onFinish: () => {
          setUploadingKey(null);
          if (docType === customType) {
            setCustomType("");
            setCustomFile(null);
          }
        },
      }
    );
  };

  const handleRemove = (docUuid) => {
    router.delete(`/documents/upload/${token}/${docUuid}`, {
      preserveScroll: true,
    });
  };

  const statusBadge = () => {
    const s = application.documentsStatus;
    if (s === "approved") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" /> Documents Approved
        </span>
      );
    }
    if (s === "rejected") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">
          <AlertCircle className="w-3.5 h-3.5" /> Action Required (Re-upload Rejected Docs)
        </span>
      );
    }
    if (s === "submitted") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700 border border-blue-200">
          <Clock className="w-3.5 h-3.5" /> Submitted • Awaiting HR Approval
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
        <Upload className="w-3.5 h-3.5" /> Pending Document Upload
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Head>
        <title>Upload Verification Documents | ATS TECHNOLOGY PVT LTD</title>
      </Head>

      {/* Top Brand Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <img
              src="/images/logo.png?v=6"
              alt="ATS TECHNOLOGY PVT LTD"
              className="w-9 h-9 rounded-xl object-contain"
            />
            <div className="flex flex-col leading-none">
              <span className="text-[17px] font-black text-[#0c3da4] tracking-tight leading-none">
                ATS
              </span>
              <span className="text-[8.5px] font-extrabold text-slate-700 tracking-[0.14em] uppercase leading-none mt-1 whitespace-nowrap">
                TECHNOLOGY PVT LTD
              </span>
            </div>
          </a>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
            <ShieldCheck className="w-4 h-4" />
            <span>Zero-Fee Verified Portal</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Candidate & Job Summary Banner */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">
                Congratulations! Interview Passed
              </p>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                Verification Document Upload
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Candidate: <strong className="text-slate-900">{application.candidateName}</strong>
              </p>
            </div>
            <div>{statusBadge()}</div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3.5 py-2.5">
              <Briefcase className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <p className="text-slate-400">Applied Role</p>
                <p className="font-bold text-slate-900">{job.title}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3.5 py-2.5">
              <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
              <div>
                <p className="text-slate-400">Company</p>
                <p className="font-bold text-slate-900">{job.company}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3.5 py-2.5">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <p className="text-slate-400">Location</p>
                <p className="font-bold text-slate-900">{job.location}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Flash / Validation Alerts */}
        {flash?.success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-4 text-sm font-medium flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{flash.success}</span>
          </div>
        )}
        {(flash?.error || errors?.file || errors?.document_type) && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm font-medium flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{flash?.error || errors?.file || errors?.document_type}</span>
          </div>
        )}

        {/* Offer Letter Ready Banner */}
        {application.offerLetterReady && application.offerLetterUrl && (
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-3xl p-6 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Award className="w-8 h-8 text-emerald-200 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-extrabold">Your Official Offer Letter is Ready!</h2>
                <p className="text-xs sm:text-sm text-emerald-100 mt-0.5">
                  All your documents have been verified and your Offer Letter has been generated and sent to your email.
                </p>
              </div>
            </div>
            <a
              href={application.offerLetterUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-emerald-800 rounded-xl text-xs sm:text-sm font-extrabold shadow-sm hover:bg-emerald-50 shrink-0"
            >
              <FileText className="w-4 h-4" /> View Offer Letter PDF
            </a>
          </div>
        )}

        {/* Review Notes Alert */}
        {application.documentsReviewNotes && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs sm:text-sm text-amber-900">
            <strong>HR / Admin Review Note:</strong> {application.documentsReviewNotes}
          </div>
        )}

        {isExpired ? (
          <div className="bg-white rounded-3xl border border-red-200 p-8 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-900">Upload Link Expired</h2>
            <p className="text-sm text-slate-600 mt-1">
              This link expired on {application.expiresAt}. Please contact our HR team to generate a fresh upload link.
            </p>
          </div>
        ) : (
          <>
            {/* Required Documents Checklist */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Required Verification Documents
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Accepted formats: PDF, JPG, JPEG, PNG (Max 5 MB per file)
                  </p>
                </div>
                {application.expiresAt && (
                  <span className="text-[11px] text-slate-400">
                    Valid till: {application.expiresAt}
                  </span>
                )}
              </div>

              <div className="space-y-3">
                {requiredDocuments.map((docType) => {
                  const uploaded = findDocForType(docType);
                  const isApproved = uploaded?.status === "approved";
                  const isRejected = uploaded?.status === "rejected";
                  const isPending = uploaded?.status === "pending";
                  const isLocked = application.documentsStatus === "approved" || isApproved;

                  return (
                    <div
                      key={docType}
                      className={`rounded-2xl border p-4 transition ${
                        isApproved
                          ? "border-emerald-200 bg-emerald-50/40"
                          : isRejected
                          ? "border-red-200 bg-red-50/40"
                          : uploaded
                          ? "border-blue-200 bg-blue-50/30"
                          : "border-slate-200 bg-slate-50/40"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900">
                              {docType}
                            </span>
                            {isApproved && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                Approved ✓
                              </span>
                            )}
                            {isPending && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                                Uploaded • Pending Review
                              </span>
                            )}
                            {isRejected && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                                Rejected • Re-upload
                              </span>
                            )}
                          </div>

                          {uploaded && (
                            <div className="flex items-center gap-3 text-xs text-slate-600">
                              <a
                                href={uploaded.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline truncate max-w-[240px]"
                              >
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{uploaded.fileName}</span>
                              </a>
                              {!isLocked && (
                                <button
                                  type="button"
                                  onClick={() => handleRemove(uploaded.uuid)}
                                  className="inline-flex items-center gap-1 text-red-600 hover:underline font-semibold cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Remove
                                </button>
                              )}
                            </div>
                          )}

                          {isRejected && uploaded.rejectionReason && (
                            <p className="text-xs text-red-700 font-medium">
                              Reason: {uploaded.rejectionReason}
                            </p>
                          )}
                        </div>

                        {!isLocked && (
                          <div className="shrink-0">
                            <label
                              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                                uploadingKey === docType
                                  ? "bg-slate-200 text-slate-500 cursor-wait"
                                  : uploaded
                                  ? "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                                  : "bg-blue-600 text-white hover:bg-blue-700 shadow-xs"
                              }`}
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {uploadingKey === docType
                                  ? "Uploading..."
                                  : uploaded
                                  ? "Replace File"
                                  : "Choose & Upload"}
                              </span>
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                disabled={uploadingKey === docType}
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleUploadFile(docType, f);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Extra / Additional Supporting Documents */}
            {application.documentsStatus !== "approved" && (
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
                <h3 className="text-base font-bold text-slate-900">
                  Additional Supporting Documents (Optional)
                </h3>
                {extraDocs.length > 0 && (
                  <div className="space-y-2">
                    {extraDocs.map((d) => (
                      <div
                        key={d.uuid}
                        className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-blue-600" />
                          <strong>{d.documentType}:</strong>
                          <a
                            href={d.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-600 underline"
                          >
                            {d.fileName}
                          </a>
                          <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold capitalize">
                            {d.status}
                          </span>
                        </div>
                        {d.status !== "approved" && (
                          <button
                            type="button"
                            onClick={() => handleRemove(d.uuid)}
                            className="text-red-600 hover:underline font-semibold cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Document Name
                    </label>
                    <input
                      type="text"
                      value={customType}
                      onChange={(e) => setCustomType(e.target.value)}
                      placeholder="e.g. Experience Letter / Bank Passbook"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Select File (PDF / Image)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setCustomFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!customType.trim() || !customFile || uploadingKey !== null}
                    onClick={() => handleUploadFile(customType, customFile)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Upload Document</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
