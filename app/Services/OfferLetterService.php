<?php

namespace App\Services;

use App\Models\JobApplication;
use App\Models\SiteSetting;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Mccarlosen\LaravelMpdf\Facades\LaravelMpdf as PDF;

class OfferLetterService
{
    /**
     * Build job-dependent offer letter defaults from the linked JobPost.
     */
    public static function buildJobOfferDefaults(JobApplication $application): array
    {
        $application->loadMissing(['jobPost.companyRelation', 'candidate']);
        $job = $application->jobPost ?: $application->job;

        $salaryText = $application->offer_salary_package;
        if (empty($salaryText) && $job) {
            $unit = strtolower((string) ($job->salary_type ?? 'monthly'));
            $unitLabel = match ($unit) {
                'yearly', 'annual', 'lpa' => 'per annum',
                'hourly' => 'per hour',
                default => 'per month',
            };

            if ($job->min_salary && $job->max_salary) {
                $salaryText = '₹' . number_format((float) $job->min_salary) . ' - ₹' . number_format((float) $job->max_salary) . " {$unitLabel}";
            } elseif ($job->min_salary) {
                $salaryText = '₹' . number_format((float) $job->min_salary) . " {$unitLabel}";
            } elseif ($job->max_salary) {
                $salaryText = 'Up to ₹' . number_format((float) $job->max_salary) . " {$unitLabel}";
            } elseif ($job->min_lpa && $job->max_lpa) {
                $salaryText = "₹{$job->min_lpa} - ₹{$job->max_lpa} LPA";
            } elseif ($job->min_lpa) {
                $salaryText = "₹{$job->min_lpa} LPA";
            }
        }

        $jobPerks = [];
        if ($job && !empty($job->perks)) {
            $jobPerks = is_array($job->perks) ? $job->perks : (json_decode($job->perks, true) ?: []);
        }

        $defaultPerks = count($jobPerks) > 0
            ? array_values(array_filter(array_map('trim', $jobPerks)))
            : [
                'Provident Fund (PF) & ESI (as applicable)',
                'Paid Leaves (CL/SL/PL)',
            ];

        $jobTerms = $application->offer_terms;
        if (empty($jobTerms)) {
            if ($job && !empty($job->offer_letter_terms)) {
                $jobTerms = $job->offer_letter_terms;
            } else {
                $parts = [
                    "Employment Type: " . ($job?->job_type ?: 'Full Time') . ".",
                ];
                if (!empty($job?->working_days)) {
                    $parts[] = "Working Days: {$job->working_days}.";
                }
                if (!empty($job?->shift_timing)) {
                    $parts[] = "Shift Timing: {$job->shift_timing}.";
                }
                if (!empty($job?->bonus_offered) && strtolower($job->bonus_offered) === 'yes') {
                    $parts[] = "Performance-based bonus applies as per company policy.";
                }
                $parts[] = "Subject to verified onboarding documents and standard 3-month probation period.";
                $jobTerms = implode("\n", $parts);
            }
        }

        $companyName = $job?->company ?: ($job?->companyRelation?->name ?: 'ATS Client');
        $companyAddress = $job?->company_address ?: ($job?->companyRelation?->address ?: ($job?->location ?: ''));

        return [
            'designation'    => $application->offer_designation ?: ($job?->title ?: 'Position'),
            'company'        => $companyName,
            'companyAddress' => $companyAddress,
            'salary'         => $salaryText ?: '',
            'salaryType'     => $job?->salary_type ?: 'monthly',
            'bonusOffered'   => $job?->bonus_offered ?: 'no',
            'jobType'        => $job?->job_type ?: 'Full Time',
            'workingDays'    => $job?->working_days ?: 'Mon - Sat',
            'shiftTiming'    => $job?->shift_timing ?: '9:30 AM - 6:30 PM',
            'workLocation'   => $application->offer_work_location ?: ($job?->location ?: ($application->city ?: 'On-site')),
            'facilities'     => !empty($application->offer_facilities) ? $application->offer_facilities : $defaultPerks,
            'terms'          => $jobTerms,
            'joiningDate'    => $application->offer_joining_date ? $application->offer_joining_date->format('Y-m-d') : '',
        ];
    }

    /**
     * Ensure an active document upload token exists for an application and return the full URL.
     */
    public static function ensureDocumentUploadLink(JobApplication $application, bool $refresh = false): string
    {
        if ($refresh || empty($application->document_upload_token)) {
            $application->document_upload_token = Str::random(48);
            $application->document_link_generated_at = now();
        }

        if ($refresh || empty($application->document_link_expires_at) || $application->document_link_expires_at->isPast()) {
            $application->document_link_expires_at = now()->addDays(14);
        }

        if (empty($application->documents_status) || $application->documents_status === 'not_requested') {
            $application->documents_status = 'pending_upload';
        }

        $application->save();

        return url('/documents/upload/' . $application->document_upload_token);
    }

    /**
     * Generate a job-dependent PDF offer letter and return its relative path on the public disk.
     */
    public static function generateOfferPdf(JobApplication $application, array $offerDetails = []): string
    {
        $application->loadMissing(['jobPost.companyRelation', 'candidate', 'documents']);
        $job = $application->jobPost ?: $application->job;
        $defaults = self::buildJobOfferDefaults($application);
        $setting = SiteSetting::first();

        $logoPath = null;
        if ($setting?->light_logo_path && Storage::disk('public')->exists($setting->light_logo_path)) {
            $logoPath = Storage::disk('public')->path($setting->light_logo_path);
        } elseif ($setting?->dark_logo_path && Storage::disk('public')->exists($setting->dark_logo_path)) {
            $logoPath = Storage::disk('public')->path($setting->dark_logo_path);
        } elseif (file_exists(public_path('images/logo.png'))) {
            $logoPath = public_path('images/logo.png');
        }

        $candidateName = $application->candidate_name ?: ($application->candidate?->full_name ?: 'Candidate');
        $designation = $offerDetails['designation'] ?? $defaults['designation'];
        $salaryPackage = $offerDetails['salary'] ?? $defaults['salary'];
        $joiningDate = $offerDetails['joining_date'] ?? ($defaults['joiningDate'] ?: now()->addDays(7)->format('Y-m-d'));
        $workLocation = $offerDetails['work_location'] ?? $defaults['workLocation'];
        $facilities = $offerDetails['facilities'] ?? $defaults['facilities'];
        $terms = $offerDetails['terms'] ?? $defaults['terms'];
        $workingDays = $offerDetails['working_days'] ?? $defaults['workingDays'];
        $shiftTiming = $offerDetails['shift_timing'] ?? $defaults['shiftTiming'];

        $approvedDocNames = $application->documents
            ->where('status', 'approved')
            ->pluck('document_type')
            ->unique()
            ->values()
            ->toArray();

        $relativePath = 'offer_letters/offer-letter-' . $application->uuid . '.pdf';
        Storage::disk('public')->makeDirectory('offer_letters');

        $pdf = PDF::loadView('pdf.offer_letter', [
            'application'           => $application,
            'setting'               => $setting,
            'logoPath'              => $logoPath,
            'candidateName'         => $candidateName,
            'designation'           => $designation,
            'companyName'           => $defaults['company'],
            'companyAddress'        => $defaults['companyAddress'],
            'jobType'               => $defaults['jobType'],
            'workingDays'           => $workingDays,
            'shiftTiming'           => $shiftTiming,
            'workLocation'          => $workLocation,
            'salaryPackage'         => $salaryPackage,
            'bonusOffered'          => $defaults['bonusOffered'],
            'joiningDate'           => $joiningDate,
            'facilities'            => is_array($facilities) ? $facilities : [],
            'terms'                 => $terms,
            'approvedDocumentNames' => $approvedDocNames,
            'generatedDate'         => now(),
        ]);

        $pdf->save(storage_path('app/public/' . $relativePath));

        return $relativePath;
    }
}
