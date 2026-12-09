<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\CandidateDocument;
use App\Models\Interview;
use App\Models\JobApplication;
use App\Models\JobPost;
use App\Services\AuditLogService;
use App\Services\MailService;
use App\Services\OfferLetterService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class OfferLetterController extends Controller
{
    /**
     * Authorize current Admin / Team Member against an application.
     */
    protected function authorizeApplication(JobApplication $application): Admin
    {
        $admin = auth('admin')->user();
        if (!$admin) {
            abort(403, 'Unauthorized');
        }

        if ($admin->isSuperAdmin() || in_array('view_all_applications', $admin->permissionList(), true)) {
            return $admin;
        }

        $job = $application->jobPost ?: JobPost::find($application->job_id);
        if ($admin->isAdmin()) {
            $teamMemberIds = Admin::where('created_by', $admin->id)->pluck('id')->toArray();
            $clusterIds = array_merge([$admin->id], $teamMemberIds);
            $allowed = in_array((int) $application->assigned_calling_team_member_id, array_map('intval', $clusterIds), true)
                || ($job && (in_array((int) $job->created_by, array_map('intval', $clusterIds), true) || in_array((int) $job->assigned_to, array_map('intval', $clusterIds), true)));
            if (!$allowed) {
                abort(403, 'Unauthorized to manage this application.');
            }
            return $admin;
        }

        $allowed = ((int) $application->assigned_calling_team_member_id === (int) $admin->id)
            || ($job && ((int) $job->created_by === (int) $admin->id || (int) $job->assigned_to === (int) $admin->id));

        if (!$allowed) {
            abort(403, 'Unauthorized to manage this application.');
        }

        return $admin;
    }

    /**
     * Dedicated Offer Letters & Document Verification Pipeline Tab.
     */
    public function index(Request $request): Response
    {
        $admin = auth('admin')->user();
        $canViewAll = $admin && ($admin->isSuperAdmin() || in_array('view_all_applications', $admin->permissionList(), true));
        $scope = $request->query('scope', $canViewAll ? 'all' : 'your');
        if (!$canViewAll) {
            $scope = 'your';
        }

        $query = JobApplication::query()
            ->with(['jobPost.companyRelation', 'candidate', 'documents.reviewer', 'interviews', 'documentsReviewer', 'assignedCallingMember'])
            ->latest();

        if ($scope === 'your') {
            if ($admin->isAdmin()) {
                $teamMemberIds = Admin::where('created_by', $admin->id)->pluck('id')->toArray();
                $clusterIds = array_merge([$admin->id], $teamMemberIds);
                $clusterJobIds = JobPost::whereIn('created_by', $clusterIds)
                    ->orWhereIn('assigned_to', $clusterIds)
                    ->pluck('id')
                    ->toArray();

                $query->where(function ($q) use ($clusterJobIds, $clusterIds) {
                    $q->whereIn('job_id', $clusterJobIds)
                      ->orWhereIn('assigned_calling_team_member_id', $clusterIds);
                });
            } else {
                $myJobIds = JobPost::where('created_by', $admin->id)
                    ->orWhere('assigned_to', $admin->id)
                    ->pluck('id')
                    ->toArray();

                $query->where(function ($q) use ($myJobIds, $admin) {
                    $q->whereIn('job_id', $myJobIds)
                      ->orWhere('assigned_calling_team_member_id', $admin->id);
                });
            }
        }

        $pipelineApps = $query->get()->filter(function ($app) {
            return in_array($app->status, [
                'interview_scheduled',
                'interview_passed',
                'offer_letter_generated',
                'hired',
                'shortlisted',
            ], true)
                || $app->hasPassedInterview()
                || !empty($app->document_upload_token)
                || $app->documents->count() > 0;
        })->map(function ($app) {
            $job = $app->jobPost ?: $app->job;
            $latestInterview = $app->interviews->sortByDesc('id')->first();
            if (!$latestInterview) {
                $latestInterview = Interview::where('application_id', $app->id)
                    ->orWhere('application_uuid', $app->uuid)
                    ->latest('id')
                    ->first();
            }

            $passedInterview = $app->hasPassedInterview();
            $docsApproved = $app->areDocumentsApproved();
            $canGenerateOffer = $passedInterview && $docsApproved;
            $offerDefaults = OfferLetterService::buildJobOfferDefaults($app);

            $uploadUrl = !empty($app->document_upload_token)
                ? url('/documents/upload/' . $app->document_upload_token)
                : null;

            return [
                'id'                   => $app->uuid,
                'uuid'                 => $app->uuid,
                'userName'             => $app->candidate_name ?: ($app->candidate?->full_name ?: 'Applicant'),
                'userPhone'            => $app->candidate_phone ?: ($app->candidate?->phone ?: '—'),
                'userEmail'            => $app->candidate_email ?: ($app->candidate?->email ?: null),
                'userCity'             => $app->city ?: ($app->candidate?->city ?: 'India'),
                'jobId'                => $job?->uuid ?? $app->job_uuid,
                'jobUuid'              => $job?->uuid ?? $app->job_uuid,
                'jobTitle'             => $job?->title ?: 'General Position',
                'company'              => $offerDefaults['company'],
                'companyAddress'       => $offerDefaults['companyAddress'],
                'jobLocation'          => $job?->location ?: 'India',
                'jobType'              => $offerDefaults['jobType'],
                'workingDays'          => $offerDefaults['workingDays'],
                'shiftTiming'          => $offerDefaults['shiftTiming'],
                'bonusOffered'         => $offerDefaults['bonusOffered'],
                'status'               => $app->status,
                'appliedAt'            => $app->created_at ? $app->created_at->format('d M Y') : null,
                'assignedToName'       => $app->assignedCallingMember?->name,
                'interview'            => $latestInterview ? [
                    'uuid'         => $latestInterview->uuid,
                    'date'         => $latestInterview->interview_date?->format('d M Y'),
                    'time'         => $latestInterview->interview_time,
                    'mode'         => $latestInterview->mode,
                    'round'        => $latestInterview->round,
                    'scheduled_by' => $latestInterview->scheduled_by ?: ($latestInterview->recruiter_name ?: 'Admin'),
                    'status'       => $latestInterview->status,
                    'result'       => $latestInterview->result ?? 'pending',
                ] : null,
                'hasPassedInterview'   => $passedInterview,
                'documentUploadToken'  => $app->document_upload_token,
                'documentUploadUrl'    => $uploadUrl,
                'documentsStatus'      => $app->documents_status ?: 'not_requested',
                'documentsReviewNotes' => $app->documents_review_notes,
                'documentsReviewedAt'  => $app->documents_reviewed_at?->format('d M Y, h:i A'),
                'documentsReviewer'    => $app->documentsReviewer?->name,
                'requiredDocuments'    => $app->getRequiredDocumentsList(),
                'documents'            => $app->documents->map(fn($d) => [
                    'uuid'            => $d->uuid,
                    'id'              => $d->uuid,
                    'documentType'    => $d->document_type,
                    'fileName'        => $d->file_name,
                    'fileUrl'         => $d->file_url,
                    'mimeType'        => $d->mime_type,
                    'status'          => $d->status,
                    'rejectionReason' => $d->rejection_reason,
                    'reviewerName'    => $d->reviewer?->name,
                    'uploadedAt'      => $d->created_at?->format('d M Y, h:i A'),
                ])->values(),
                'canGenerateOffer'     => $canGenerateOffer,
                'offerDefaults'        => $offerDefaults,
                'offerSalaryPackage'   => $app->offer_salary_package,
                'offerJoiningDate'     => $app->offer_joining_date?->format('Y-m-d'),
                'offerJoiningDisplay'  => $app->offer_joining_date?->format('d M Y'),
                'offerDesignation'     => $app->offer_designation,
                'offerWorkLocation'    => $app->offer_work_location,
                'offerFacilities'      => $app->offer_facilities ?: [],
                'offerTerms'           => $app->offer_terms,
                'offerLetterPath'      => $app->offer_letter_path,
                'offerLetterPdfUrl'    => $app->offer_letter_path ? route('admin.offer-letters.download', $app->uuid) : null,
                'offerLetterSentAt'    => $app->offer_letter_sent_at?->format('d M Y, h:i A'),
            ];
        })->values();

        return Inertia::render('Admin/OfferLetters', [
            'applications' => $pipelineApps,
            'canViewAll'   => $canViewAll,
            'scope'        => $scope,
        ]);
    }

    /**
     * Generate (or refresh) the candidate's Document Upload Link after passing the interview.
     */
    public function generateDocumentLink(Request $request, JobApplication $application)
    {
        $admin = $this->authorizeApplication($application);

        if (!$application->hasPassedInterview()) {
            return redirect()->back()->with('error', 'Candidate must pass the interview before generating a document upload link.');
        }

        $refresh = (bool) $request->boolean('refresh', false);
        $uploadUrl = OfferLetterService::ensureDocumentUploadLink($application, $refresh);

        if ($request->boolean('send_email', true)) {
            defer(function () use ($application, $uploadUrl) {
                try {
                    MailService::sendDocumentUploadLink($application, $uploadUrl);
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning('Failed sending document upload link email: ' . $e->getMessage());
                }
            });
        }

        AuditLogService::log(
            action: 'document_upload_link_generated',
            description: "{$admin->name} generated document upload link for {$application->candidate_name}.",
            details: ['application_id' => $application->id, 'upload_url' => $uploadUrl],
            module: 'offers',
            entity: $application,
            status: 'success',
            actor: $admin
        );

        return redirect()->back()->with([
            'success'             => 'Document upload link generated and shared with candidate!',
            'document_upload_url' => $uploadUrl,
            'action_url'          => $uploadUrl,
        ]);
    }

    /**
     * Approve or Reject candidate uploaded documents (Admin or Team Member).
     */
    public function reviewDocuments(Request $request, JobApplication $application)
    {
        $admin = $this->authorizeApplication($application);

        $validated = $request->validate([
            'action'      => ['required', 'in:approve_all,approve_doc,reject_doc,reject_all'],
            'document_id' => ['nullable', 'string'],
            'reason'      => ['nullable', 'string', 'max:500'],
            'notes'       => ['nullable', 'string', 'max:1000'],
        ]);

        if (!$application->hasPassedInterview()) {
            return redirect()->back()->with('error', 'Interview must be passed before reviewing verification documents.');
        }

        $docs = CandidateDocument::where('application_id', $application->id)->get();
        if ($docs->isEmpty()) {
            return redirect()->back()->with('error', 'Candidate has not uploaded any documents yet.');
        }

        if (in_array($validated['action'], ['reject_doc', 'reject_all'], true) && empty(trim((string) ($validated['reason'] ?? '')))) {
            return redirect()->back()->with('error', 'Please enter a rejection reason so the candidate knows what to re-upload.');
        }

        $now = now();
        if ($validated['action'] === 'approve_all') {
            CandidateDocument::where('application_id', $application->id)->update([
                'status'           => 'approved',
                'rejection_reason' => null,
                'reviewed_by'      => $admin->id,
                'reviewed_at'      => $now,
            ]);
            $application->documents_status = 'approved';
        } elseif ($validated['action'] === 'reject_all') {
            CandidateDocument::where('application_id', $application->id)->update([
                'status'           => 'rejected',
                'rejection_reason' => $validated['reason'],
                'reviewed_by'      => $admin->id,
                'reviewed_at'      => $now,
            ]);
            $application->documents_status = 'rejected';
        } elseif ($validated['action'] === 'approve_doc' && !empty($validated['document_id'])) {
            $docKey = (string) $validated['document_id'];
            $doc = CandidateDocument::where('application_id', $application->id)
                ->where(function ($q) use ($docKey) {
                    if (ctype_digit($docKey)) {
                        $q->where('uuid', $docKey)->orWhere('id', (int) $docKey);
                    } else {
                        $q->where('uuid', $docKey);
                    }
                })->firstOrFail();

            $doc->update([
                'status'           => 'approved',
                'rejection_reason' => null,
                'reviewed_by'      => $admin->id,
                'reviewed_at'      => $now,
            ]);
        } elseif ($validated['action'] === 'reject_doc' && !empty($validated['document_id'])) {
            $docKey = (string) $validated['document_id'];
            $doc = CandidateDocument::where('application_id', $application->id)
                ->where(function ($q) use ($docKey) {
                    if (ctype_digit($docKey)) {
                        $q->where('uuid', $docKey)->orWhere('id', (int) $docKey);
                    } else {
                        $q->where('uuid', $docKey);
                    }
                })->firstOrFail();

            $doc->update([
                'status'           => 'rejected',
                'rejection_reason' => $validated['reason'],
                'reviewed_by'      => $admin->id,
                'reviewed_at'      => $now,
            ]);
        }

        if (in_array($validated['action'], ['approve_doc', 'reject_doc'], true)) {
            $freshDocs = CandidateDocument::where('application_id', $application->id)->get();
            if ($freshDocs->contains(fn($d) => $d->status === 'rejected')) {
                $application->documents_status = 'rejected';
            } elseif ($freshDocs->every(fn($d) => $d->status === 'approved')) {
                $application->documents_status = 'approved';
            } else {
                $application->documents_status = 'submitted';
            }
        }

        $application->documents_reviewed_by = $admin->id;
        $application->documents_reviewed_at = $now;
        if ($request->filled('notes')) {
            $application->documents_review_notes = $validated['notes'];
        } elseif ($validated['action'] === 'reject_all' || $validated['action'] === 'reject_doc') {
            $application->documents_review_notes = $validated['reason'];
        }
        $application->save();

        // Real-time Candidate Notification on document review
        try {
            $candidate = $application->candidate
                ?? ($application->candidate_uuid ? \App\Models\User::where('uuid', $application->candidate_uuid)->first() : \App\Models\User::find($application->candidate_id));
            $jobTitle = $application->jobPost?->title ?: 'your applied job';
            if ($candidate) {
                if ($application->documents_status === 'approved') {
                    \App\Services\PushNotificationService::sendToUser(
                        $candidate,
                        "Documents Approved! 🎉",
                        "Your verification documents for {$jobTitle} have been approved by {$admin->name}. Your Offer Letter will be issued shortly.",
                        [
                            'application_id'   => $application->id,
                            'application_uuid' => $application->uuid,
                            'documents_status' => 'approved',
                        ],
                        'shortlisted',
                        url('/my-applications?application=' . urlencode($application->uuid))
                    );
                } elseif ($application->documents_status === 'rejected') {
                    $uploadUrl = !empty($application->document_upload_token)
                        ? url('/documents/upload/' . $application->document_upload_token)
                        : url('/my-applications?application=' . urlencode($application->uuid));
                    \App\Services\PushNotificationService::sendToUser(
                        $candidate,
                        "Document Re-upload Required ⚠️",
                        "One or more verification documents for {$jobTitle} need changes: " . ($application->documents_review_notes ?: 'Please check upload portal.'),
                        [
                            'application_id'   => $application->id,
                            'application_uuid' => $application->uuid,
                            'documents_status' => 'rejected',
                        ],
                        'application',
                        $uploadUrl
                    );
                }
            }
        } catch (\Throwable $e) {}

        // Real-time Admin / Super Admin Notification if reviewed by Team Member
        try {
            $offerUrl = url('/admin/offer-letters?application=' . urlencode($application->uuid));
            $otherAdmins = \App\Models\Admin::where('role', 'super_admin')
                ->where('id', '!=', $admin->id)
                ->pluck('id')
                ->toArray();
            if ($application->jobPost?->created_by && (int) $application->jobPost->created_by !== (int) $admin->id) {
                $otherAdmins[] = (int) $application->jobPost->created_by;
            }
            foreach (array_unique($otherAdmins) as $targetId) {
                \App\Models\AdminNotification::create([
                    'admin_id' => $targetId,
                    'type'     => 'documents_' . $application->documents_status,
                    'title'    => "Documents " . ucfirst($application->documents_status) . ": {$application->candidate_name}",
                    'body'     => "{$admin->name} marked documents as '{$application->documents_status}' for {$application->candidate_name}.",
                    'data'     => [
                        'application_id'   => $application->id,
                        'application_uuid' => $application->uuid,
                        'action_url'       => $offerUrl,
                    ],
                ]);
            }
        } catch (\Throwable $e) {}

        AuditLogService::log(
            action: 'candidate_documents_' . $application->documents_status,
            description: "{$admin->name} reviewed verification documents for {$application->candidate_name} (status: {$application->documents_status}).",
            details: [
                'application_id'   => $application->id,
                'action'           => $validated['action'],
                'documents_status' => $application->documents_status,
                'reason'           => $validated['reason'] ?? null,
            ],
            module: 'offers',
            entity: $application,
            status: 'success',
            actor: $admin
        );

        $msg = $application->documents_status === 'approved'
            ? 'All documents approved! You can now generate the Offer Letter.'
            : 'Document review saved.';

        return redirect()->back()->with('success', $msg);
    }

    /**
     * Generate Job-Dependent Offer Letter PDF (ONLY after Interview Passed + Docs Approved).
     */
    public function generateOffer(Request $request, JobApplication $application)
    {
        $admin = $this->authorizeApplication($application);

        if (!$application->hasPassedInterview()) {
            return redirect()->back()->with('error', 'Offer Letter blocked: Candidate must pass the interview first.');
        }

        if (!$application->areDocumentsApproved()) {
            return redirect()->back()->with('error', 'Offer Letter blocked: Candidate documents must be uploaded and approved by Admin or Team Member first.');
        }

        $validated = $request->validate([
            'designation'   => ['required', 'string', 'max:255'],
            'salary'        => ['required', 'string', 'max:255'],
            'joining_date'  => ['required', 'date'],
            'work_location' => ['required', 'string', 'max:255'],
            'working_days'  => ['nullable', 'string', 'max:120'],
            'shift_timing'  => ['nullable', 'string', 'max:120'],
            'facilities'    => ['nullable', 'array'],
            'facilities.*'  => ['nullable', 'string', 'max:255'],
            'terms'         => ['nullable', 'string'],
            'send_email'    => ['nullable', 'boolean'],
        ]);

        $pdfPath = OfferLetterService::generateOfferPdf($application, $validated);

        $application->offer_designation = $validated['designation'];
        $application->offer_salary_package = $validated['salary'];
        $application->offer_joining_date = $validated['joining_date'];
        $application->offer_work_location = $validated['work_location'];
        $application->offer_facilities = $validated['facilities'] ?? [];
        $application->offer_terms = $validated['terms'] ?? null;
        $application->offer_letter_path = $pdfPath;
        $application->offer_letter_triggered_at = now();
        $application->status = 'offer_letter_generated';

        $sendEmail = $request->boolean('send_email', true);
        $application->save();

        $emailSent = false;
        if ($sendEmail) {
            try {
                $emailSent = MailService::sendOfferLetter($application, [
                    'designation'   => $validated['designation'],
                    'salary'        => $validated['salary'],
                    'joining_date'  => $validated['joining_date'],
                    'work_location' => $validated['work_location'],
                    'facilities'    => $validated['facilities'] ?? [],
                    'terms'         => $validated['terms'] ?? null,
                    'pdf_path'      => $pdfPath,
                ]);
                if ($emailSent) {
                    $application->offer_letter_sent_at = now();
                    $application->save();
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Offer letter email dispatch failed: ' . $e->getMessage());
            }
        } else {
            try {
                \App\Services\PushNotificationService::notifyApplicationStatusChange($application, 'offer_letter_generated');
            } catch (\Throwable $e) {}
        }

        AuditLogService::log(
            action: 'offer_letter_generated',
            description: "{$admin->name} generated offer letter for {$application->candidate_name} ({$application->offer_designation})" . ($emailSent ? ' and sent via email.' : '.'),
            details: [
                'designation'  => $application->offer_designation,
                'salary'       => $application->offer_salary_package,
                'joining_date' => $application->offer_joining_date,
                'pdf_path'     => $pdfPath,
                'sent_email'   => $emailSent,
            ],
            module: 'offers',
            entity: $application,
            status: 'success',
            actor: $admin
        );

        if ($sendEmail && !$emailSent) {
            return redirect()->back()->with('warning', 'Offer Letter PDF generated, lekin email send fail ho gayi (SMTP login/password verify karein).');
        }

        return redirect()->back()->with('success', $emailSent
            ? 'Offer Letter PDF generated and sent via email!'
            : 'Offer Letter PDF generated successfully! You can preview/download or send it via email anytime.');
    }

    /**
     * Send (or Re-send) the generated Offer Letter PDF via Email.
     */
    public function sendOfferEmail(Request $request, JobApplication $application)
    {
        $admin = $this->authorizeApplication($application);

        if (!$application->canGenerateOfferLetter()) {
            return redirect()->back()->with('error', 'Interview must be passed and documents approved before sending Offer Letter.');
        }

        if (empty($application->candidate_email)) {
            return redirect()->back()->with('error', 'Candidate email address is missing.');
        }

        if (empty($application->offer_letter_path) || !Storage::disk('public')->exists($application->offer_letter_path)) {
            $application->offer_letter_path = OfferLetterService::generateOfferPdf($application);
            $application->save();
        }

        try {
            $emailSent = MailService::sendOfferLetter($application, [
                'designation'   => $application->offer_designation,
                'salary'        => $application->offer_salary_package,
                'joining_date'  => $application->offer_joining_date?->format('Y-m-d'),
                'work_location' => $application->offer_work_location,
                'facilities'    => $application->offer_facilities ?: [],
                'terms'         => $application->offer_terms,
                'pdf_path'      => $application->offer_letter_path,
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Offer letter email send failed: ' . $e->getMessage());
            return redirect()->back()->with('error', 'Unable to dispatch email right now. Check SMTP configuration.');
        }

        if (!$emailSent) {
            return redirect()->back()->with('error', 'Email send nahi hui — SMTP authentication fail ho rahi hai (.env me MAIL_PASSWORD verify karein).');
        }

        $application->offer_letter_sent_at = now();
        $application->save();

        AuditLogService::log(
            action: 'offer_letter_emailed',
            description: "{$admin->name} sent offer letter email to {$application->candidate_name} ({$application->candidate_email}).",
            details: ['application_id' => $application->id],
            module: 'offers',
            entity: $application,
            status: 'success',
            actor: $admin
        );

        return redirect()->back()->with('success', 'Offer Letter sent via email to ' . $application->candidate_email . '!');
    }

    /**
     * Preview / Download generated Offer Letter PDF.
     */
    public function downloadPdf(JobApplication $application)
    {
        $this->authorizeApplication($application);

        if (empty($application->offer_letter_path) || !Storage::disk('public')->exists($application->offer_letter_path)) {
            if (!$application->canGenerateOfferLetter()) {
                abort(404, 'Offer letter not generated yet.');
            }
            $application->offer_letter_path = OfferLetterService::generateOfferPdf($application);
            $application->save();
        }

        $fullPath = storage_path('app/public/' . $application->offer_letter_path);
        return response()->file($fullPath, [
            'Content-Type' => 'application/pdf',
        ]);
    }
}
