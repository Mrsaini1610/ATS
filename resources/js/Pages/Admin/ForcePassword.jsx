import React, { useState } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import { Head, useForm, usePage } from "@inertiajs/react";
import { Lock, Eye, EyeOff, ShieldCheck, AlertCircle, KeyRound } from "lucide-react";

export default function ForcePassword() {
  const { auth, flash } = usePage().props;
  const admin = auth?.admin;

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { data, setData, post, processing, errors, reset } = useForm({
    current_password: "",
    new_password: "",
    new_password_confirmation: "",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    post(route("admin.force-password.update"), {
      preserveScroll: true,
      onFinish: () => reset("current_password", "new_password", "new_password_confirmation"),
    });
  };

  return (
    <>
      <Head title="Change Temporary Password - ATS TECHNOLOGY PVT LTD" />

      <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 px-6 py-5 text-white">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold uppercase tracking-wider">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Step 1 of 2 · Security Check</span>
            </div>
            <h1 className="text-xl font-extrabold mt-3">Set Your New Password</h1>
            <p className="text-xs text-blue-100 mt-1">
              Welcome <strong>{admin?.name}</strong> ({admin?.role?.replace("_", " ")}). Temporary password se login karne par pehle naya password set karna zaroori hai.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {flash?.warning && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{flash.warning}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Temporary / Current Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showCurrent ? "text" : "password"}
                  required
                  value={data.current_password}
                  onChange={(e) => setData("current_password", e.target.value)}
                  placeholder="Enter password sent to your email"
                  className="w-full pl-9 pr-10 py-2.5 border border-gray-200 rounded-xl text-xs font-sans outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.current_password && (
                <p className="text-xs text-rose-600 mt-1">{errors.current_password}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                New Password (min 6 characters) *
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showNew ? "text" : "password"}
                  required
                  minLength={6}
                  value={data.new_password}
                  onChange={(e) => setData("new_password", e.target.value)}
                  placeholder="Enter new strong password"
                  className="w-full pl-9 pr-10 py-2.5 border border-gray-200 rounded-xl text-xs font-sans outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.new_password && (
                <p className="text-xs text-rose-600 mt-1">{errors.new_password}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Confirm New Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showConfirm ? "text" : "password"}
                  required
                  minLength={6}
                  value={data.new_password_confirmation}
                  onChange={(e) => setData("new_password_confirmation", e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full pl-9 pr-10 py-2.5 border border-gray-200 rounded-xl text-xs font-sans outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {data.new_password &&
                data.new_password_confirmation &&
                data.new_password !== data.new_password_confirmation && (
                  <p className="text-xs text-rose-600 mt-1">Passwords do not match.</p>
                )}
            </div>

            <button
              type="submit"
              disabled={
                processing ||
                !data.current_password ||
                !data.new_password ||
                data.new_password !== data.new_password_confirmation
              }
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/25 cursor-pointer transition"
            >
              {processing ? "Updating Password..." : "Update Password & Continue →"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

ForcePassword.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
