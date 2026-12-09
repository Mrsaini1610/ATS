<?php

namespace App\Http\Controllers\Candidate;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\CandidateDocument;
use App\Models\JobApplication;
use App\Services\AuditLogService;
use App\Services\MailService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class DocumentUploadController extends Controller
{
    public function show(string $token)
    {
        $application = JobApplication::where('document_upload_token', $token)
            ->with(['jobPost.companyRelation', 'documents'])
            ->firstOrFail();

        $isExpired = $application->document_link_expires_at && $application->document_link_expires_at->isPast();
        $job = $application->jobPost ?: $application->job;

        return Inertia::render('Candidate/DocumentUpload', [
            'token'             => $token,
            'isExpired'         => $isExpired,
            'application'       => [
                'uuid'                 => $application->uuid,
                'candidateName'        => $application->candidate_name,
                'candidateEmail'       => $application->candidate_email,
                'candidatePhone'       => $application->candidate_phone,
                'status'               => $application->status,
                'documentsStatus'      => $application->documents_status,
                'documentsReviewNotes' => $application->documents_review_notes,
                'offerLetterReady'     => !empty($application->offer_letter_path) && $application->status === 'offer_letter_generated',
                'offerLetterUrl'       => $application->offer_letter_path
                    ? Storage::disk('public')->url($application->offer_letter_path)
                    : null,
                'expiresAt'            => $application->document_link_expires_at
                    ? $application->document_link_expires_at->format('d M Y, h:i A')
                    : null,
            ],
            'job'               => [
                'title'      => $job?->title ?: 'Applied Position',
                'company'    => $job?->company ?: ($job?->companyRelation?->name ?: 'ATS Partner'),
                'location'   => $job?->location ?: 'India',
                'jobType'    => $job?->job_type ?: 'Full Time',
            ],
            'requiredDocuments' => $application->getRequiredDocumentsList(),
            'uploadedDocuments' => $application->documents->map(function ($doc) {
                return [
                    'uuid'            => $doc->uuid,
                    'documentType'    => $doc->document_type,
                    'fileName'        => $doc->file_name,
                    'fileUrl'         => $doc->file_url,
                    'mimeType'        => $doc->mime_type,
                    'fileSize'        => $doc->file_size,
                    'status'          => $doc->status,
                    'rejectionReason' => $doc->rejection_reason,
                    'uploadedAt'      => $doc->created_at ? $doc->created_at->format('d M Y, h:i A') : null,
                ];
            })->values(),
        ]);
    }

    public function upload(Request $request, string $token)
    {
        $application = JobApplication::where('document_upload_token', $token)
            ->with(['jobPost', 'documents'])
            ->firstOrFail();

        if ($application->document_link_expires_at && $application->document_link_expires_at->isPast()) {
            return redirect()->back()->with('error', 'This document upload link has expired. Please contact HR/Admin for a new link.');
        }

        if ($application->documents_status === 'approved') {
            return redirect()->back()->with('error', 'Your documents are already approved. No further changes are needed.');
        }

        $validated = $request->validate([
            'document_type' => ['required', 'string', 'max:120'],
            'file'          => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
        ], [
            'document_type.required' => 'Please select or enter the document type.',
            'file.required'          => 'Please choose a file to upload.',
            'file.mimes'             => 'Only PDF, JPG, JPEG, or PNG files are allowed.',
            'file.max'               => 'Maximum file size allowed is 5 MB.',
        ]);

        $file = $request->file('file');
        $docType = trim($validated['document_type']);

        $existing = CandidateDocument::where('application_id', $application->id)
            ->where('document_type', $docType)
            ->first();

        if ($existing && $existing->status === 'approved') {
            return redirect()->back()->with('error', "{$docType} is already approved.");
        }

        $folder = 'candidate-documents/' . $application->uuid;
        Storage::disk('public')->makeDirectory($folder);
        $storedPath = $file->store($folder, 'public');

        if ($existing) {
            if (!empty($existing->file_path) && Storage::disk('public')->exists($existing->file_path)) {
                Storage::disk('public')->delete($existing->file_path);
            }
            $existing->update([
                'file_name'        => $file->getClientOriginalName(),
                'file_path'        => $storedPath,
                'mime_type'        => $file->getClientMimeType(),
                'file_size'        => $file->getSize(),
                'status'           => 'pending',
                'rejection_reason' => null,
                'reviewed_by'      => null,
                'reviewed_at'      => null,
            ]);
            $doc = $existing;
        } else {
            $doc = CandidateDocument::create([
                'application_id'   => $application->id,
                'application_uuid' => $application->uuid,
                'candidate_id'     => $application->candidate_id,
                'document_type'    => $docType,
                'file_name'        => $file->getClientOriginalName(),
                'file_path'        => $storedPath,
                'mime_type'        => $file->getClientMimeType(),
                'file_size'        => $file->getSize(),
                'status'           => 'pending',
            ]);
        }

        $application->documents_status = 'submitted';
        $application->save();

        // Notify Admin / Assigned Team Member + Super Admin immediately (in-app) and send emails via defer()
        $job = $application->jobPost ?: $application->job;
        $jobTitle = $job?->title ?: 'Applied Position';
        $candName = $application->candidate_name ?: 'Candidate';
        $offerActionUrl = url('/admin/offer-letters?application=' . urlencode($application->uuid));

        $targetAdminIds = collect([
            $application->assigned_calling_team_member_id,
            $job?->assigned_to,
            $job?->created_by,
        ])->merge(Admin::where('role', 'super_admin')->pluck('id'))->filter()->unique()->values();

        foreach ($targetAdminIds as $targetAdminId) {
            try {
                \App\Models\AdminNotification::create([
                    'admin_id' => $targetAdminId,
                    'type'     => 'candidate_document_uploaded',
                    'title'    => "Document Uploaded: {$candName} ({$docType})",
                    'body'     => "{$candName} uploaded '{$docType}' for '{$jobTitle}'. Click to review & approve.",
                    'data'     => [
                        'type'             => 'candidate_document_uploaded',
                        'application_id'   => $application->id,
                        'application_uuid' => $application->uuid,
                        'action_url'       => $offerActionUrl,
                    ],
                ]);
            } catch (\Throwable $e) {}
        }

        defer(function () use ($application, $job, $jobTitle, $candName, $docType, $offerActionUrl) {
            try {
                $superAdmins = MailService::getSuperAdmins();
                foreach ($superAdmins as $superAdmin) {
                    if (!empty($superAdmin->email)) {
                        MailService::sendViewEmail(
                            $superAdmin->email,
                            "[Super Admin Alert] Documents Uploaded: {$candName} ({$docType})",
                            'emails.super_admin_alert',
                            [
                                'subject'      => "Documents Uploaded: {$candName} ({$docType})",
                                'alertTitle'   => "Documents Uploaded: {$candName} ({$docType})",
                                'alertMessage' => "{$candName} uploaded verification document '{$docType}' for '{$jobTitle}'. Ready for Admin/Team Member approval.",
                                'details'      => ['application_id' => $application->id, 'document_type' => $docType],
                                'actionUrl'    => $offerActionUrl,
                            ],
                            $superAdmin->name,
                            MailService::getFromNotification(),
                            'ATS Notifications'
                        );
                    }
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Document upload notification error: ' . $e->getMessage());
            }
        });

        AuditLogService::log(
            action: 'candidate_document_uploaded',
            description: "Candidate {$candName} uploaded document '{$docType}' for {$jobTitle}.",
            details: [
                'application_id' => $application->id,
                'document_type'  => $docType,
                'file_name'      => $doc->file_name,
            ],
            module: 'offers',
            entity: $application,
            status: 'success'
        );

        return redirect()->back()->with('success', "{$docType} uploaded successfully! Our HR team will verify it shortly.");
    }

    public function destroy(string $token, CandidateDocument $document)
    {
        $application = JobApplication::where('document_upload_token', $token)->firstOrFail();

        if ((int) $document->application_id !== (int) $application->id) {
            abort(403, 'Unauthorized document access.');
        }

        if ($document->status === 'approved') {
            return redirect()->back()->with('error', 'Approved documents cannot be removed.');
        }

        if (!empty($document->file_path) && Storage::disk('public')->exists($document->file_path)) {
            Storage::disk('public')->delete($document->file_path);
        }

        $docType = $document->document_type;
        $document->delete();

        $remaining = CandidateDocument::where('application_id', $application->id)->count();
        if ($remaining === 0) {
            $application->documents_status = 'pending_upload';
            $application->save();
        }

        return redirect()->back()->with('success', "{$docType} removed.");
    }
}
