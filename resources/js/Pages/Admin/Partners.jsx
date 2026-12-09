import React, { useState } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import { Head, router, useForm, usePage } from "@inertiajs/react";
import { Plus, Edit3, Trash2, CheckCircle2, X, Handshake, ExternalLink } from "lucide-react";

export default function Partners({ partners = [] }) {
  const { auth } = usePage().props;
  const admin = auth?.admin;
  const perms = admin?.permissions || [];
  const can = (perm) => admin?.role === "super_admin" || perms.includes(perm) || perms.includes("manage_partners");
  const [modal, setModal] = useState(null); // { mode: 'add' | 'edit', uuid?: string }

  const { data, setData, post, processing, reset, errors } = useForm({
    name: "",
    website_url: "",
    sort_order: partners.length + 1,
    status: "active",
    logo: null,
    _method: "POST",
  });

  const openAdd = () => {
    reset();
    setData({
      name: "",
      website_url: "",
      sort_order: partners.length + 1,
      status: "active",
      logo: null,
      _method: "POST",
    });
    setModal({ mode: "add" });
  };

  const openEdit = (p) => {
    setData({
      name: p.name || "",
      website_url: p.website_url || "",
      sort_order: p.sort_order ?? 0,
      status: p.status || "active",
      logo: null,
      _method: "PUT",
    });
    setModal({ mode: "edit", uuid: p.uuid, currentLogo: p.logo_url });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const url =
      modal.mode === "add"
        ? route("admin.partners.store")
        : route("admin.partners.update", modal.uuid);
    post(url, {
      forceFormData: true,
      preserveScroll: true,
      onSuccess: () => setModal(null),
    });
  };

  return (
    <>
      <Head title="ATS Partners - Admin Panel" />
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
              <Handshake className="w-5 h-5 text-blue-600" />
              <span>ATS Partners Showcase</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Partner company names &amp; logos managed here appear automatically on the Website Homepage after "Loved by Job Seekers".
            </p>
          </div>
          {can("create_partners") && (
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add ATS Partner</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {partners.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-gray-200 p-10 text-center text-xs text-gray-400">
              No ATS Partners added yet.
            </div>
          ) : (
            partners.map((p) => (
              <div key={p.uuid} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs flex flex-col justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                    {p.logo_url ? (
                      <img src={p.logo_url} alt={p.name} className="w-full h-full object-contain p-1" />
                    ) : (
                      <span className="text-sm font-black text-blue-600">{(p.name || "P").slice(0, 2).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-gray-900 truncate">{p.name}</h4>
                    <p className="text-[11px] text-gray-500">Order: #{p.sort_order}</p>
                    {p.website_url && (
                      <a href={p.website_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-blue-600 hover:underline mt-0.5 truncate max-w-full">
                        <ExternalLink className="w-2.5 h-2.5" /> Website
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-gray-100">
                  {can("status_partners") ? (
                    <button
                      type="button"
                      onClick={() => router.post(route("admin.partners.toggle-status", p.uuid), {}, { preserveScroll: true })}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase cursor-pointer ${
                        p.status === "active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-gray-100 text-gray-500 border border-gray-200"
                      }`}
                    >
                      {p.status}
                    </button>
                  ) : (
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                      p.status === "active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-gray-100 text-gray-500 border border-gray-200"
                    }`}>
                      {p.status}
                    </span>
                  )}
                  <div className="flex items-center gap-1">
                    {can("edit_partners") && (
                      <button type="button" onClick={() => openEdit(p)} className="p-1.5 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-lg cursor-pointer">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {can("delete_partners") && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Delete partner ${p.name}?`)) {
                            router.delete(route("admin.partners.destroy", p.uuid), { preserveScroll: true });
                          }
                        }}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <form onSubmit={handleSubmit} className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-black text-gray-900">
                {modal.mode === "add" ? "Add New ATS Partner" : "Edit ATS Partner"}
              </h3>
              <button type="button" onClick={() => setModal(null)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold mb-1">Partner Company Name *</label>
                <input type="text" required value={data.name} onChange={(e) => setData("name", e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                {errors.name && <p className="text-rose-600 mt-1">{errors.name}</p>}
              </div>
              <div>
                <label className="block font-bold mb-1">Partner Logo (PNG / JPG / WEBP / SVG)</label>
                <input type="file" accept="image/*" onChange={(e) => setData("logo", e.target.files?.[0] || null)} className="w-full text-xs" />
                {modal.currentLogo && !data.logo && (
                  <img src={modal.currentLogo} alt="Preview" className="mt-2 h-12 object-contain border border-gray-200 rounded-lg p-1" />
                )}
              </div>
              <div>
                <label className="block font-bold mb-1">Website URL (Optional)</label>
                <input type="url" value={data.website_url} onChange={(e) => setData("website_url", e.target.value)} placeholder="https://partner.com" className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Sort Order</label>
                  <input type="number" value={data.sort_order} onChange={(e) => setData("sort_order", Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Status</label>
                  <select value={data.status} onChange={(e) => setData("status", e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-2 bg-slate-50">
              <button type="button" onClick={() => setModal(null)} className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-bold cursor-pointer">Cancel</button>
              <button type="submit" disabled={processing} className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer">
                {processing ? "Saving..." : "Save Partner"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

Partners.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
