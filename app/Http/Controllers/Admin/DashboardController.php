<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\JobPost;
use App\Models\User;
use App\Models\Company;
use App\Models\ContactMessage;
use App\Models\Interview;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function superAdminDashboard(Request $request): Response
    {
        $admin = Auth::guard('admin')->user();

        // Agar user team_member hai, toh use teamMemberDashboard par route kar dein ya waisa data dein
        if ($admin->role === 'team_member') {
            return $this->teamMemberDashboard($request);
        }

        // Platform-wide stats for Super Admin & Admin
        $stats = [
            'pendingJobs'           => JobPost::where('status', 'pending')->count(),
            'activeJobs'            => JobPost::whereIn('status', ['approved', 'active'])->count(),
            'totalUsers'            => User::count(),
            'totalAppRegistrations' => User::where('registered_from', 'app')->count(),
            'todayAppRegistrations' => User::where('registered_from', 'app')->whereDate('created_at', today())->count(),
            'todayRegistrations'    => User::whereDate('created_at', today())->count(),
            'totalCompanies'        => Company::count(),
            'totalApps'             => JobApplication::count(),
            'shortlisted'           => JobApplication::where('status', 'shortlisted')->count(),
            'scheduledInterviews'   => Interview::where('status', 'scheduled')->count(),
            'pendingTasks'          => Task::whereIn('status', ['pending', 'running'])->count(),
            'hired'                 => JobApplication::where('status', 'hired')->count(),
            'pendingInquiries'      => $admin->isSuperAdmin() ? ContactMessage::where('status', 'pending')->count() : 0,
            'totalInquiries'        => $admin->isSuperAdmin() ? ContactMessage::count() : 0,
        ];

        $pendingJobsList = JobPost::where('status', 'pending')
            ->latest()
            ->take(5)
            ->get(['uuid', 'title', 'company', 'location'])
            ->map(fn($j) => [
                'id'       => $j->uuid,
                'uuid'     => $j->uuid,
                'title'    => $j->title,
                'company'  => $j->company,
                'location' => $j->location,
            ]);

        $recentApplications = JobApplication::with(['jobPost'])
            ->latest()
            ->take(5)
            ->get()
            ->map(function ($app) {
                return [
                    'id'       => $app->uuid,
                    'uuid'     => $app->uuid,
                    'userName' => $app->candidate_name ?? 'Applicant',
                    'userCity' => 'India',
                    'jobTitle' => $app->jobPost->title ?? 'Position',
                    'company'  => $app->jobPost->company ?? 'Client',
                    'status'   => $app->status,
                ];
            });

        $tasks = Task::with(['member'])
            ->latest()
            ->take(6)
            ->get()
            ->map(function ($t) {
                return [
                    'id'             => $t->uuid,
                    'uuid'           => $t->uuid,
                    'title'          => $t->title,
                    'priority'       => $t->task_type === 'one_time' ? 'medium' : 'high',
                    'assignedToName' => $t->member->name ?? 'Unassigned',
                    'dueDate'        => $t->end_date ? $t->end_date->format('Y-m-d') : null,
                    'completedCount' => $t->status === 'completed' ? 12 : 2,
                    'targetCount'    => 25,
                    'status'         => match ($t->status) {
                        'running'   => 'in_progress',
                        'completed' => 'done',
                        'overdue'   => 'overdue',
                        default     => 'pending',
                    },
                ];
            });

        return Inertia::render('Admin/Dashboard', [
            'stats'              => $stats,
            'recentApplications' => $recentApplications,
            'pendingJobsList'    => $pendingJobsList,
            'tasks'              => $tasks,
        ]);
    }

    public function teamMemberDashboard(Request $request): Response
    {
        $admin = Auth::guard('admin')->user();

        $assignedJobIds = JobPost::where('assigned_to', $admin->id)
            ->orWhere('created_by', $admin->id)
            ->pluck('id')
            ->toArray();

        $appQuery = JobApplication::where(function ($q) use ($admin, $assignedJobIds) {
            $q->where('assigned_calling_team_member_id', $admin->id)
              ->orWhereIn('job_id', $assignedJobIds);
        });

        // Filtered metrics specifically assigned to this team member
        $stats = [
            'pendingJobs'         => JobPost::where(function ($q) use ($admin) {
                $q->where('assigned_to', $admin->id)->orWhere('created_by', $admin->id);
            })->where('status', 'pending')->count(),
            'activeJobs'          => JobPost::where(function ($q) use ($admin) {
                $q->where('assigned_to', $admin->id)->orWhere('created_by', $admin->id);
            })->whereIn('status', ['active', 'approved'])->count(),
            'totalUsers'            => 0,
            'totalAppRegistrations' => 0,
            'todayAppRegistrations' => 0,
            'todayRegistrations'    => 0,
            'totalCompanies'        => 0,
            'totalApps'           => (clone $appQuery)->count(),
            'shortlisted'         => (clone $appQuery)->where('status', 'shortlisted')->count(),
            'scheduledInterviews' => Interview::count(),
            'pendingTasks'        => Task::where('member_id', $admin->id)->whereIn('status', ['pending', 'running'])->count(),
            'hired'               => (clone $appQuery)->where('status', 'hired')->count(),
        ];

        $recentApplications = (clone $appQuery)->with(['jobPost'])
            ->latest()
            ->take(5)
            ->get()
            ->map(function ($app) {
                return [
                    'id'       => $app->uuid,
                    'uuid'     => $app->uuid,
                    'userName' => $app->candidate_name ?? 'Applicant',
                    'userCity' => 'India',
                    'jobTitle' => $app->jobPost->title ?? 'Position',
                    'company'  => $app->jobPost->company ?? 'Client',
                    'status'   => $app->status,
                ];
            });

        $tasks = Task::where('member_id', $admin->id)
            ->latest()
            ->take(5)
            ->get()
            ->map(function ($t) use ($admin) {
                return [
                    'id'             => $t->uuid,
                    'uuid'           => $t->uuid,
                    'title'          => $t->title,
                    'priority'       => $t->task_type === 'one_time' ? 'medium' : 'high',
                    'assignedToName' => $admin->name,
                    'dueDate'        => $t->end_date ? $t->end_date->format('Y-m-d') : null,
                    'completedCount' => $t->status === 'completed' ? 12 : 3,
                    'targetCount'    => 25,
                    'status'         => match ($t->status) {
                        'running'   => 'in_progress',
                        'completed' => 'done',
                        'overdue'   => 'overdue',
                        default     => 'pending',
                    },
                ];
            });

        return Inertia::render('Admin/Dashboard', [
            'stats'              => $stats,
            'recentApplications' => $recentApplications,
            'pendingJobsList'    => [],
            'tasks'              => $tasks,
        ]);
    }
}