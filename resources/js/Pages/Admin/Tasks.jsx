import React, { useState } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import { Head, usePage, useForm, router } from "@inertiajs/react";
import {
  Plus,
  CheckCircle2,
  X,
  Clock,
  MapPin,
  Users,
  ClipboardList,
  Briefcase,
} from "lucide-react";
import { updateAdminField } from "@/Components/Admin/liveValidation";

const PRIORITY_COLOR = {
  high: "bg-red-50 text-red-600 border-red-200",
  medium: "bg-yellow-50 text-yellow-600 border-yellow-200",
  low: "bg-green-50 text-green-600 border-green-200",
};

const STATUS_COLOR = {
  pending: "bg-gray-100 text-gray-600",
  in_progress: "bg-blue-50 text-blue-700",
  done: "bg-green-50 text-green-700",
  overdue: "bg-red-50 text-red-600",
};

export default function Tasks({
  tasks = [],
  teamMembers = [],
  unassignedJobs = [],
  jobLocations = [],
  canViewAll = false,
  scope = "your",
}) {
  const { auth, flash } = usePage().props;
  const currentUser = auth?.admin;
  const isTeamMember = currentUser?.role === "team_member"; 
  const permissions = currentUser?.permissions || [];
  const can = (permission) => currentUser?.role === "super_admin" || permissions.includes(permission);
  const canAssign = currentUser?.role === "super_admin" || can("assign_tasks");

  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);

  const { data, setData, post, processing, reset, errors, clearErrors, setError } = useForm({
    title: "",
    description: "",
    assignedTo: "",
    priority: "medium",
    dueDate: "",
    area: "",
    jobPostId: "",
    targetCount: "",
    notes: "",
  });

  // Sort team members so members with 0 tasks appear at the top, followed by lowest task count
  const activeTeamMembers = [...teamMembers]
    .filter((m) => m.role === "team_member" || m.role === "admin")
    .sort((a, b) => {
      const countA = Number(a.assigned_tasks_count ?? 0);
      const countB = Number(b.assigned_tasks_count ?? 0);
      if (countA !== countB) {
        return countA - countB;
      }
      return (a.name || "").localeCompare(b.name || "");
    });

  // Unique list of areas / cities from jobLocations and unassignedJobs
  const allLocations = Array.from(
    new Set(
      [
        ...(jobLocations || []),
        ...unassignedJobs.map((j) => j.location).filter(Boolean),
      ]
        .map((loc) => loc.trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  // Filter unassigned jobs based on chosen area/city if selected
  const filteredUnassignedJobs = unassignedJobs.filter((job) => {
    if (!data.area) return true;
    return (job.location || "").toLowerCase().includes(data.area.toLowerCase());
  });

  const handleJobSelect = (jobId) => {
    setData((prev) => {
      const selectedJob = unassignedJobs.find((j) => String(j.id) === String(jobId));
      if (!selectedJob) {
        return { ...prev, jobPostId: "" };
      }
      return {
        ...prev,
        jobPostId: jobId,
        area: selectedJob.location || prev.area,
        title: prev.title && prev.title.trim() !== "" 
          ? prev.title 
          : `${selectedJob.title}${selectedJob.company ? ` - ${selectedJob.company}` : ""}`,
      };
    });
    clearErrors("jobPostId");
  };

  const handleAreaSelect = (areaVal) => {
    setData((prev) => {
      const updated = { ...prev, area: areaVal };
      if (areaVal && prev.jobPostId) {
        const job = unassignedJobs.find((j) => String(j.id) === String(prev.jobPostId));
        if (job && job.location && !job.location.toLowerCase().includes(areaVal.toLowerCase())) {
          updated.jobPostId = "";
        }
      }
      return updated;
    });
  };

  const openAddModal = () => {
    clearErrors();
    reset();
    setModalOpen(true);
  };

  const closeAddModal = () => {
    setModalOpen(false);
    reset();
    clearErrors();
  };

  const handleSaveTask = (e) => {
    e.preventDefault();
    post(route("admin.tasks.store"), {
      preserveScroll: true,
      onSuccess: () => closeAddModal(),
    });
  };

  const updateStatus = (uuid, status) => {
    router.post(
      route("admin.tasks.update-status", uuid),
      { status },
      { preserveScroll: true }
    );
  };

  // Filter tasks if logged in as team member
  const myTasks = isTeamMember
    ? tasks.filter((t) => String(t.assignedTo) === String(currentUser?.uuid))
    : tasks;

  const filtered = myTasks.filter(
    (t) => statusFilter === "all" || t.status === statusFilter
  );

  return (
    <>
      <Head title="Task Management - ATS TECHNOLOGY PVT LTD Admin" />

      <div className="p-3.5 sm:p-5 lg:p-6 pb-25">
        {flash?.success && (
          <div className="mb-5 flex items-center gap-2 bg-gray-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 text-green-400" /> {flash.success}
          </div>
        )}

        {/* New Task Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-3 sm:px-4 backdrop-blur-xs">
            <div className="bg-white rounded-2xl p-5 sm:p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto border border-gray-100">
              <div className="flex items-center justify-between mb-5 border-b border-gray-100 pb-3">
                <h3 className="font-bold text-gray-900">Assign New Task</h3>
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveTask} className="space-y-4">
                {/* 1. Unassigned Job Selection */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-gray-700">
                      Select Target Job Post (Optional / Recommended)
                    </label>
                    <span className="text-[11px] text-blue-600 font-medium">
                      {filteredUnassignedJobs.length} available
                    </span>
                  </div>
                  <select
                    value={data.jobPostId}
                    onChange={(e) => handleJobSelect(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- Manual Task / No Job Linked --</option>
                    {filteredUnassignedJobs.map((job) => (
                      <option key={job.uuid} value={job.uuid}>
                        {job.title} — {job.company || "Direct"} ({job.location || "Location not set"})
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Selecting a job will auto-fill area and suggested task title.
                  </p>
                </div>

                {/* 2. Target Area / Location */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Target Area / City
                    </label>
                    <input
                      type="text"
                      value={data.area}
                      onChange={(e) => handleAreaSelect(e.target.value)}
                      placeholder="e.g. Malviya Nagar / Jaipur"
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Target Company Name
                    </label>
                    <input
                      type="text"
                      value={data.company}
                      onChange={(e) => setData("company", e.target.value)}
                      placeholder="e.g. Acme Tech Solutions"
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* 3. Task Title */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Task Title *
                  </label>
                  <input
                    type="text"
                    value={data.title}
                    onChange={(e) => updateAdminField(setData, setError, clearErrors, "title", e.target.value, data)}
                    placeholder="e.g. Candidate calling & interview booking"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                  />
                  {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Task Description
                  </label>
                  <textarea
                    value={data.description}
                    onChange={(e) => setData("description", e.target.value)}
                    rows={2}
                    placeholder="Describe specific actions needed from the team member..."
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm resize-none outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Assign To *
                    </label>
                    <select
                      value={data.assignedTo}
                      onChange={(e) => updateAdminField(setData, setError, clearErrors, "assignedTo", e.target.value, data)}
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select staff member</option>
                      {activeTeamMembers.map((m) => {
                        const count = Number(m.assigned_tasks_count ?? 0);
                        return (
                          <option key={m.uuid} value={m.uuid}>
                            {count === 0 ? "⭐ " : ""}{m.name} ({count} {count === 1 ? "task" : "tasks"}) - {m.role?.replace("_", " ")}
                          </option>
                        );
                      })}
                    </select>
                    {errors.assignedTo && (
                      <p className="text-xs text-red-500 mt-1">{errors.assignedTo}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Priority *
                    </label>
                    <select
                      value={data.priority}
                      onChange={(e) => setData("priority", e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500 capitalize"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Due Date
                    </label>
                    <input
                      type="date"
                      value={data.dueDate}
                      onChange={(e) => updateAdminField(setData, setError, clearErrors, "dueDate", e.target.value, data)}
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Target Count
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={data.targetCount}
                      onKeyDown={(e) => {
                        if (e.key === "-" || e.key === "e" || e.key === "+") e.preventDefault();
                      }}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, "");
                        setData("targetCount", val);
                      }}
                      placeholder="e.g. 50 calls / 10 reviews"
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Additional Notes
                  </label>
                  <textarea
                    value={data.notes}
                    onChange={(e) => setData("notes", e.target.value)}
                    rows={2}
                    placeholder="Specific follow-up points..."
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm resize-none outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={closeAddModal}
                    className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 cursor-pointer font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={processing}
                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold disabled:opacity-50 cursor-pointer shadow-md shadow-blue-600/30"
                  >
                    {processing ? "Assigning..." : "Assign Task"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-xl font-extrabold text-gray-900">
              {isTeamMember ? "My Assigned Tasks" : "Task Management"}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {filtered.length} tasks ·{" "}
              {tasks.filter((t) => t.status === "in_progress").length} in progress
            </p>
          </div>

          {canAssign && (
            <button
              type="button"
              onClick={openAddModal}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-600/30 transition cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" /> Assign Task
            </button>
          )}
        </div>

        {/* All vs Your Scope Tab (Visible when canViewAll is true) */}
        {canViewAll && (
          <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl w-fit mb-5">
            <button
              type="button"
              onClick={() => router.get(route("admin.tasks.index"), { scope: "all" }, { preserveState: true, preserveScroll: true })}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                scope === "all" ? "bg-white text-gray-900 shadow-xs" : "text-gray-500 hover:text-gray-900"
              }`}
            >
              All Tasks
            </button>
            <button
              type="button"
              onClick={() => router.get(route("admin.tasks.index"), { scope: "your" }, { preserveState: true, preserveScroll: true })}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                scope === "your" ? "bg-white text-gray-900 shadow-xs" : "text-gray-500 hover:text-gray-900"
              }`}
            >
              Your Tasks
            </button>
          </div>
        )}

        {/* Status Filters */}
        <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
          {[
            ["all", "All"],
            ["pending", "Pending"],
            ["in_progress", "In Progress"],
            ["done", "Completed"],
            ["overdue", "Overdue"],
          ].map(([k, l]) => (
            <button
              type="button"
              key={k}
              onClick={() => setStatusFilter(k)}
              className={`shrink-0 px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                statusFilter === k
                  ? "bg-gray-900 text-white border-gray-900 shadow-xs"
                  : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
              }`}
            >
              {l} ({(k === "all" ? myTasks : myTasks.filter((t) => t.status === k)).length})
            </button>
          ))}
        </div>

        {/* Tasks List */}
        <div className="space-y-3">
          {filtered.map((task) => (
            <div
              key={task.uuid}
              className="bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-md transition-shadow shadow-xs"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    task.priority === "high"
                      ? "bg-red-100"
                      : task.priority === "medium"
                      ? "bg-yellow-100"
                      : "bg-green-100"
                  }`}
                >
                  <ClipboardList
                    className={`w-4 h-4 ${
                      task.priority === "high"
                        ? "text-red-600"
                        : task.priority === "medium"
                        ? "text-yellow-600"
                        : "text-green-600"
                    }`}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 flex-wrap mb-1">
                    <h3 className="font-bold text-gray-900 text-base">{task.title}</h3>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-semibold border capitalize ${
                          PRIORITY_COLOR[task.priority] || "bg-gray-100"
                        }`}
                      >
                        {task.priority} Priority
                      </span>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${
                          STATUS_COLOR[task.status] || "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {(task.status || "pending").replace("_", " ")}
                      </span>
                    </div>
                  </div>

                  {task.description && (
                    <p className="text-sm text-gray-500 mb-2 leading-relaxed">
                      {task.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-3 text-xs text-gray-400">
                    {!isTeamMember && (
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-gray-400" />
                        Assigned to:{" "}
                        <strong className="text-gray-700">{task.assignedToName}</strong>
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      Due: {task.dueDate || "No deadline"}
                    </span>
                    {task.area && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        {task.area}
                      </span>
                    )}
                    {task.targetCount && (
                      <span className="flex items-center gap-1 font-bold text-blue-600">
                        Target: {task.completedCount ?? 0} / {task.targetCount}
                      </span>
                    )}
                  </div>

                  {task.notes && (
                    <p className="text-xs text-gray-400 mt-2 italic">Note: {task.notes}</p>
                  )}
                </div>
              </div>

              {/* Status Action Buttons */}
              {can("status_tasks") && task.status !== "done" && (
                <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                  {task.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(task.uuid, "in_progress")}
                      className="text-xs px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg font-medium hover:bg-blue-100 cursor-pointer transition"
                    >
                      Start Task
                    </button>
                  )}
                  {task.status === "in_progress" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(task.uuid, "done")}
                      className="text-xs px-3 py-1.5 bg-green-50 text-green-700 rounded-lg font-medium hover:bg-green-100 cursor-pointer transition"
                    >
                      Mark Completed
                    </button>
                  )}
                  {canAssign && task.status !== "overdue" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(task.uuid, "overdue")}
                      className="text-xs px-3 py-1.5 bg-red-50 text-red-600 rounded-lg font-medium hover:bg-red-100 cursor-pointer transition"
                    >
                      Mark Overdue
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
              <ClipboardList className="w-10 h-10 text-gray-300 mx-auto mb-2 opacity-40" />
              <p className="text-gray-500 font-medium">No tasks found in database</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

Tasks.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;