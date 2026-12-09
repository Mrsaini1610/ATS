import React, { useState, useEffect, useMemo, useRef } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import ViewScrollIndicator from "@/Components/Common/ViewScrollIndicator";
import { Head, usePage, useForm, router } from "@inertiajs/react";
import axios from "axios";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  CheckCircle2,
  X,
  Building2,
  Globe,
  MapPin,
  Phone,
  Mail,
  UserPlus,
  Filter,
  Lock,
  Check,
  AlertCircle,
} from "lucide-react";

export default function ClientCompanies({ clients = [], states = [], isStaffReadOnly = false }) {
  const { auth, flash } = usePage().props;
  const admin = auth?.admin;
  const permissions = Array.isArray(admin?.permissions) ? admin.permissions : [];
  const can = (perm) => {
    if (isStaffReadOnly && perm !== "view_client_companies") return false;
    return admin?.role === "super_admin" || permissions.includes(perm);
  };

  const [search, setSearch] = useState("");
  const [filterCompanyUuid, setFilterCompanyUuid] = useState("all");
  const [filterState, setFilterState] = useState("all");
  const [filterCity, setFilterCity] = useState("all");
  const [filterArea, setFilterArea] = useState("all");

  const [citiesForForm, setCitiesForForm] = useState([]);
  const [areasForForm, setAreasForForm] = useState([]);
  const [modal, setModal] = useState(null); // { mode: 'add' | 'edit', uuid?: string }
  const [deleteUuid, setDeleteUuid] = useState(null);
  const [selectedClient, setSelectedClient] = useState(null);
  const [quickHrModal, setQuickHrModal] = useState(false);
  const [quickHrForm, setQuickHrForm] = useState({
    name: "", phone: "", email: "", designation: "HR Executive", state: "", city: "", area: "", is_primary: false,
  });
  const detailRef = useRef(null);

  useEffect(() => {
    if (selectedClient) {
      const updated = clients.find((c) => c.uuid === selectedClient.uuid);
      if (updated) setSelectedClient(updated);
    }
  }, [clients]);

  useEffect(() => {
    if (selectedClient && typeof window !== "undefined") {
      if (detailRef.current) detailRef.current.scrollTop = 0;
      const timer = setTimeout(() => {
        const el = document.getElementById(`client-card-${selectedClient.uuid}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [selectedClient?.uuid]);

  const { data, setData, processing, reset, errors, clearErrors, setError } = useForm({
    name: "",
    state: "",
    city: "",
    area: "",
    address: "",
    website: "",
    industry: "",
    notes: "",
    status: "active",
    hrs: [{ name: "", phone: "", email: "", designation: "HR Executive", state: "", city: "", area: "", is_primary: true }],
  });

  const openAddModal = () => {
    clearErrors();
    reset();
    setCitiesForForm([]);
    setAreasForForm([]);
    setData({
      name: "",
      state: "",
      city: "",
      area: "",
      address: "",
      website: "",
      industry: "",
      notes: "",
      status: "active",
      hrs: [{ name: "", phone: "", email: "", designation: "HR Executive", state: "", city: "", area: "", is_primary: true }],
    });
    setModal({ mode: "add" });
  };

  const openEditModal = (client) => {
    clearErrors();
    if (client.state) {
      const st = states.find((s) => s.name === client.state);
      if (st) {
        axios.get(`/location/cities?state_uuid=${st.uuid}`).then((res) => {
          if (res.data?.status) setCitiesForForm(res.data.data || []);
        }).catch(() => {});
      }
    }
    if (client.city) {
      axios.get(`/location/areas-by-city?city_name=${encodeURIComponent(client.city)}`).then((res) => {
        if (res.data?.status) setAreasForForm(res.data.data || []);
      }).catch(() => {});
    }
    setData({
      name: client.name || "",
      state: client.state || "",
      city: client.city || "",
      area: client.area || "",
      address: client.address || "",
      website: client.website || "",
      industry: client.industry || "",
      notes: client.notes || "",
      status: client.status || "active",
      hrs: Array.isArray(client.hrs) && client.hrs.length > 0
        ? client.hrs
        : [{ name: "", phone: "", email: "", designation: "HR Executive", state: client.state || "", city: client.city || "", area: client.area || "", is_primary: true }],
    });
    setModal({ mode: "edit", uuid: client.uuid });
  };

  const handleStateSelectForm = (stateName) => {
    setData((prev) => ({ ...prev, state: stateName, city: "", area: "" }));
    setCitiesForForm([]);
    setAreasForForm([]);
    const st = states.find((s) => s.name === stateName);
    if (st) {
      axios.get(`/location/cities?state_uuid=${st.uuid}`).then((res) => {
        if (res.data?.status) setCitiesForForm(res.data.data || []);
      }).catch(() => {});
    }
  };

  const handleCitySelectForm = (cityName) => {
    setData((prev) => ({ ...prev, city: cityName, area: "" }));
    setAreasForForm([]);
    if (cityName) {
      axios.get(`/location/areas-by-city?city_name=${encodeURIComponent(cityName)}`).then((res) => {
        if (res.data?.status) setAreasForForm(res.data.data || []);
      }).catch(() => {});
    }
  };

  const addHrRow = () => {
    setData("hrs", [
      ...(data.hrs || []),
      { name: "", phone: "", email: "", designation: "HR Executive", state: data.state || "", city: data.city || "", area: data.area || "", is_primary: false },
    ]);
  };

  const updateHrRow = (idx, key, val) => {
    const next = [...(data.hrs || [])];
    if (key === "is_primary" && val === true) {
      next.forEach((h, i) => { h.is_primary = i === idx; });
    } else {
      next[idx] = { ...next[idx], [key]: val };
    }
    setData("hrs", next);
  };

  const removeHrRow = (idx) => {
    setData("hrs", (data.hrs || []).filter((_, i) => i !== idx));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    clearErrors();
    const cleanHrs = (data.hrs || []).filter((h) => (h.name || "").trim() !== "");
    const payload = { ...data, hrs: cleanHrs };

    if (modal.mode === "add") {
      router.post(route("admin.client-companies.store"), payload, {
        preserveScroll: true,
        onError: (errs) => Object.keys(errs || {}).forEach((k) => setError(k, errs[k])),
        onSuccess: () => setModal(null),
      });
    } else {
      router.put(route("admin.client-companies.update", modal.uuid), payload, {
        preserveScroll: true,
        onError: (errs) => Object.keys(errs || {}).forEach((k) => setError(k, errs[k])),
        onSuccess: () => setModal(null),
      });
    }
  };

  const allStates = useMemo(() => {
    const s = new Set();
    clients.forEach((c) => {
      if (c.state) s.add(c.state);
      (c.hrs || []).forEach((h) => h.state && s.add(h.state));
    });
    return Array.from(s).sort();
  }, [clients]);

  const allCities = useMemo(() => {
    const s = new Set();
    clients.forEach((c) => {
      if (filterState === "all" || c.state === filterState) {
        if (c.city) s.add(c.city);
      }
      (c.hrs || []).forEach((h) => {
        if ((filterState === "all" || (h.state || c.state) === filterState) && h.city) s.add(h.city);
      });
    });
    return Array.from(s).sort();
  }, [clients, filterState]);

  const allAreas = useMemo(() => {
    const s = new Set();
    clients.forEach((c) => {
      if (filterCity === "all" || c.city === filterCity) {
        if (c.area) s.add(c.area);
      }
      (c.hrs || []).forEach((h) => {
        if ((filterCity === "all" || (h.city || c.city) === filterCity) && h.area) s.add(h.area);
      });
    });
    return Array.from(s).sort();
  }, [clients, filterCity]);

  const filteredClients = useMemo(() => {
    const q = search.toLowerCase().trim();
    return clients.filter((c) => {
      if (filterCompanyUuid !== "all" && c.uuid !== filterCompanyUuid) return false;
      if (filterState !== "all") {
        const ok = c.state === filterState || (c.hrs || []).some((h) => (h.state || c.state) === filterState);
        if (!ok) return false;
      }
      if (filterCity !== "all") {
        const ok = c.city === filterCity || (c.hrs || []).some((h) => (h.city || c.city) === filterCity);
        if (!ok) return false;
      }
      if (filterArea !== "all") {
        const ok = c.area === filterArea || (c.hrs || []).some((h) => (h.area || c.area) === filterArea);
        if (!ok) return false;
      }
      if (!q) return true;
      return (
        (c.name || "").toLowerCase().includes(q) ||
        (c.area || "").toLowerCase().includes(q) ||
        (c.city || "").toLowerCase().includes(q) ||
        (c.state || "").toLowerCase().includes(q) ||
        (c.hrs || []).some((h) => (h.name || "").toLowerCase().includes(q) || (h.phone || "").includes(q) || (h.email || "").toLowerCase().includes(q))
      );
    });
  }, [clients, filterCompanyUuid, filterState, filterCity, filterArea, search]);

  const matchedHrList = useMemo(() => {
    const list = [];
    filteredClients.forEach((c) => {
      (c.hrs || []).forEach((h) => {
        const st = h.state || c.state || "";
        const ct = h.city || c.city || "";
        const ar = h.area || c.area || "";
        if (filterState !== "all" && st !== filterState) return;
        if (filterCity !== "all" && ct !== filterCity) return;
        if (filterArea !== "all" && ar !== filterArea) return;
        list.push({ ...h, company_name: c.name, company_uuid: c.uuid, resolved_state: st, resolved_city: ct, resolved_area: ar });
      });
    });
    return list;
  }, [filteredClients, filterState, filterCity, filterArea]);

  return (
    <>
      <Head title="Client Companies & HR Directory - ATS TECHNOLOGY PVT LTD" />
      <div className="p-3.5 sm:p-5 lg:p-6 pb-24 max-w-7xl mx-auto space-y-5">
        {flash?.success && (
          <div className="flex items-center gap-2 bg-gray-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-green-400" /> {flash.success}
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-extrabold text-gray-900 flex items-center gap-2 flex-wrap">
              <Building2 className="w-5 h-5 text-blue-600" />
              <span>Client Companies &amp; Area HR Directory</span>
              {isStaffReadOnly && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                  <Lock className="w-3 h-3" /> Read-Only Access (Staff)
                </span>
              )}
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {clients.length} client records · Select Company → State → City → Area to view matching HR contacts
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search client, area, HR name/phone..."
                className="h-8 pl-8 pr-3 border border-gray-200 rounded-lg text-xs font-sans w-60 sm:w-64 bg-white focus:ring-1 focus:ring-blue-500 outline-none"
              />
            </div>
            {!isStaffReadOnly && can("create_client_companies") && (
              <button
                type="button"
                onClick={openAddModal}
                className="h-8 inline-flex items-center gap-1.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Client Company
              </button>
            )}
          </div>
        </div>

        {/* Cascading Filter Bar: Company -> State -> City -> Area */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-[11px] font-bold text-gray-600 flex items-center gap-1.5 uppercase tracking-wider">
              <Filter className="w-3.5 h-3.5 text-blue-600" /> Filter Clients &amp; Area-Wise HRs
            </span>
            {(filterCompanyUuid !== "all" || filterState !== "all" || filterCity !== "all" || filterArea !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setFilterCompanyUuid("all");
                  setFilterState("all");
                  setFilterCity("all");
                  setFilterArea("all");
                }}
                className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <select
              value={filterCompanyUuid}
              onChange={(e) => setFilterCompanyUuid(e.target.value)}
              className="w-full py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-gray-50 hover:bg-white text-xs leading-normal font-medium font-sans text-gray-700 outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Client Companies ({clients.length})</option>
              {clients.map((c) => (
                <option key={c.uuid} value={c.uuid}>{c.name} ({c.hrs_count} HRs)</option>
              ))}
            </select>
            <select
              value={filterState}
              onChange={(e) => { setFilterState(e.target.value); setFilterCity("all"); setFilterArea("all"); }}
              className="w-full py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-gray-50 hover:bg-white text-xs leading-normal font-medium font-sans text-gray-700 outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All States</option>
              {allStates.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              value={filterCity}
              onChange={(e) => { setFilterCity(e.target.value); setFilterArea("all"); }}
              className="w-full py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-gray-50 hover:bg-white text-xs leading-normal font-medium font-sans text-gray-700 outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Cities</option>
              {allCities.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={filterArea}
              onChange={(e) => setFilterArea(e.target.value)}
              className="w-full py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-gray-50 hover:bg-white text-xs leading-normal font-medium font-sans text-gray-700 outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All Areas</option>
              {allAreas.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>

          {(filterCompanyUuid !== "all" || filterState !== "all" || filterCity !== "all" || filterArea !== "all") && (
            <div className="pt-2.5 border-t border-gray-100">
              <p className="text-[11px] font-bold text-blue-800 uppercase tracking-wider mb-2">
                Matching HR Contacts ({matchedHrList.length})
              </p>
              {matchedHrList.length === 0 ? (
                <p className="text-xs text-gray-400">No HR contacts found for the selected location filters.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {matchedHrList.map((hr) => (
                    <div key={hr.uuid} className="p-2.5 rounded-lg bg-blue-50/60 border border-blue-200 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-gray-900">{hr.name}</span>
                        {hr.is_primary && <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-semibold">PRIMARY</span>}
                      </div>
                      <p className="text-[11px] font-medium text-blue-700">{hr.company_name} • {hr.designation || "HR"}</p>
                      <p className="text-[11px] text-gray-600 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        {[hr.resolved_area, hr.resolved_city, hr.resolved_state].filter(Boolean).join(", ")}
                      </p>
                      <div className="flex flex-wrap gap-3 pt-0.5 text-[11px]">
                        {hr.phone && (
                          <a href={`tel:${hr.phone}`} className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline">
                            <Phone className="w-3 h-3" /> {hr.phone}
                          </a>
                        )}
                        {hr.email && (
                          <a href={`mailto:${hr.email}`} className="inline-flex items-center gap-1 text-blue-700 font-medium hover:underline truncate">
                            <Mail className="w-3 h-3" /> {hr.email}
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Split Grid */}
        <div className="flex flex-col-reverse lg:flex-row gap-4 items-start">
          <div className={`${selectedClient ? "w-full lg:w-1/2 xl:w-7/12 space-y-2.5 overflow-y-auto lg:max-h-[calc(100vh-14rem)] pr-1" : "w-full grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"}`}>
            {filteredClients.length === 0 ? (
              <div className="col-span-full bg-white rounded-xl border border-gray-200 p-10 text-center text-xs text-gray-400">
                No client companies found.
              </div>
            ) : (
              filteredClients.map((client) => {
                const isSelected = selectedClient?.uuid === client.uuid;
                return (
                  <div
                    key={client.uuid}
                    id={`client-card-${client.uuid}`}
                    onClick={() => setSelectedClient(client)}
                    className={`bg-white border rounded-xl p-3.5 cursor-pointer transition hover:shadow-sm space-y-2.5 ${
                      isSelected ? "border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/30" : "border-gray-200 hover:border-blue-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-gray-900 leading-snug">{client.name}</h3>
                        <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                          <span>{[client.area, client.city, client.state].filter(Boolean).join(", ")}</span>
                        </p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${client.status === "active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-gray-100 text-gray-500"}`}>
                        {client.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-[11px]">
                      <span className="font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                        <UserPlus className="w-3 h-3" /> {client.hrs_count} HR Contact{client.hrs_count === 1 ? "" : "s"}
                      </span>

                      {!isStaffReadOnly && (
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {can("status_client_companies") && (
                            <button
                              type="button"
                              onClick={() => router.post(route("admin.client-companies.toggle-status", client.uuid), {}, { preserveScroll: true })}
                              className="px-2 py-1 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 cursor-pointer"
                            >
                              {client.status === "active" ? "Pause" : "Activate"}
                            </button>
                          )}
                          {can("edit_client_companies") && (
                            <button type="button" onClick={() => openEditModal(client)} className="p-1.5 text-blue-600 bg-blue-50 rounded-md border border-blue-200 cursor-pointer">
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {can("delete_client_companies") && (
                            <button type="button" onClick={() => setDeleteUuid(client.uuid)} className="p-1.5 text-rose-600 bg-rose-50 rounded-md border border-rose-200 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {selectedClient && (
            <div className="w-full lg:w-1/2 xl:w-5/12 bg-white border border-blue-400 rounded-2xl overflow-hidden flex flex-col lg:max-h-[calc(100vh-14rem)] lg:sticky lg:top-3 shadow-xl relative">
              <div className="px-4 py-3.5 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm">{selectedClient.name}</h3>
                  <p className="text-[11px] text-cyan-300 mt-0.5">{[selectedClient.area, selectedClient.city, selectedClient.state].filter(Boolean).join(", ")}</p>
                </div>
                <button type="button" onClick={() => setSelectedClient(null)} className="p-1.5 text-slate-300 hover:bg-white/10 rounded-lg cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div ref={detailRef} className="p-4 overflow-y-auto space-y-3 text-xs flex-1">
                {selectedClient.address && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Address</span>
                    <p className="text-slate-800 text-xs font-medium">{selectedClient.address}</p>
                  </div>
                )}

                {selectedClient.website && (
                  <div className="p-2.5 rounded-xl bg-blue-50/50 border border-blue-100 flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <a href={selectedClient.website.startsWith("http") ? selectedClient.website : `https://${selectedClient.website}`} target="_blank" rel="noreferrer" className="font-semibold text-blue-700 hover:underline truncate">
                      {selectedClient.website}
                    </a>
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-blue-50/40 border border-blue-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                      <UserPlus className="w-3.5 h-3.5 text-blue-600" /> HR Contacts ({selectedClient.hrs?.length || 0})
                    </span>
                    {!isStaffReadOnly && can("edit_client_companies") && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickHrForm({
                            name: "", phone: "", email: "", designation: "HR Executive",
                            state: selectedClient.state || "", city: selectedClient.city || "", area: selectedClient.area || "", is_primary: false,
                          });
                          setQuickHrModal(true);
                        }}
                        className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        + Add HR
                      </button>
                    )}
                  </div>

                  {(selectedClient.hrs || []).length === 0 ? (
                    <p className="text-gray-400">No HR contacts added yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedClient.hrs.map((hr) => (
                        <div key={hr.uuid} className="bg-white border border-blue-100 rounded-lg p-2.5 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-gray-900">
                              {hr.name} {hr.is_primary && <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-blue-600 text-white font-semibold">PRIMARY</span>}
                            </span>
                            {!isStaffReadOnly && can("edit_client_companies") && (
                              <button
                                type="button"
                                onClick={() => router.delete(route("admin.client-companies.hrs.destroy", [selectedClient.uuid, hr.uuid]), { preserveScroll: true })}
                                className="text-rose-500 hover:text-rose-700 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-500">{hr.designation || "HR"} • {[hr.area, hr.city, hr.state].filter(Boolean).join(", ")}</p>
                          <div className="flex flex-wrap gap-3 pt-0.5 text-[11px]">
                            {hr.phone && <a href={`tel:${hr.phone}`} className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"><Phone className="w-3 h-3" /> {hr.phone}</a>}
                            {hr.email && <a href={`mailto:${hr.email}`} className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"><Mail className="w-3 h-3" /> {hr.email}</a>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <ViewScrollIndicator containerRef={detailRef} bottomOffsetClass="bottom-4" />
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modal && !isStaffReadOnly && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl max-h-[90vh] flex flex-col border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-black text-gray-900">
                {modal.mode === "add" ? "Add Client Company & HRs" : "Edit Client Company & HRs"}
              </h3>
              <button type="button" onClick={() => setModal(null)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
              {Object.keys(errors).length > 0 && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{Object.values(errors)[0]}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">Company Name *</label>
                  <input type="text" required value={data.name} onChange={(e) => setData("name", e.target.value)} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">Industry / Category</label>
                  <input type="text" value={data.industry} onChange={(e) => setData("industry", e.target.value)} placeholder="e.g. IT, Banking, Logistics" className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">State *</label>
                  <select required value={data.state} onChange={(e) => handleStateSelectForm(e.target.value)} className="w-full py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-white text-xs leading-normal font-medium font-sans text-gray-800">
                    <option value="">Select State</option>
                    {states.map((s) => <option key={s.uuid} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">City *</label>
                  {citiesForForm.length > 0 ? (
                    <select required value={data.city} onChange={(e) => handleCitySelectForm(e.target.value)} className="w-full py-1.5 pl-2.5 pr-8 border border-gray-200 rounded-lg bg-white text-xs leading-normal font-medium font-sans text-gray-800">
                      <option value="">Select City</option>
                      {citiesForForm.map((c) => <option key={c.uuid} value={c.name}>{c.name}</option>)}
                    </select>
                  ) : (
                    <input type="text" required value={data.city} onChange={(e) => handleCitySelectForm(e.target.value)} placeholder="e.g. Jaipur" className="w-full h-9 px-2.5 border border-gray-200 rounded-lg bg-white text-xs font-sans" />
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">Area / Locality *</label>
                  <input list="client-area-suggestions" type="text" required value={data.area} onChange={(e) => setData("area", e.target.value)} placeholder="e.g. Mansarovar" className="w-full h-9 px-2.5 border border-gray-200 rounded-lg bg-white text-xs font-sans" />
                  <datalist id="client-area-suggestions">
                    {areasForForm.map((ar) => <option key={ar} value={ar} />)}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">Office Address</label>
                  <input type="text" value={data.address} onChange={(e) => setData("address", e.target.value)} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">Website</label>
                  <input type="text" value={data.website} onChange={(e) => setData("website", e.target.value)} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
                </div>
              </div>

              {/* Multi HR Builder */}
              <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-900 uppercase tracking-wider text-[11px]">Multiple HR Contacts ({(data.hrs || []).length})</span>
                  <button type="button" onClick={addHrRow} className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-600 text-white rounded-lg font-semibold text-[11px] cursor-pointer">
                    <Plus className="w-3 h-3" /> Add HR
                  </button>
                </div>
                {(data.hrs || []).map((hr, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-white border border-blue-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-gray-500">HR #{idx + 1}</span>
                      <div className="flex items-center gap-2">
                        <label className="text-[10px] font-semibold text-emerald-700 flex items-center gap-1 cursor-pointer">
                          <input type="radio" checked={Boolean(hr.is_primary)} onChange={() => updateHrRow(idx, "is_primary", true)} /> Primary
                        </label>
                        {(data.hrs || []).length > 1 && (
                          <button type="button" onClick={() => removeHrRow(idx)} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input type="text" placeholder="HR Name *" value={hr.name || ""} onChange={(e) => updateHrRow(idx, "name", e.target.value)} className="h-8 px-2.5 border border-gray-200 rounded-lg text-xs font-sans" />
                      <input type="text" placeholder="Mobile Number" value={hr.phone || ""} onChange={(e) => updateHrRow(idx, "phone", e.target.value)} className="h-8 px-2.5 border border-gray-200 rounded-lg text-xs font-sans" />
                      <input type="email" placeholder="HR Email" value={hr.email || ""} onChange={(e) => updateHrRow(idx, "email", e.target.value)} className="h-8 px-2.5 border border-gray-200 rounded-lg text-xs font-sans" />
                      <input type="text" placeholder="Designation" value={hr.designation || ""} onChange={(e) => updateHrRow(idx, "designation", e.target.value)} className="h-8 px-2.5 border border-gray-200 rounded-lg text-xs font-sans" />
                      <input type="text" placeholder="Area (if branch specific)" value={hr.area || ""} onChange={(e) => updateHrRow(idx, "area", e.target.value)} className="h-8 px-2.5 border border-gray-200 rounded-lg text-xs font-sans" />
                      <input type="text" placeholder="City (if branch specific)" value={hr.city || ""} onChange={(e) => updateHrRow(idx, "city", e.target.value)} className="h-8 px-2.5 border border-gray-200 rounded-lg text-xs font-sans" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button type="button" onClick={() => setModal(null)} className="px-4 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold cursor-pointer">Cancel</button>
                <button type="submit" disabled={processing} className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold cursor-pointer">
                  {processing ? "Saving..." : "Save Client Company"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick HR Modal */}
      {quickHrModal && selectedClient && !isStaffReadOnly && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              router.post(route("admin.client-companies.hrs.store", selectedClient.uuid), quickHrForm, {
                preserveScroll: true,
                onSuccess: () => setQuickHrModal(false),
              });
            }}
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-gray-100 p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">Add HR to {selectedClient.name}</h3>
              <button type="button" onClick={() => setQuickHrModal(false)} className="p-1 text-gray-400 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input type="text" required placeholder="HR Name *" value={quickHrForm.name} onChange={(e) => setQuickHrForm({ ...quickHrForm, name: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder="Mobile Number" value={quickHrForm.phone} onChange={(e) => setQuickHrForm({ ...quickHrForm, phone: e.target.value })} className="h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
              <input type="email" placeholder="Email Address" value={quickHrForm.email} onChange={(e) => setQuickHrForm({ ...quickHrForm, email: e.target.value })} className="h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
            </div>
            <input type="text" placeholder="Designation" value={quickHrForm.designation} onChange={(e) => setQuickHrForm({ ...quickHrForm, designation: e.target.value })} className="w-full h-9 px-3 border border-gray-200 rounded-lg text-xs font-sans" />
            <div className="grid grid-cols-3 gap-2">
              <input type="text" placeholder="State" value={quickHrForm.state} onChange={(e) => setQuickHrForm({ ...quickHrForm, state: e.target.value })} className="h-8 px-2.5 border border-gray-200 rounded-lg text-xs font-sans" />
              <input type="text" placeholder="City" value={quickHrForm.city} onChange={(e) => setQuickHrForm({ ...quickHrForm, city: e.target.value })} className="h-8 px-2.5 border border-gray-200 rounded-lg text-xs font-sans" />
              <input type="text" placeholder="Area" value={quickHrForm.area} onChange={(e) => setQuickHrForm({ ...quickHrForm, area: e.target.value })} className="h-8 px-2.5 border border-gray-200 rounded-lg text-xs font-sans" />
            </div>
            <label className="flex items-center gap-2 font-semibold text-gray-700 cursor-pointer text-[11px]">
              <input type="checkbox" checked={quickHrForm.is_primary} onChange={(e) => setQuickHrForm({ ...quickHrForm, is_primary: e.target.checked })} className="rounded text-blue-600" />
              <span>Primary HR Contact</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setQuickHrModal(false)} className="px-4 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold cursor-pointer">Save HR</button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteUuid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
            <Trash2 className="w-10 h-10 text-rose-500 mx-auto" />
            <h3 className="font-bold text-gray-900">Delete Client Company?</h3>
            <p className="text-xs text-gray-500">All linked HR contacts under this client will also be removed.</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDeleteUuid(null)} className="flex-1 py-2 border border-gray-200 rounded-xl text-xs font-bold cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={() => router.delete(route("admin.client-companies.destroy", deleteUuid), { preserveScroll: true, onSuccess: () => setDeleteUuid(null) })}
                className="flex-1 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

ClientCompanies.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
