<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\Admin;
use App\Services\AuditLogService;
use App\Services\MailService;
use App\Services\OfferLetterService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class JobApplicationController extends Controller
{
    public function index(Request $request): Response
    {
        $admin = auth('admin')->user();
        $canViewAll = $admin && ($admin->isSuperAdmin() || in_array('view_all_applications', $admin->permissionList(), true));
        $scope = $request->query('scope', $canViewAll ? 'all' : 'your');
        if (! $canViewAll) {
            $scope = 'your';
        }

        $query = JobApplication::query()
            ->with(['jobPost.companyRelation', 'assignedCallingMember', 'candidate.defaultResume', 'documents.reviewer', 'interviews', 'documentsReviewer'])
            ->latest();

        if ($request->filled('job_id')) {
            $jobKey = (string) $request->input('job_id');
            $query->where(function ($q) use ($jobKey) {
                $q->where('job_uuid', $jobKey)
                  ->orWhereHas('jobPost', fn($jq) => $jq->whereUuidOrId($jobKey));
            });
        }
        if ($request->filled('job_uuid')) {
            $query->whereHas('jobPost', fn($q) => $q->where('uuid', $request->input('job_uuid')));
        }

        if ($scope === 'your') {
            if ($admin->isAdmin()) {
                $teamMemberIds = Admin::where('created_by', $admin->id)->pluck('id')->toArray();
                $clusterIds = array_merge([$admin->id], $teamMemberIds);
                $clusterJobIds = \App\Models\JobPost::whereIn('created_by', $clusterIds)
                    ->orWhereIn('assigned_to', $clusterIds)
                    ->orWhere('assigned_to', $admin->id)
                    ->pluck('id')
                    ->toArray();

                $query->where(function ($q) use ($clusterJobIds, $clusterIds, $admin) {
                    $q->whereIn('job_id', $clusterJobIds)
                      ->orWhereIn('assigned_calling_team_member_id', $clusterIds)
                      ->orWhere('assigned_calling_team_member_id', $admin->id);
                });
            } else {
                $myJobIds = \App\Models\JobPost::where('created_by', $admin->id)
                    ->orWhere('assigned_to', $admin->id)
                    ->pluck('id')
                    ->toArray();

                $query->where(function ($q) use ($myJobIds, $admin) {
                    $q->whereIn('job_id', $myJobIds)
                      ->orWhere('assigned_calling_team_member_id', $admin->id);
                });
            }
        }

        $applications = $query->get()->map(function ($app) {
            $answers = is_array($app->answers) ? $app->answers : (json_decode($app->answers ?? '[]', true) ?: []);

            // Skills
            $skills = $app->candidate_skills;
            if (empty($skills) && !empty($answers['skills'])) {
                $skills = $answers['skills'];
            }
            if (is_string($skills)) {
                $decoded = json_decode($skills, true);
                $skills = is_array($decoded) ? $decoded : array_filter(array_map('trim', explode(',', $skills)));
            }
            if (empty($skills) && !empty($app->candidate?->skills)) {
                $skills = $app->candidate->skills;
            }
            if (!is_array($skills)) {
                $skills = [];
            }

            // Experience
            $experience = $app->candidate_experience ?: ($answers['experience'] ?? ($app->candidate?->total_experience_years ?? null));

            // Salaries
            $currentSalary = $app->current_salary ?: ($answers['currentSalary'] ?? ($app->candidate?->current_ctc ?? null));
            $expectedSalary = $app->expected_salary ?: ($answers['expectedSalary'] ?? ($app->candidate?->expected_ctc ?? null));

            // Designation & Company
            $currentTitle = $answers['currentTitle'] ?? ($app->candidate?->job_title ?? null);
            $lastCompany = $app->last_company ?: ($answers['lastCompany'] ?? null);

            // Notice & Last Working Day
            $noticePeriod = $app->notice_period ?: ($answers['notice'] ?? ($app->candidate?->notice_period_days ? $app->candidate->notice_period_days . ' Days' : null));
            $lastWorkingDayRaw = $app->last_working_day ?: ($answers['lastWorkingDay'] ?? null);
            $lastWorkingDay = null;
            if ($lastWorkingDayRaw) {
                try {
                    $lastWorkingDay = \Carbon\Carbon::parse($lastWorkingDayRaw)->format('d M Y');
                } catch (\Throwable $e) {
                    $lastWorkingDay = $lastWorkingDayRaw;
                }
            }

            // Education
            $qualification = $answers['qualification'] ?? ($app->candidate?->education ?? null);
            $educationDegree = $answers['educationDegree'] ?? null;
            $educationInstitute = $answers['educationInstitute'] ?? null;

            // Cover letter / Statement
            $coverLetter = $app->cover_letter ?: ($answers['whyApply'] ?? null);

            // Portfolio & LinkedIn
            $portfolio = $answers['portfolio'] ?? ($app->candidate?->portfolio ?? null);
            $linkedin = $answers['linkedin'] ?? ($app->candidate?->linkedin ?? null);

            // Location
            $userCity = $app->city ?: ($answers['city'] ?? ($app->candidate?->city ?? 'India'));
            $userArea = $app->candidate?->area ?? null;
            $userState = $app->candidate?->state ?? null;

            // Resume URL
            $resumeUrl = $app->resume_url;
            if (!empty($resumeUrl)) {
                if (!str_starts_with($resumeUrl, 'http://') && !str_starts_with($resumeUrl, 'https://')) {
                    $cleanPath = ltrim($resumeUrl, '/');
                    if (str_starts_with($cleanPath, 'storage/')) {
                        $resumeUrl = asset($cleanPath);
                    } else {
                        $resumeUrl = asset('storage/' . $cleanPath);
                    }
                }
            } else {
                $resumeUrl = $app->candidate?->defaultResume?->file_url ?? ($app->candidate?->resumes?->first()?->file_url ?? null);
            }

            // Job post salary string
            $jobPost = $app->jobPost ?: ($app->job ?: (!empty($app->job_id) ? \App\Models\JobPost::find($app->job_id) : null));
            $isJobClosed = !$jobPost 
                || (bool) ($jobPost->is_deleted ?? false) 
                || !in_array(strtolower((string) ($jobPost->status ?? '')), ['active', 'approved']) 
                || ($jobPost->last_date && \Carbon\Carbon::parse($jobPost->last_date)->endOfDay()->isPast());

            $jobSalaryMin = $jobPost?->min_salary;
            $jobSalaryMax = $jobPost?->max_salary;
            $jobSalaryType = $jobPost?->salary_type ?? 'monthly';
            $jobSalaryText = null;
            if ($jobSalaryMin || $jobSalaryMax) {
                if ($jobSalaryMin && $jobSalaryMax) {
                    $jobSalaryText = '₹' . number_format($jobSalaryMin) . ' - ₹' . number_format($jobSalaryMax);
                } elseif ($jobSalaryMin) {
                    $jobSalaryText = 'From ₹' . number_format($jobSalaryMin);
                } else {
                    $jobSalaryText = 'Up to ₹' . number_format($jobSalaryMax);
                }
            }

            return [
                'id'                 => $app->uuid,
                'uuid'               => $app->uuid,
                'jobId'              => $jobPost?->uuid ?? $app->job_uuid,
                'userName'           => $app->candidate_name ?? ($app->candidate->full_name ?? 'Applicant'),
                'userPhone'          => $app->candidate_phone ?? ($app->candidate->phone ?? '—'),
                'userEmail'          => $app->candidate_email ?? ($app->candidate->email ?? null),
                'userCity'           => $userCity,
                'userArea'           => $userArea,
                'userState'          => $userState,
                'userGender'         => $app->candidate?->gender ?? null,
                'userDob'            => $app->candidate?->dob ? $app->candidate->dob->format('d M Y') : null,
                'jobTitle'           => $jobPost->title ?? 'General Position',
                'company'            => $jobPost->company ?? ($jobPost->companyRelation->name ?? 'ATS Client'),
                'jobLocation'        => $jobPost->location ?? null,
                'companyAddress'     => $jobPost?->companyRelation?->address ?: ($jobPost?->location ?: ''),
                'jobType'            => $jobPost->job_type ?? null,
                'jobSalary'          => $jobSalaryText,
                'jobSalaryType'      => $jobSalaryType,
                'isJobClosed'        => $isJobClosed,
                'jobStatus'          => $jobPost?->status ?? 'closed',
                'jobPost'            => $jobPost ? [
                    'id'                   => $jobPost->uuid,
                    'uuid'                 => $jobPost->uuid,
                    'title'                => $jobPost->title,
                    'company'              => $jobPost->company,
                    'companyAbout'         => $jobPost->company_about,
                    'companyAddress'       => $jobPost->company_address ?: ($jobPost->companyRelation?->address ?? ''),
                    'location'             => $jobPost->location,
                    'description'          => $jobPost->description,
                    'jobType'              => $jobPost->job_type,
                    'salary'               => $jobSalaryText,
                    'salaryType'           => $jobSalaryType,
                    'experience'           => $jobPost->experience,
                    'minExperience'        => $jobPost->min_experience,
                    'maxExperience'        => $jobPost->max_experience,
                    'openings'             => $jobPost->openings,
                    'status'               => $jobPost->status,
                    'isDeleted'            => (bool) $jobPost->is_deleted,
                    'isClosed'             => $isJobClosed,
                    'skills'               => is_array($jobPost->skills) ? $jobPost->skills : (json_decode($jobPost->skills, true) ?: []),
                    'responsibilities'     => is_array($jobPost->key_responsibilities) ? $jobPost->key_responsibilities : [],
                    'qualifications'       => is_array($jobPost->qualifications) ? $jobPost->qualifications : (json_decode($jobPost->qualifications, true) ?: []),
                    'perks'                => is_array($jobPost->perks) ? $jobPost->perks : [],
                    'workingDays'          => $jobPost->working_days,
                    'shiftTiming'          => $jobPost->shift_timing,
                    'bonusOffered'         => $jobPost->bonus_offered,
                    'requiredDocuments'    => $app->getRequiredDocumentsList(),
                    'offerLetterTerms'     => $jobPost->offer_letter_terms,
                    'deadline'             => $jobPost->last_date ? $jobPost->last_date->format('d M Y') : null,
                    'postedAt'             => $jobPost->created_at ? $jobPost->created_at->format('d M Y') : null,
                    'contactPerson'        => $jobPost->contact_person,
                    'contactPhone'         => $jobPost->contact_phone,
                    'contactEmail'         => $jobPost->contact_email,
                ] : null,
                'status'             => $app->status ?? 'applied',
                'appliedAt'          => $app->created_at ? $app->created_at->format('d M Y') : 'Recent',
                'assignedTo'         => $app->assignedCallingMember?->uuid,
                'assignedToName'     => $app->assignedCallingMember->name ?? null,
                'remark'             => $app->admin_notes ?? $app->call_notes ?? null,
                'interviewDate'      => $app->interview_date_time ? $app->interview_date_time->format('d M Y, h:i A') : null,
                'interviewMode'      => $app->interview_mode,
                'interviewAddress'   => $app->interview_address,
                'interviewContact'   => $app->interview_contact_person,
                'resumeUrl'          => $resumeUrl,
                'currentTitle'       => $currentTitle,
                'experience'         => $experience,
                'currentSalary'      => $currentSalary,
                'expectedSalary'     => $expectedSalary,
                'lastCompany'        => $lastCompany,
                'noticePeriod'       => $noticePeriod,
                'lastWorkingDay'     => $lastWorkingDay,
                'skills'             => $skills,
                'qualification'      => $qualification,
                'educationDegree'    => $educationDegree,
                'educationInstitute' => $educationInstitute,
                'coverLetter'        => $coverLetter,
                'portfolio'          => $portfolio,
                'linkedin'           => $linkedin,
                'offerSalaryPackage' => $app->offer_salary_package,
                'offerJoiningDate'   => $app->offer_joining_date ? $app->offer_joining_date->format('d M Y') : null,
                'offerDesignation'   => $app->offer_designation,
                'offerWorkLocation'  => $app->offer_work_location,
                'offerFacilities'    => $app->offer_facilities ?: [],
                'offerTerms'         => $app->offer_terms,
                'offerLetterPdfUrl'  => $app->offer_letter_path ? route('admin.offer-letters.download', $app->uuid) : null,
                'offerLetterSentAt'  => $app->offer_letter_sent_at ? $app->offer_letter_sent_at->format('d M Y, h:i A') : null,
                'offerDefaults'      => OfferLetterService::buildJobOfferDefaults($app),
                'hasInterview'       => $app->interviews->isNotEmpty() || !empty($app->interview_date_time) || in_array($app->status, ['interview_scheduled', 'interview_passed', 'offer_letter_generated', 'hired'], true),
                'hasPassedInterview' => $app->hasPassedInterview(),
                'interviewResult'    => $app->interviews->sortByDesc('id')->first()?->result ?? ($app->hasPassedInterview() ? 'passed' : 'pending'),
                'documentUploadUrl'  => !empty($app->document_upload_token) ? url('/documents/upload/' . $app->document_upload_token) : null,
                'documentsStatus'    => $app->documents_status ?: 'not_requested',
                'documentsReviewNotes' => $app->documents_review_notes,
                'documentsReviewedAt'  => $app->documents_reviewed_at?->format('d M Y, h:i A'),
                'documentsReviewer'    => $app->documentsReviewer?->name,
                'requiredDocuments'  => $app->getRequiredDocumentsList(),
                'documents'          => $app->documents->map(fn($d) => [
                    'uuid'            => $d->uuid,
                    'id'              => $d->uuid,
                    'documentType'    => $d->document_type,
                    'fileName'        => $d->file_name,
                    'fileUrl'         => $d->file_url,
                    'status'          => $d->status,
                    'rejectionReason' => $d->rejection_reason,
                    'reviewerName'    => $d->reviewer?->name,
                    'uploadedAt'      => $d->created_at?->format('d M Y, h:i A'),
                ])->values(),
                'canGenerateOffer'   => $app->canGenerateOfferLetter(),
                'presence'           => $app->candidate ? \App\Services\PresenceService::getUserPresence($app->candidate) : null,
            ];
        });

        if ($admin->isSuperAdmin() || $admin->isAdmin()) {
            $teamMembers = Admin::whereIn('role', ['team_member', 'admin'])
                ->where('status', 1)
                ->get(['uuid', 'name', 'role', 'phone', 'email'])
                ->map(fn($m) => [
                    'id'    => $m->uuid,
                    'uuid'  => $m->uuid,
                    'name'  => $m->name,
                    'role'  => $m->role,
                    'phone' => $m->phone,
                    'email' => $m->email,
                ]);
        } else {
            $teamMembers = collect([]);
        }

        return Inertia::render('Admin/Applications', [
            'applications' => $applications,
            'teamMembers'  => $teamMembers,
            'canViewAll'   => $canViewAll,
            'scope'        => $scope,
            'filters'      => $request->only(['job_id', 'job_uuid', 'scope']),
        ]);
    }

    public function updateStatus(Request $request, JobApplication $application)
    {
        $validated = $request->validate([
            'status' => 'required|string|max:100',
        ]);

        $newStatus = $validated['status'];
        if ($application->status === $newStatus) {
            return redirect()->back()->with('info', "Application is already marked as '{$newStatus}'.");
        }

        if ($error = $this->validateStatusTransition($application, $newStatus)) {
            return redirect()->back()->with('error', $error);
        }

        $adminId = auth('admin')->id();

        // Check if admin ID exists in `members` table to satisfy the foreign key constraint
        $isValidMember = $adminId && DB::table('members')->where('id', $adminId)->exists();

        $application->status = $newStatus;
        $application->reviewed_at = now();
        $application->reviewed_by = $isValidMember ? $adminId : null;

        if ($newStatus === 'interview_passed') {
            \App\Models\Interview::where('application_id', $application->id)
                ->orWhere('application_uuid', $application->uuid)
                ->latest('id')
                ->limit(1)
                ->update([
                    'status'            => 'done',
                    'result'            => 'passed',
                    'result_updated_at' => now(),
                    'result_updated_by' => $adminId,
                ]);
            $uploadUrl = OfferLetterService::ensureDocumentUploadLink($application);
            defer(function () use ($application, $uploadUrl) {
                try {
                    MailService::sendDocumentUploadLink($application, $uploadUrl);
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning('Failed sending document upload link: ' . $e->getMessage());
                }
            });
        } else {
            $application->save();
        }

        // Dispatch Email, In-App Notification & Push Notification via defer() so Admin gets instant response
        defer(function () use ($application, $validated) {
            try {
                MailService::sendApplicationStatusChanged($application, $validated['status'], $application->admin_notes);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Failed sending application status email/notifications: ' . $e->getMessage());
            }
        });

        // Audit Trail Log
        AuditLogService::log(
            'application_status_updated',
            "Application #{$application->id} ({$application->candidate_name}) status updated to '{$validated['status']}'",
            ['new_status' => $validated['status'], 'notes' => $application->admin_notes],
            'applications',
            $application
        );

        return redirect()->back()->with('success', "Application status updated to {$validated['status']}.");
    }

    /**
     * Enforce conditional forward-only pipeline rules on Application Status updates.
     */
    protected function validateStatusTransition(JobApplication $application, string $target): ?string
    {
        $current = (string) ($application->status ?: 'applied');
        $terminal = ['hired', 'rejected', 'cancelled', 'not_selected'];

        if (in_array($current, $terminal, true)) {
            return "Pipeline is locked because application is already finalized as '" . str_replace('_', ' ', $current) . "'.";
        }

        if ($target === 'offer_letter_generated' && !$application->canGenerateOfferLetter()) {
            return 'Offer Letter requires Interview Passed and Approved Documents first.';
        }

        if ($target === 'hired' && !in_array($current, ['offer_letter_generated'], true) && empty($application->offer_letter_path)) {
            return 'Candidate can only be marked Hired after the Offer Letter is generated.';
        }

        $hasInterview = $application->interviews()->exists()
            || !empty($application->interview_date_time)
            || in_array($current, ['interview_scheduled', 'interview_passed', 'offer_letter_generated', 'hired'], true);

        if ($target === 'interview_passed' && !$hasInterview) {
            return 'Schedule an interview first before marking Interview Passed.';
        }

        if ($current === 'offer_letter_generated') {
            $allowed = ['hired', 'cancelled', 'not_selected', 'rejected'];
            return in_array($target, $allowed, true)
                ? null
                : 'Offer Letter is already generated. You can only mark Hired or Cancelled/Not Selected.';
        }

        if ($current === 'interview_passed' || $application->hasPassedInterview()) {
            $allowed = ['offer_letter_generated', 'rejected', 'cancelled', 'not_selected'];
            return in_array($target, $allowed, true)
                ? null
                : 'Candidate already passed the interview. Proceed to Documents Approval / Offer Letter (cannot move backward).';
        }

        if ($current === 'interview_scheduled') {
            $allowed = ['interview_passed', 'waiting_list', 'rejected', 'cancelled', 'not_selected'];
            return in_array($target, $allowed, true)
                ? null
                : 'Interview is already scheduled. Next valid steps: Interview Passed, Waiting List, or Not Selected/Cancelled.';
        }

        if ($current !== 'applied' && $target === 'applied') {
            return 'Cannot move application backward to Applied stage.';
        }

        return null;
    }

    public function assign(Request $request, JobApplication $application)
    {
        $validated = $request->validate([
            'team_member_id' => 'required|string',
        ]);

        $assignee = Admin::findByUuidOrId($validated['team_member_id']);
        if (!$assignee) {
            return redirect()->back()->withErrors(['team_member_id' => 'Selected staff member does not exist.']);
        }

        $application->assigned_calling_team_member_id = $assignee->id;
        $application->assigned_to_calling_team_at = now();
        $application->save();

        // Notify assigned team member and Super Admin via defer()
        $assigneeId = $assignee->id;
        defer(function () use ($application, $assigneeId) {
            try {
                $assignee = Admin::find($assigneeId);
                $jobTitle = $application->jobPost?->title ?: 'the job position';
                MailService::notifyAdmin(
                    $assigneeId,
                    "Application Assigned: {$application->candidate_name}",
                    "You have been assigned to handle the application of {$application->candidate_name} for '{$jobTitle}'.",
                    ['application_id' => $application->id]
                );
                MailService::notifySuperAdmin(
                    "Application Assigned to Team Member",
                    "Application of {$application->candidate_name} for '{$jobTitle}' assigned to " . ($assignee?->name ?? "Member #{$assigneeId}"),
                    ['application_id' => $application->id, 'assigned_to' => $assigneeId]
                );
            } catch (\Throwable $e) {}
        });

        AuditLogService::log(
            'application_assigned',
            "Application #{$application->id} ({$application->candidate_name}) assigned to team member " . ($assignee?->name ?? "#{$validated['team_member_id']}"),
            ['team_member_id' => $validated['team_member_id']],
            'applications',
            $application
        );

        return redirect()->back()->with('success', 'Application successfully assigned to team member.');
    }

    public function updateRemark(Request $request, JobApplication $application)
    {
        $validated = $request->validate([
            'remark' => 'required|string',
        ]);

        $application->admin_notes = $validated['remark'];
        $application->save();

        return redirect()->back()->with('success', 'Remark saved successfully.');
    }

    public function saveOfferDetails(Request $request, JobApplication $application)
    {
        if (!$application->hasPassedInterview()) {
            return redirect()->back()->with('error', 'Offer Letter blocked: Candidate must pass the interview first.');
        }

        if (!$application->areDocumentsApproved()) {
            return redirect()->back()->with('error', 'Offer Letter blocked: Candidate documents must be uploaded and approved by Admin or Team Member first.');
        }

        $validated = $request->validate([
            'salary'        => 'required|string|max:255',
            'joining_date'  => 'required|date',
            'designation'   => 'required|string|max:255',
            'work_location' => 'required|string|max:255',
            'working_days'  => 'nullable|string|max:120',
            'shift_timing'  => 'nullable|string|max:120',
            'facilities'    => 'nullable|array',
            'facilities.*'  => 'nullable|string|max:255',
            'terms'         => 'nullable|string',
        ]);

        $pdfPath = OfferLetterService::generateOfferPdf($application, $validated);

        $application->offer_salary_package      = $validated['salary'] ?? null;
        $application->offer_joining_date        = $validated['joining_date'] ?? null;
        $application->offer_designation         = $validated['designation'] ?? null;
        $application->offer_work_location       = $validated['work_location'] ?? null;
        $application->offer_facilities          = $validated['facilities'] ?? [];
        $application->offer_terms               = $validated['terms'] ?? null;
        $application->offer_letter_path         = $pdfPath;
        $application->offer_letter_triggered_at = now();
        $application->offer_letter_sent_at      = now();
        $application->status                    = 'offer_letter_generated';
        $application->save();

        // Dispatch Offer Letter Email (with PDF attachment) & Notifications
        try {
            MailService::sendOfferLetter($application, [
                'salary'        => $validated['salary'] ?? null,
                'joining_date'  => $validated['joining_date'] ?? null,
                'designation'   => $validated['designation'] ?? null,
                'work_location' => $validated['work_location'] ?? null,
                'facilities'    => $validated['facilities'] ?? [],
                'terms'         => $validated['terms'] ?? null,
                'pdf_path'      => $pdfPath,
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Failed sending offer letter email/notifications: ' . $e->getMessage());
        }

        AuditLogService::log(
            'offer_letter_generated',
            "Offer letter issued to {$application->candidate_name} for {$application->offer_designation} ({$application->offer_salary_package})",
            [
                'designation'  => $application->offer_designation,
                'salary'       => $application->offer_salary_package,
                'joining_date' => $application->offer_joining_date,
                'facilities'   => $application->offer_facilities,
                'pdf_path'     => $pdfPath,
            ],
            'offers',
            $application
        );

        return redirect()->back()->with('success', 'Offer Letter PDF successfully generated & sent via email to candidate.');
    }
}
