<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Interview;
use App\Models\Admin;
use App\Models\JobPost;
use App\Models\JobApplication;
use App\Models\User;
use App\Services\MailService;
use App\Services\AuditLogService;
use App\Services\OfferLetterService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InterviewController extends Controller
{
    public function index(Request $request): Response
    {
        $admin = auth('admin')->user();
        $canViewAll = $admin && ($admin->isSuperAdmin() || in_array('view_all_interviews', $admin->permissionList(), true));
        $scope = $request->query('scope', $canViewAll ? 'all' : 'your');
        if (! $canViewAll) {
            $scope = 'your';
        }

        $query = Interview::query()
            ->with('application')
            ->latest('interview_date');

        if ($scope === 'your') {
            if ($admin->isAdmin()) {
                $teamMemberIds = Admin::where('created_by', $admin->id)->pluck('id')->toArray();
                $clusterIds = array_merge([$admin->id], $teamMemberIds);
                $clusterNames = Admin::whereIn('id', $clusterIds)->pluck('name')->filter()->toArray();
                $clusterJobIds = JobPost::whereIn('created_by', $clusterIds)
                    ->orWhereIn('assigned_to', $clusterIds)
                    ->pluck('id')
                    ->toArray();
                $clusterJobUuids = JobPost::whereIn('created_by', $clusterIds)
                    ->orWhereIn('assigned_to', $clusterIds)
                    ->pluck('uuid')
                    ->filter()
                    ->toArray();
                $clusterApps = JobApplication::whereIn('job_id', $clusterJobIds)
                    ->orWhereIn('job_uuid', $clusterJobUuids)
                    ->orWhereIn('assigned_calling_team_member_id', $clusterIds)
                    ->get(['id', 'uuid']);
                $clusterAppIds = $clusterApps->pluck('id')->toArray();
                $clusterAppUuids = $clusterApps->pluck('uuid')->filter()->toArray();

                $query->where(function ($q) use ($clusterIds, $clusterNames, $clusterAppIds, $clusterAppUuids, $clusterJobUuids) {
                    $q->whereIn('scheduled_by', array_map('strval', $clusterIds))
                      ->orWhereIn('scheduled_by', $clusterNames)
                      ->orWhereIn('application_id', $clusterAppIds)
                      ->orWhereIn('application_uuid', $clusterAppUuids)
                      ->orWhereIn('job_uuid', $clusterJobUuids);

                    foreach ($clusterNames as $name) {
                        $q->orWhere('interviewer', 'like', "%{$name}%")
                          ->orWhere('scheduled_by', 'like', "%{$name}%");
                    }
                });
            } else {
                $myJobIds = JobPost::where('created_by', $admin->id)
                    ->orWhere('assigned_to', $admin->id)
                    ->pluck('id')
                    ->toArray();
                $myJobUuids = JobPost::where('created_by', $admin->id)
                    ->orWhere('assigned_to', $admin->id)
                    ->pluck('uuid')
                    ->filter()
                    ->toArray();
                $myApps = JobApplication::whereIn('job_id', $myJobIds)
                    ->orWhereIn('job_uuid', $myJobUuids)
                    ->orWhere('assigned_calling_team_member_id', $admin->id)
                    ->get(['id', 'uuid']);
                $myAppIds = $myApps->pluck('id')->toArray();
                $myAppUuids = $myApps->pluck('uuid')->filter()->toArray();

                $query->where(function ($q) use ($admin, $myAppIds, $myAppUuids, $myJobUuids) {
                    $q->where('scheduled_by', (string) $admin->id)
                      ->orWhere('scheduled_by', 'like', "%{$admin->name}%")
                      ->orWhere('interviewer', 'like', "%{$admin->name}%")
                      ->orWhereIn('application_id', $myAppIds)
                      ->orWhereIn('application_uuid', $myAppUuids)
                      ->orWhereIn('job_uuid', $myJobUuids);
                });
            }
        }

        $interviews = $query->get()
            ->map(function ($iv) {
                $app = $iv->application;
                if (!$app && !empty($iv->application_id)) {
                    $app = JobApplication::find($iv->application_id);
                }
                $uploadUrl = ($app && !empty($app->document_upload_token))
                    ? url('/documents/upload/' . $app->document_upload_token)
                    : null;

                return [
                    'id'                 => $iv->uuid,
                    'uuid'               => $iv->uuid,
                    'applicationId'      => $app?->uuid ?? $iv->application_uuid,
                    'applicationUuid'    => $app?->uuid ?? $iv->application_uuid,
                    'candidateName'      => $iv->candidate_name,
                    'candidatePhone'     => $iv->candidate_phone ?? '—',
                    'jobTitle'           => $iv->job_title ?? 'General Role',
                    'company'            => $iv->company ?? 'ATS Client',
                    'scheduledBy'        => $iv->scheduled_by ?? 'Admin',
                    'interviewer'        => $iv->interviewer ?? $iv->scheduled_by ?? 'Admin',
                    'round'              => $iv->round ?? 'HR Screening',
                    'meetingLink'        => $iv->meeting_link ?? '',
                    'scheduledAt'        => $iv->scheduled_at ? $iv->scheduled_at->format('d M Y') : null,
                    'date'               => $iv->interview_date ? $iv->interview_date->format('Y-m-d') : null,
                    'time'               => $iv->interview_time,
                    'mode'               => $iv->mode ?? 'phone',
                    'status'             => $iv->status ?? 'scheduled',
                    'result'             => $iv->result ?? 'pending',
                    'interested'         => $iv->interested,
                    'remark'             => $iv->remark,
                    'hasApplication'     => (bool) $app,
                    'documentsStatus'    => $app?->documents_status ?? 'not_requested',
                    'documentUploadUrl'  => $uploadUrl,
                ];
            });

        // Team members & enriched jobs with address for scheduling interview
        $jobsQuery = JobPost::query()->with('companyRelation:uuid,name,address,location');

        if ($admin->isSuperAdmin()) {
            $teamMembers = Admin::where('status', 1)
                ->select('id', 'uuid', 'name', 'role', 'phone', 'email')
                ->orderBy('name')
                ->get();
        } elseif ($admin->isAdmin()) {
            $teamMembers = Admin::where('created_by', $admin->id)
                ->where('role', 'team_member')
                ->where('status', 1)
                ->select('id', 'uuid', 'name', 'role', 'phone', 'email')
                ->orderBy('name')
                ->get();
            $teamMemberIds = Admin::where('created_by', $admin->id)->pluck('id')->toArray();
            $clusterIds = array_merge([$admin->id], $teamMemberIds);
            $jobsQuery->where(function ($q) use ($clusterIds) {
                $q->whereIn('created_by', $clusterIds)
                  ->orWhereIn('assigned_to', $clusterIds);
            });
        } else {
            $teamMembers = collect([$admin]);
            $jobsQuery->where(function ($q) use ($admin) {
                $q->where('created_by', $admin->id)
                  ->orWhere('assigned_to', $admin->id);
            });
        }

        $jobs = $jobsQuery->orderBy('title')->get()->map(function ($j) {
            return [
                'id'              => $j->uuid,
                'uuid'            => $j->uuid,
                'title'           => $j->title,
                'company'         => $j->company,
                'location'        => $j->location,
                'company_address' => $j->companyRelation?->address ?: $j->location ?: '',
            ];
        });

        $teamMembers = $teamMembers->map(fn($m) => [
            'id'    => $m->uuid,
            'uuid'  => $m->uuid,
            'name'  => $m->name,
            'role'  => $m->role,
            'phone' => $m->phone,
            'email' => $m->email,
        ])->values();

        // Registered candidates with applied jobs
        $candidates = \App\Models\User::query()
            ->select('id', 'uuid', 'full_name', 'phone', 'email', 'city', 'job_title')
            ->latest()
            ->take(300)
            ->get()
            ->map(function ($u) {
                $apps = \App\Models\JobApplication::with('jobPost:id,uuid')->where(function ($q) use ($u) {
                    $q->where('candidate_uuid', $u->uuid)->orWhere('candidate_id', $u->id);
                })->get(['id', 'uuid', 'job_id', 'job_uuid']);

                $appJobUuids = $apps->map(fn($a) => $a->job_uuid ?: $a->jobPost?->uuid)->filter()->values()->toArray();
                $appliedApps = $apps->filter(fn($a) => !empty($a->job_uuid) || !empty($a->jobPost?->uuid))
                    ->mapWithKeys(fn($a) => [(string) ($a->job_uuid ?: $a->jobPost?->uuid) => $a->uuid])
                    ->toArray();

                return [
                    'id'                   => $u->uuid,
                    'uuid'                 => $u->uuid,
                    'name'                 => $u->full_name,
                    'phone'                => $u->phone,
                    'email'                => $u->email,
                    'city'                 => $u->city,
                    'job_title'            => $u->job_title,
                    'applied_job_ids'      => $appJobUuids,
                    'applied_applications' => $appliedApps,
                ];
            });

        return Inertia::render('Admin/Interviews', [
            'interviews'  => $interviews,
            'teamMembers' => $teamMembers,
            'jobs'        => $jobs,
            'candidates'  => $candidates,
            'canViewAll'  => $canViewAll,
            'scope'       => $scope,
        ]);
    }

    public function searchCandidates(Request $request)
    {
        $q = trim($request->get('q', ''));
        $jobId = $request->get('job_id');

        $query = \App\Models\User::query()
            ->select('id', 'uuid', 'full_name', 'phone', 'email', 'city', 'job_title');

        if ($q !== '') {
            $query->where(function ($w) use ($q) {
                $w->where('full_name', 'like', "%{$q}%")
                  ->orWhere('phone', 'like', "%{$q}%")
                  ->orWhere('email', 'like', "%{$q}%");
            });
        }

        $jobPostFilter = $jobId ? \App\Models\JobPost::findByUuidOrId($jobId) : null;

        $candidates = $query->latest()->take(50)->get()->map(function ($u) use ($jobId, $jobPostFilter) {
            $hasApplied = false;
            $applicationId = null;
            if ($jobId) {
                $app = \App\Models\JobApplication::where(function ($q) use ($u) {
                        $q->where('candidate_uuid', $u->uuid)->orWhere('candidate_id', $u->id);
                    })
                    ->where(function ($q) use ($jobId, $jobPostFilter) {
                        $q->where('job_uuid', $jobId);
                        if ($jobPostFilter) {
                            $q->orWhere('job_id', $jobPostFilter->id)->orWhere('job_uuid', $jobPostFilter->uuid);
                        }
                    })
                    ->first();
                if ($app) {
                    $hasApplied = true;
                    $applicationId = $app->uuid ?: $app->id;
                }
            }
            return [
                'id'             => $u->uuid,
                'uuid'           => $u->uuid,
                'name'           => $u->full_name,
                'phone'          => $u->phone,
                'email'          => $u->email,
                'city'           => $u->city,
                'has_applied'    => $hasApplied,
                'application_id' => $applicationId,
            ];
        });

        return response()->json(['candidates' => $candidates]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'jobId'          => 'nullable|integer|exists:job_posts,id',
            'candidateName'  => 'required|string|min:2|max:255',
            'candidatePhone' => ['required', 'regex:/^[6-9]\d{9}$/'],
            'candidateEmail' => 'nullable|email|max:255',
            'jobTitle'       => 'nullable|string|max:255',
            'company'        => 'nullable|string|max:255',
            'companyAddress' => 'nullable|string|max:1000',
            'date'           => 'required|date|after_or_equal:today',
            'time'           => 'required|string|max:20',
            'mode'           => 'required|in:phone,video,in_person',
            'interviewer'    => 'required|string|max:255',
            'round'          => 'nullable|string|max:100',
            'meetingLink'    => 'nullable|string|max:1000',
            'applicationId'  => 'nullable|string|max:255',
        ], [
            'candidateName.required'  => 'Candidate name is required.',
            'candidateName.min'       => 'Candidate name must be at least 2 characters.',
            'candidatePhone.required' => 'Candidate 10-digit mobile number is required.',
            'candidatePhone.regex'    => 'Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.',
            'date.required'           => 'Interview date is required.',
            'date.after_or_equal'     => 'Interview date cannot be in the past.',
            'time.required'           => 'Interview time is required.',
            'mode.required'           => 'Please select interview mode.',
            'interviewer.required'    => 'Please specify who will conduct the interview.',
        ]);

        $venueOrMeeting = $validated['meetingLink'] ?? null;
        if ($validated['mode'] === 'in_person' && empty($venueOrMeeting)) {
            $venueOrMeeting = $validated['companyAddress'] ?? 'Company Premises';
        }

        $jobPost = !empty($validated['jobId'])
            ? \App\Models\JobPost::findByUuidOrId($validated['jobId'])
            : null;

        $app = null;
        if (!empty($validated['applicationId'])) {
            $appKey = (string) $validated['applicationId'];
            $app = JobApplication::with('jobPost')
                ->where(function ($q) use ($appKey) {
                    if (ctype_digit($appKey)) {
                        $q->where('uuid', $appKey)->orWhere('id', (int) $appKey);
                    } else {
                        $q->where('uuid', $appKey);
                    }
                })
                ->first();
        }

        $phoneDigits = substr(preg_replace('/\D/', '', $validated['candidatePhone']), -10);
        $candidateUser = User::where(function ($q) use ($validated, $phoneDigits) {
                $q->where('phone', $validated['candidatePhone'])
                  ->orWhere('phone', 'like', "%{$phoneDigits}");
                if (!empty($validated['candidateEmail'])) {
                    $q->orWhere('email', $validated['candidateEmail']);
                }
            })
            ->first();

        if (!$app) {
            $app = JobApplication::with('jobPost')
                ->where(function ($q) use ($candidateUser, $validated, $phoneDigits) {
                    if ($candidateUser) {
                        $q->where('candidate_uuid', $candidateUser->uuid)
                          ->orWhere('candidate_id', $candidateUser->id);
                    }
                    $q->orWhere('candidate_phone', $validated['candidatePhone'])
                      ->orWhere('candidate_phone', 'like', "%{$phoneDigits}");
                })
                ->when($jobPost, function ($q) use ($jobPost) {
                    $q->where(function ($jq) use ($jobPost) {
                        $jq->where('job_id', $jobPost->id)
                           ->orWhere('job_uuid', $jobPost->uuid);
                    });
                }, function ($q) use ($validated) {
                    $q->when(!empty($validated['jobTitle']), function ($tq) use ($validated) {
                        $tq->whereHas('jobPost', function ($jq) use ($validated) {
                            $jq->where('title', 'like', '%' . $validated['jobTitle'] . '%');
                        });
                    });
                })
                ->latest()
                ->first();
        }

        // Enforce strict sequence: Job Apply -> Interview Schedule -> Interview Pass -> Doc Upload -> Offer Letter
        if (!$app) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'applicationId' => 'Candidate has not applied for this job yet. Please make sure the candidate applies to this job first before scheduling an interview.',
            ]);
        }

        $resolvedJobUuid = $app->job_uuid ?? $jobPost?->uuid ?? $app->jobPost?->uuid;

        $currentActor = auth('admin')->user();
        $resolvedCompanyUuid = $jobPost?->company_uuid ?? $app->jobPost?->company_uuid;
        if (!$resolvedCompanyUuid && !empty($validated['company'])) {
            $resolvedCompanyUuid = \App\Models\Company::where('name', $validated['company'])->value('uuid');
        }

        $interview = Interview::create([
            'candidate_uuid'   => $candidateUser?->uuid ?? $app->candidate_uuid,
            'job_uuid'         => $resolvedJobUuid,
            'application_uuid' => $app->uuid,
            'application_id'   => $app->id,
            'candidate_name'   => $validated['candidateName'],
            'candidate_phone'  => $validated['candidatePhone'],
            'job_title'        => $validated['jobTitle'] ?? $jobPost?->title ?? $app->jobPost?->title,
            'company'          => $validated['company'] ?? $jobPost?->company ?? $app->jobPost?->company,
            'company_uuid'     => $resolvedCompanyUuid,
            'interview_date'   => $validated['date'],
            'lineup_date'      => now()->toDateString(),
            'interview_time'   => $validated['time'],
            'mode'             => $validated['mode'],
            'scheduled_by'     => $currentActor?->name ?? 'Admin',
            'recruiter_id'     => $currentActor?->id,
            'recruiter_name'   => $currentActor?->name ?? 'Admin',
            'interviewer'      => $validated['interviewer'],
            'round'            => $validated['round'] ?? 'HR Screening',
            'meeting_link'     => $venueOrMeeting,
            'status'           => 'scheduled',
        ]);

        // If an associated application exists, sync its status and interview details immediately
        if ($app) {
            $app->status = 'interview_scheduled';
            try {
                $app->interview_date_time = Carbon::parse($validated['date'] . ' ' . $validated['time']);
            } catch (\Throwable $e) {
                $app->interview_date_time = now();
            }
            $app->interview_mode = $validated['mode'];
            $app->interview_address = $venueOrMeeting;
            $app->interview_contact_person = $validated['interviewer'];
            $app->interview_confirmed_at = now();
            $app->reviewed_at = now();
            $app->save();
        }

        // 1. Dispatch MailService (Candidate + Interviewer + Admin) via defer()
        $interviewPayload = array_merge($validated, [
            'candidateEmail'   => $validated['candidateEmail'] ?? null,
            'interviewAddress' => $venueOrMeeting,
        ]);
        defer(function () use ($interview, $interviewPayload) {
            try {
                MailService::sendInterviewScheduled($interview, $interviewPayload);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Failed sending interview scheduled email/notifications: ' . $e->getMessage());
            }
        });

        // 2. Build WhatsApp invite message and log
        $cleanPhone = preg_replace('/\D/', '', $validated['candidatePhone']);
        $venueText = $validated['mode'] === 'in_person'
            ? ("🏢 Venue / Address: " . ($venueOrMeeting ?: 'Company Office'))
            : ($validated['mode'] === 'video' ? ("🎥 Meeting Link: " . ($venueOrMeeting ?: 'Will be shared shortly')) : "📞 Mode: Phone Call");

        $waMsg = "Hello " . $validated['candidateName'] . ",\n\n"
            . "Your interview for *" . (($validated['jobTitle'] ?? $interview->job_title) ?: 'the job role') . "* at *" . (($validated['company'] ?? $interview->company) ?: 'ATS Client') . "* is confirmed!\n\n"
            . "📅 Date: " . $validated['date'] . "\n"
            . "⏰ Time: " . $validated['time'] . "\n"
            . "📌 Round: " . (($validated['round'] ?? null) ?: 'HR Screening') . "\n"
            . $venueText . "\n"
            . "👤 Interviewer: " . $validated['interviewer'] . "\n\n"
            . "Please be prepared 10 minutes prior.\nBest regards,\nATS TECHNOLOGY PVT LTD";

        $waUrl = "https://wa.me/91" . $cleanPhone . "?text=" . urlencode($waMsg);

        try {
            \App\Models\WhatsappLog::create([
                'phone'   => $cleanPhone,
                'message' => $waMsg,
                'status'  => 'sent',
            ]);
        } catch (\Throwable $e) {}

        AuditLogService::log(
            action: 'interview_scheduled',
            description: "Interview scheduled for candidate {$interview->candidate_name} ({$interview->job_title}) on {$validated['date']} at {$validated['time']}.",
            details: [
                'interview_id'   => $interview->id,
                'candidate_name' => $interview->candidate_name,
                'interviewer'    => $interview->interviewer_name,
                'round'          => $interview->round_name,
                'date'           => $validated['date'],
                'time'           => $validated['time'],
                'platform'       => 'web',
            ],
            module: 'interviews',
            entity: $interview,
            status: 'success'
        );

        return redirect()->back()->with([
            'success'      => 'Interview scheduled! Email sent to candidate & interviewer, WhatsApp invite generated.',
            'whatsapp_url' => $waUrl,
        ]);
    }

    public function updateStatus(Request $request, Interview $interview)
    {
        $validated = $request->validate([
            'status' => 'required|in:scheduled,done,no_show,rescheduled,cancelled',
        ]);

        $newStatus = $validated['status'];
        if ($interview->status === $newStatus) {
            return redirect()->back()->with('info', "Interview is already '{$newStatus}'.");
        }

        if (in_array($interview->result, ['passed', 'failed'], true)) {
            return redirect()->back()->with('error', "Interview result is finalized as '{$interview->result}'. Status is locked.");
        }

        if ($interview->status === 'cancelled') {
            return redirect()->back()->with('error', 'Cancelled interview is locked and cannot be updated.');
        }

        if ($interview->status === 'done') {
            return redirect()->back()->with('error', 'Completed interview cannot move back to Scheduled/Rescheduled/No Show. Mark Pass or Fail.');
        }

        if ($interview->status === 'no_show' && !in_array($newStatus, ['rescheduled', 'cancelled'], true)) {
            return redirect()->back()->with('error', 'Candidate was marked No Show. You can only Reschedule or Cancel.');
        }

        if ($interview->status === 'rescheduled' && $newStatus === 'scheduled') {
            return redirect()->back()->with('error', 'Rescheduled interview cannot revert to Scheduled.');
        }

        $oldStatus = $interview->status;
        $interview->update(['status' => $newStatus]);

        // Dispatch interview status update to Super Admin and candidate via defer()
        defer(function () use ($interview, $validated) {
            try {
                MailService::sendInterviewStatusUpdated($interview, $validated['status']);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Failed sending interview status update email/notifications: ' . $e->getMessage());
            }
        });

        AuditLogService::log(
            action: 'interview_status_updated',
            description: "Interview #{$interview->id} for {$interview->candidate_name} status updated from '{$oldStatus}' to '{$validated['status']}'.",
            details: [
                'interview_id' => $interview->id,
                'old_status'   => $oldStatus,
                'new_status'   => $validated['status'],
                'platform'     => 'web',
            ],
            module: 'interviews',
            entity: $interview,
            status: 'success'
        );

        return redirect()->back()->with('success', 'Interview status updated.');
    }

    public function updateRemark(Request $request, Interview $interview)
    {
        $validated = $request->validate([
            'remark'     => 'nullable|string',
            'interested' => 'nullable|boolean',
        ]);

        $data = [];
        if ($request->has('remark')) {
            $data['remark'] = $validated['remark'];
        }
        if ($request->has('interested')) {
            $data['interested'] = $validated['interested'];
        }

        $interview->update($data);

        return redirect()->back()->with('success', 'Interview remark saved.');
    }

    /**
     * Mark interview result as Passed / Failed and auto-generate Document Upload Link on Pass.
     */
    public function updateResult(Request $request, Interview $interview)
    {
        $validated = $request->validate([
            'result' => 'required|in:pending,passed,failed',
            'remark' => 'nullable|string',
        ]);

        $admin = auth('admin')->user();
        $result = $validated['result'];

        if (in_array($interview->status, ['cancelled', 'no_show'], true)) {
            return redirect()->back()->with('error', "Cannot mark Pass/Fail when interview status is '{$interview->status}'. Reschedule first if applicable.");
        }

        if (in_array($interview->result, ['passed', 'failed'], true)) {
            return redirect()->back()->with('error', "Interview result is already locked as '{$interview->result}'.");
        }

        $updateData = [
            'result'            => $result,
            'result_updated_at' => now(),
            'result_updated_by' => $admin?->id,
        ];
        if (in_array($result, ['passed', 'failed'], true)) {
            $updateData['status'] = 'done';
        }
        if ($request->filled('remark')) {
            $updateData['remark'] = $validated['remark'];
        }
        $interview->update($updateData);

        $app = $interview->application;
        if (!$app && !empty($interview->application_id)) {
            $app = JobApplication::find($interview->application_id);
        }
        if (!$app) {
            $phoneDigits = !empty($interview->candidate_phone)
                ? substr(preg_replace('/\D/', '', $interview->candidate_phone), -10)
                : '';
            $jobIdFromUuid = !empty($interview->job_uuid)
                ? \App\Models\JobPost::where('uuid', $interview->job_uuid)->value('id')
                : null;

            $app = JobApplication::query()
                ->where(function ($q) use ($interview, $phoneDigits) {
                    if (!empty($interview->candidate_uuid)) {
                        $q->where('candidate_uuid', $interview->candidate_uuid);
                    }
                    if ($phoneDigits !== '') {
                        $q->orWhere('candidate_phone', $interview->candidate_phone)
                          ->orWhere('candidate_phone', 'like', "%{$phoneDigits}");
                    }
                })
                ->when(!empty($interview->job_uuid) || $jobIdFromUuid, function ($q) use ($interview, $jobIdFromUuid) {
                    $q->where(function ($jq) use ($interview, $jobIdFromUuid) {
                        if (!empty($interview->job_uuid)) {
                            $jq->where('job_uuid', $interview->job_uuid);
                        }
                        if ($jobIdFromUuid) {
                            $jq->orWhere('job_id', $jobIdFromUuid);
                        }
                    });
                })
                ->when(empty($interview->job_uuid) && !empty($interview->job_title), function ($q) use ($interview) {
                    $q->whereHas('jobPost', fn($jq) => $jq->where('title', $interview->job_title));
                })
                ->latest()
                ->first();

            if ($app) {
                $interview->update([
                    'application_id'   => $app->id,
                    'application_uuid' => $app->uuid,
                    'job_uuid'         => $interview->job_uuid ?? $app->job_uuid ?? $app->jobPost?->uuid,
                ]);
            }
        }

        $uploadUrl = null;
        if ($app) {
            if ($result === 'passed') {
                if (!in_array($app->status, ['offer_letter_generated', 'hired'], true)) {
                    $app->status = 'interview_passed';
                }
                $uploadUrl = OfferLetterService::ensureDocumentUploadLink($app);

                // Instant in-app notification for Candidate right away (before deferred email)
                try {
                    $candUser = $app->candidate
                        ?? ($app->candidate_uuid ? User::where('uuid', $app->candidate_uuid)->first() : User::find($app->candidate_id));
                    $jobTitle = $app->jobPost?->title ?: ($interview->job_title ?: 'Applied Position');
                    $companyName = $app->jobPost?->company ?: ($interview->company ?: 'ATS Partner');
                    if ($candUser) {
                        \App\Services\PushNotificationService::sendToUser(
                            $candUser,
                            "Interview Passed! Upload Documents 📄",
                            "Congratulations! You passed the interview for {$jobTitle} at {$companyName}. Click to upload your verification documents.",
                            [
                                'type'             => 'document_upload_requested',
                                'application_id'   => $app->id,
                                'application_uuid' => $app->uuid,
                                'upload_url'       => $uploadUrl,
                            ],
                            'shortlisted',
                            $uploadUrl
                        );
                    }

                    $offerAppUrl = url('/admin/offer-letters?application=' . urlencode($app->uuid));
                    $otherAdminIds = Admin::where('role', 'super_admin')
                        ->where('id', '!=', $admin?->id)
                        ->pluck('id')
                        ->toArray();
                    if ($app->jobPost?->created_by && (int) $app->jobPost->created_by !== (int) $admin?->id) {
                        $otherAdminIds[] = (int) $app->jobPost->created_by;
                    }
                    foreach (array_unique($otherAdminIds) as $targetAdminId) {
                        \App\Models\AdminNotification::create([
                            'admin_id' => $targetAdminId,
                            'type'     => 'document_upload_requested',
                            'title'    => "Interview Passed: {$app->candidate_name}",
                            'body'     => "{$app->candidate_name} passed the interview for {$jobTitle}. Document upload link generated.",
                            'data'     => [
                                'application_id'   => $app->id,
                                'application_uuid' => $app->uuid,
                                'action_url'       => $offerAppUrl,
                            ],
                        ]);
                    }
                } catch (\Throwable $e) {}

                defer(function () use ($app, $uploadUrl) {
                    try {
                        MailService::sendDocumentUploadLink($app, $uploadUrl, false);
                    } catch (\Throwable $e) {
                        \Illuminate\Support\Facades\Log::warning('Failed sending document upload link after interview pass: ' . $e->getMessage());
                    }
                });
            } elseif ($result === 'failed') {
                $app->status = 'not_selected';
                $app->save();
                try {
                    \App\Services\PushNotificationService::notifyApplicationStatusChange($app, 'not_selected');
                } catch (\Throwable $e) {}
            }
        }

        AuditLogService::log(
            action: 'interview_result_' . $result,
            description: "Interview #{$interview->id} for {$interview->candidate_name} marked as '{$result}'" . ($uploadUrl ? ' and document upload link generated.' : '.'),
            details: [
                'interview_id' => $interview->id,
                'result'       => $result,
                'upload_url'   => $uploadUrl,
            ],
            module: 'interviews',
            entity: $interview,
            status: 'success',
            actor: $admin
        );

        if ($result === 'passed') {
            $msg = $uploadUrl
                ? 'Interview marked Passed! Document upload link generated & sent to candidate.'
                : 'Interview marked Passed! (Note: No linked Job Application found — link candidate via Applications to generate document upload link.)';
            return redirect()->back()->with([
                'success'             => $msg,
                'document_upload_url' => $uploadUrl,
                'action_url'          => $uploadUrl,
            ]);
        }

        return redirect()->back()->with('success', 'Interview result updated.');
    }
}
