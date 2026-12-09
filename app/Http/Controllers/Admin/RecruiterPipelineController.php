<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\CandidateJoining;
use App\Models\Company;
use App\Models\Interview;
use App\Models\JobApplication;
use App\Models\JobPost;
use App\Models\User;
use App\Services\AuditLogService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Csv;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use App\Services\HrDocumentService;
use Mccarlosen\LaravelMpdf\Facades\LaravelMpdf as PDF;
use Illuminate\Support\Str;

class RecruiterPipelineController extends Controller
{
    /**
     * Check whether a Joining Form / Joining Letter can be created (ONLY when Interview is Passed).
     */
    protected function resolveJoiningEligibility(?Interview $interview, ?JobApplication $application = null, ?string $phone = null, ?string $email = null): array
    {
        if ($interview) {
            if ($interview->result !== 'passed') {
                return [false, $interview, $interview->application ?: $application];
            }
            return [true, $interview, $interview->application ?: $application];
        }

        if ($application && $application->hasPassedInterview()) {
            $passedIv = Interview::where(function ($q) use ($application) {
                $q->where('application_id', $application->id)
                  ->orWhere('application_uuid', $application->uuid);
            })->where('result', 'passed')->latest('id')->first();
            return [true, $passedIv, $application];
        }

        $cleanPhone = trim((string) $phone);
        $cleanEmail = trim((string) $email);
        $phoneDigits = $cleanPhone ? substr(preg_replace('/\D/', '', $cleanPhone), -10) : '';

        if ($phoneDigits !== '' || $cleanEmail !== '') {
            $passedIv = Interview::query()
                ->where('result', 'passed')
                ->where(function ($q) use ($cleanPhone, $phoneDigits, $cleanEmail) {
                    if ($phoneDigits !== '') {
                        $q->where('candidate_phone', $cleanPhone)
                          ->orWhere('candidate_phone', 'like', "%{$phoneDigits}");
                    }
                    if ($cleanEmail !== '') {
                        $q->orWhereHas('candidate', fn($cq) => $cq->where('email', $cleanEmail))
                          ->orWhereHas('application', fn($aq) => $aq->where('candidate_email', $cleanEmail));
                    }
                })
                ->latest('id')
                ->first();

            if ($passedIv) {
                return [true, $passedIv, $passedIv->application];
            }
        }

        return [false, null, null];
    }
    protected function resolveDateWindow(Request $request): array
    {
        $period = $request->input('period', 'month'); // all | day | week | month | range
        $date = $request->input('date', now()->toDateString());
        $month = $request->input('month', now()->format('Y-m'));
        $fromDate = $request->input('from_date');
        $toDate = $request->input('to_date');

        $start = null;
        $end = null;

        if ($period === 'day' && $date) {
            $start = Carbon::parse($date)->startOfDay();
            $end = Carbon::parse($date)->endOfDay();
        } elseif ($period === 'week') {
            $ref = $date ? Carbon::parse($date) : now();
            $start = $ref->copy()->startOfWeek();
            $end = $ref->copy()->endOfWeek();
        } elseif ($period === 'month' && $month) {
            $start = Carbon::parse($month . '-01')->startOfMonth();
            $end = Carbon::parse($month . '-01')->endOfMonth();
        } elseif ($period === 'range' && $fromDate && $toDate) {
            $start = Carbon::parse($fromDate)->startOfDay();
            $end = Carbon::parse($toDate)->endOfDay();
        }

        return [
            'period'    => $period,
            'date'      => $date,
            'month'     => $month,
            'from_date' => $fromDate,
            'to_date'   => $toDate,
            'start'     => $start,
            'end'       => $end,
        ];
    }

    protected function buildPipelineDataset(Request $request): array
    {
        $admin = auth('admin')->user();
        $perms = $admin ? $admin->permissionList() : [];
        $canViewAll = $admin && (
            $admin->isSuperAdmin() ||
            in_array('view_all_recruiter_pipeline', $perms, true) ||
            in_array('view_all_interviews', $perms, true)
        );
        $window = $this->resolveDateWindow($request);
        $recruiterFilter = trim((string) $request->input('recruiter', 'all'));
        $companyFilter = trim((string) $request->input('company', 'all'));
        $stageFilter = trim((string) $request->input('stage', 'all'));

        $adminsById = Admin::all()->keyBy('id');
        $adminsByName = Admin::all()->keyBy(fn($a) => strtolower(trim($a->name)));

        $query = Interview::query()->with(['application', 'candidate', 'jobPost'])->latest('interview_date')->latest('id');

        if ($window['start'] && $window['end']) {
            $query->whereBetween('interview_date', [$window['start']->toDateString(), $window['end']->toDateString()]);
        }

        if (!$canViewAll) {
            if ($admin->isAdmin()) {
                $teamIds = Admin::where('created_by', $admin->id)->pluck('id')->toArray();
                $clusterIds = array_merge([$admin->id], $teamIds);
                $clusterNames = Admin::whereIn('id', $clusterIds)->pluck('name')->filter()->toArray();
                $query->where(function ($q) use ($clusterIds, $clusterNames) {
                    $q->whereIn('recruiter_id', $clusterIds)
                      ->orWhereIn('scheduled_by', $clusterNames)
                      ->orWhereIn('interviewer', $clusterNames);
                });
            } else {
                $query->where(function ($q) use ($admin) {
                    $q->where('recruiter_id', $admin->id)
                      ->orWhere('scheduled_by', $admin->name)
                      ->orWhere('interviewer', 'like', "%{$admin->name}%");
                });
            }
        }

        $rawInterviews = $query->get();
        $joiningsByInterviewUuid = CandidateJoining::all()->keyBy('interview_uuid');

        $lineups = $rawInterviews->map(function ($iv) use ($adminsById, $adminsByName, $joiningsByInterviewUuid) {
            $recruiter = $iv->recruiter_id ? ($adminsById[$iv->recruiter_id] ?? null) : null;
            if (!$recruiter && !empty($iv->recruiter_name)) {
                $recruiter = $adminsByName[strtolower(trim($iv->recruiter_name))] ?? null;
            }
            if (!$recruiter && !empty($iv->scheduled_by)) {
                $recruiter = $adminsByName[strtolower(trim($iv->scheduled_by))] ?? null;
            }
            if (!$recruiter && !empty($iv->interviewer)) {
                $recruiter = $adminsByName[strtolower(trim($iv->interviewer))] ?? null;
            }

            $joining = $joiningsByInterviewUuid[$iv->uuid] ?? null;

            return [
                'uuid'             => $iv->uuid,
                'interview_date'   => $iv->interview_date?->format('Y-m-d'),
                'interview_date_label' => $iv->interview_date?->format('d M Y'),
                'interview_time'   => $iv->interview_time,
                'lineup_date'      => ($iv->lineup_date ?: $iv->scheduled_at ?: $iv->created_at)?->format('Y-m-d'),
                'candidate_uuid'   => $iv->candidate_uuid,
                'candidate_name'   => $iv->candidate_name,
                'candidate_phone'  => $iv->candidate_phone,
                'candidate_email'  => $iv->candidate?->email ?? $iv->application?->candidate_email,
                'application_uuid' => $iv->application_uuid,
                'job_uuid'         => $iv->job_uuid,
                'job_title'        => $iv->job_title ?: ($iv->jobPost?->title ?: 'Role'),
                'company_uuid'     => $iv->company_uuid ?: $iv->jobPost?->company_uuid,
                'company_name'     => $iv->company ?: ($iv->jobPost?->company ?: 'ATS Client'),
                'recruiter_uuid'   => $recruiter?->uuid,
                'recruiter_name'   => $recruiter?->name ?: ($iv->recruiter_name ?: ($iv->scheduled_by ?: 'Admin')),
                'scheduled_by'     => $iv->scheduled_by ?: ($recruiter?->name ?: ($iv->recruiter_name ?: 'Admin')),
                'interviewer'      => $iv->interviewer,
                'mode'             => $iv->mode,
                'round'            => $iv->round ?: 'HR Screening',
                'status'           => $iv->status ?: 'scheduled',
                'result'           => $iv->result ?: 'pending',
                'remark'           => $iv->remark,
                'joining'          => $joining ? [
                    'uuid'           => $joining->uuid,
                    'joining_status' => $joining->joining_status,
                    'joining_date'   => $joining->joining_date?->format('Y-m-d'),
                    'joining_date_label' => $joining->joining_date?->format('d M Y'),
                    'salary_package' => $joining->salary_package,
                    'employee_code'  => $joining->employee_code,
                    'designation'    => $joining->designation,
                    'work_location'  => $joining->work_location,
                    'remarks'        => $joining->remarks,
                ] : null,
            ];
        })->filter(function ($item) use ($recruiterFilter, $companyFilter, $stageFilter) {
            if ($recruiterFilter !== 'all') {
                $matchesRec = ($item['recruiter_uuid'] && $item['recruiter_uuid'] === $recruiterFilter)
                    || strtolower((string) $item['recruiter_name']) === strtolower($recruiterFilter);
                if (!$matchesRec) return false;
            }
            if ($companyFilter !== 'all') {
                $matchesComp = ($item['company_uuid'] && $item['company_uuid'] === $companyFilter)
                    || strtolower((string) $item['company_name']) === strtolower($companyFilter);
                if (!$matchesComp) return false;
            }
            if ($stageFilter !== 'all') {
                if ($stageFilter === 'joined') {
                    if (($item['joining']['joining_status'] ?? null) !== 'joined') return false;
                } elseif ($stageFilter === 'passed') {
                    if ($item['result'] !== 'passed') return false;
                } elseif ($stageFilter === 'failed') {
                    if ($item['result'] !== 'failed') return false;
                } else {
                    if ($item['status'] !== $stageFilter) return false;
                }
            }
            return true;
        })->values();

        // Recruiter Summary Breakdown (Scheduled, Conducted, Passed, Company-wise Sent)
        $recruiterStats = $lineups->groupBy('recruiter_name')->map(function ($rows, $recName) {
            $companiesSent = $rows->groupBy('company_name')->map(function ($cRows, $compName) {
                return [
                    'company_name'   => $compName,
                    'sent_count'     => $cRows->count(),
                    'conducted'      => $cRows->whereIn('status', ['done'])->count() + $cRows->whereIn('result', ['passed', 'failed'])->count(),
                    'passed'         => $cRows->where('result', 'passed')->count(),
                    'joined'         => $cRows->filter(fn($r) => ($r['joining']['joining_status'] ?? null) === 'joined')->count(),
                    'last_sent_date' => $cRows->max('interview_date_label'),
                ];
            })->values();

            $passedCount = $rows->where('result', 'passed')->count();
            $totalCount = $rows->count();

            return [
                'recruiter_name' => $recName,
                'recruiter_uuid' => $rows->first()['recruiter_uuid'] ?? null,
                'total_lineups'  => $totalCount,
                'scheduled'      => $rows->where('status', 'scheduled')->count(),
                'conducted'      => $rows->filter(fn($r) => $r['status'] === 'done' || in_array($r['result'], ['passed', 'failed'], true))->count(),
                'passed'         => $passedCount,
                'failed'         => $rows->where('result', 'failed')->count(),
                'no_show'        => $rows->where('status', 'no_show')->count(),
                'joined'         => $rows->filter(fn($r) => ($r['joining']['joining_status'] ?? null) === 'joined')->count(),
                'pass_rate'      => $totalCount > 0 ? round(($passedCount / $totalCount) * 100) : 0,
                'companies_sent' => $companiesSent,
            ];
        })->sortByDesc('total_lineups')->values();

        // Company-wise Breakdown
        $companyStats = $lineups->groupBy('company_name')->map(function ($rows, $compName) {
            return [
                'company_name' => $compName,
                'sent_count'   => $rows->count(),
                'conducted'    => $rows->filter(fn($r) => $r['status'] === 'done' || in_array($r['result'], ['passed', 'failed'], true))->count(),
                'passed'       => $rows->where('result', 'passed')->count(),
                'joined'       => $rows->filter(fn($r) => ($r['joining']['joining_status'] ?? null) === 'joined')->count(),
                'recruiters'   => $rows->pluck('recruiter_name')->unique()->values()->toArray(),
                'latest_date'  => $rows->max('interview_date_label'),
            ];
        })->sortByDesc('sent_count')->values();

        // Standalone + Linked Joining Records
        $joiningsQuery = CandidateJoining::latest('joining_date')->latest('id');
        if ($window['start'] && $window['end']) {
            $joiningsQuery->whereBetween('joining_date', [$window['start']->toDateString(), $window['end']->toDateString()]);
        }
        if (!$canViewAll) {
            if ($admin->isAdmin()) {
                $teamIds = Admin::where('created_by', $admin->id)->pluck('id')->toArray();
                $joiningsQuery->whereIn('recruiter_id', array_merge([$admin->id], $teamIds));
            } else {
                $joiningsQuery->where('recruiter_id', $admin->id);
            }
        }
        if ($recruiterFilter !== 'all') {
            $recAdmin = Admin::where('uuid', $recruiterFilter)->orWhere('name', $recruiterFilter)->first();
            $recName = $recAdmin?->name ?? $recruiterFilter;
            $joiningsQuery->where(function ($q) use ($recAdmin, $recName) {
                if ($recAdmin) {
                    $q->where('recruiter_id', $recAdmin->id);
                }
                $q->orWhere('recruiter_name', $recName)
                  ->orWhereHas('interview', fn($iq) => $iq->where('scheduled_by', $recName)->orWhere('recruiter_name', $recName));
            });
        }
        if ($companyFilter !== 'all') {
            $resolvedCompanyName = Company::where('uuid', $companyFilter)->value('name');
            $joiningsQuery->where(function ($q) use ($companyFilter, $resolvedCompanyName) {
                $q->where('company_uuid', $companyFilter)->orWhere('company_name', $companyFilter);
                if ($resolvedCompanyName) {
                    $q->orWhere('company_name', $resolvedCompanyName);
                }
            });
        }

        $joinings = $joiningsQuery->with(['interview', 'application'])->get()->map(function ($j) {
            $eligible = ($j->interview && $j->interview->result === 'passed')
                || ($j->application && $j->application->hasPassedInterview());
            $scheduledBy = $j->interview?->scheduled_by ?: ($j->recruiter_name ?: 'Admin');
            return [
                'uuid'               => $j->uuid,
                'interview_uuid'     => $j->interview_uuid,
                'application_uuid'   => $j->application_uuid,
                'candidate_name'     => $j->candidate_name,
                'candidate_phone'    => $j->candidate_phone,
                'candidate_email'    => $j->candidate_email,
                'recruiter_name'     => $j->recruiter_name ?: $scheduledBy,
                'scheduled_by'       => $scheduledBy,
                'interview_date'     => $j->interview?->interview_date?->format('d M Y'),
                'company_name'       => $j->company_name,
                'job_title'          => $j->job_title,
                'designation'        => $j->designation,
                'employee_code'      => $j->employee_code,
                'salary_package'     => $j->salary_package,
                'joining_date'       => $j->joining_date?->format('Y-m-d'),
                'joining_date_label' => $j->joining_date?->format('d M Y'),
                'work_location'      => $j->work_location,
                'joining_status'     => $j->joining_status,
                'remarks'            => $j->remarks,
                'can_generate_letter' => $eligible,
                'joining_letter_url' => $eligible ? route('admin.recruiter-pipeline.joinings.letter', $j->uuid) : null,
            ];
        });

        $passedInterviews = Interview::where('result', 'passed')
            ->with(['candidate', 'application', 'jobPost'])
            ->latest('id')
            ->take(100)
            ->get()
            ->map(function ($iv) use ($adminsById, $adminsByName) {
                $recruiter = $iv->recruiter_id ? ($adminsById[$iv->recruiter_id] ?? null) : null;
                if (!$recruiter && $iv->scheduled_by) {
                    $recruiter = $adminsByName[strtolower(trim($iv->scheduled_by))] ?? null;
                }
                return [
                    'uuid'            => $iv->uuid,
                    'candidate_name'  => $iv->candidate_name,
                    'candidate_phone' => $iv->candidate_phone,
                    'candidate_email' => $iv->candidate?->email ?? $iv->application?->candidate_email,
                    'company_uuid'    => $iv->company_uuid ?: $iv->jobPost?->company_uuid,
                    'company_name'    => $iv->company ?: ($iv->jobPost?->company ?: 'ATS Client'),
                    'job_title'       => $iv->job_title ?: ($iv->jobPost?->title ?: ''),
                    'recruiter_uuid'  => $recruiter?->uuid,
                    'recruiter_name'  => $recruiter?->name ?: ($iv->recruiter_name ?: ($iv->scheduled_by ?: 'Admin')),
                    'scheduled_by'    => $iv->scheduled_by ?: ($recruiter?->name ?: ($iv->recruiter_name ?: 'Admin')),
                    'interview_date'  => $iv->interview_date?->format('d M Y'),
                ];
            })->values();

        $metrics = [
            'total_lineups' => $lineups->count(),
            'scheduled'     => $lineups->where('status', 'scheduled')->count(),
            'conducted'     => $lineups->filter(fn($r) => $r['status'] === 'done' || in_array($r['result'], ['passed', 'failed'], true))->count(),
            'passed'        => $lineups->where('result', 'passed')->count(),
            'failed'        => $lineups->where('result', 'failed')->count(),
            'joined'        => $joinings->where('joining_status', 'joined')->count(),
        ];

        $recruitersList = Admin::where('status', 1)->orderBy('name')->get(['uuid', 'name', 'role']);
        $companiesList = Company::orderBy('name')->get(['uuid', 'name']);

        return [
            'lineups'          => $lineups,
            'passedInterviews' => $passedInterviews,
            'recruiterStats'   => $recruiterStats,
            'companyStats'     => $companyStats,
            'joinings'         => $joinings,
            'metrics'          => $metrics,
            'recruitersList'   => $recruitersList,
            'companiesList'    => $companiesList,
            'filters'        => [
                'period'    => $window['period'],
                'date'      => $window['date'],
                'month'     => $window['month'],
                'from_date' => $window['from_date'] ?: '',
                'to_date'   => $window['to_date'] ?: '',
                'recruiter' => $recruiterFilter,
                'company'   => $companyFilter,
                'stage'     => $stageFilter,
            ],
            'canViewAll' => $canViewAll,
        ];
    }

    public function index(Request $request): Response
    {
        $data = $this->buildPipelineDataset($request);

        return Inertia::render('Admin/RecruiterPipeline', $data);
    }

    public function storeJoining(Request $request)
    {
        $admin = auth('admin')->user();
        if (!$admin) {
            abort(403, 'Unauthorized');
        }

        $validated = $request->validate([
            'interview_uuid'  => 'nullable|string',
            'candidate_name'  => 'required|string|max:255',
            'candidate_phone' => 'nullable|string|max:50',
            'candidate_email' => 'nullable|email|max:255',
            'recruiter_uuid'  => 'nullable|string',
            'recruiter_name'  => 'nullable|string|max:255',
            'company_uuid'    => 'nullable|string',
            'company_name'    => 'required|string|max:255',
            'job_title'       => 'nullable|string|max:255',
            'designation'     => 'required|string|max:255',
            'employee_code'   => 'nullable|string|max:100',
            'salary_package'  => 'nullable|string|max:255',
            'joining_date'    => 'required|date',
            'work_location'   => 'nullable|string|max:255',
            'joining_status'  => 'required|in:pending_joining,offer_accepted,joined,backed_out',
            'remarks'         => 'nullable|string|max:2000',
        ]);

        $interview = !empty($validated['interview_uuid'])
            ? Interview::where('uuid', $validated['interview_uuid'])->first()
            : null;

        [$eligible, $passedInterview, $resolvedApplication] = $this->resolveJoiningEligibility(
            $interview,
            $interview?->application,
            $validated['candidate_phone'] ?? null,
            $validated['candidate_email'] ?? null
        );

        if (!$eligible || !$passedInterview) {
            return redirect()->back()
                ->withErrors(['interview_uuid' => 'Joining Letter / Joining Form tabhi banega jab candidate Interview me PASS ho!'])
                ->with('error', 'Joining blocked: Candidate must pass the interview first before filling Joining Form or generating Joining Letter.');
        }

        $interview = $passedInterview;
        $application = $resolvedApplication ?: $interview->application;
        $candidate = $interview->candidate;
        if (!$candidate && !empty($validated['candidate_phone'])) {
            $candidate = User::where('phone', $validated['candidate_phone'])->first();
        }
        $recruiter = !empty($validated['recruiter_uuid'])
            ? Admin::where('uuid', $validated['recruiter_uuid'])->first()
            : ($interview->recruiter_id ? Admin::find($interview->recruiter_id) : $admin);
        $company = !empty($validated['company_uuid'])
            ? Company::where('uuid', $validated['company_uuid'])->first()
            : Company::where('name', $validated['company_name'])->first();

        $payload = [
            'interview_id'     => $interview->id,
            'interview_uuid'   => $interview->uuid,
            'application_id'   => $application?->id,
            'application_uuid' => $application?->uuid,
            'candidate_id'     => $candidate?->id,
            'candidate_uuid'   => $candidate?->uuid,
            'candidate_name'   => $validated['candidate_name'],
            'candidate_phone'  => $validated['candidate_phone'] ?? $interview->candidate_phone,
            'candidate_email'  => $validated['candidate_email'] ?? $candidate?->email,
            'recruiter_id'     => $recruiter?->id ?? $admin->id,
            'recruiter_name'   => $validated['recruiter_name'] ?: ($recruiter?->name ?: ($interview->recruiter_name ?: $admin->name)),
            'company_id'       => $company?->id,
            'company_uuid'     => $company?->uuid ?? $interview->company_uuid,
            'company_name'     => $validated['company_name'],
            'job_id'           => $application?->job_id,
            'job_uuid'         => $interview->job_uuid ?? $application?->job_uuid,
            'job_title'        => $validated['job_title'] ?? $interview->job_title,
            'designation'      => $validated['designation'],
            'employee_code'    => $validated['employee_code'] ?? null,
            'salary_package'   => $validated['salary_package'] ?? null,
            'joining_date'     => $validated['joining_date'],
            'work_location'    => $validated['work_location'] ?? null,
            'joining_status'   => $validated['joining_status'],
            'remarks'          => $validated['remarks'] ?? null,
            'recorded_by'      => $admin->id,
        ];

        $joining = CandidateJoining::updateOrCreate(['interview_uuid' => $interview->uuid], $payload);

        if ($application && $validated['joining_status'] === 'joined') {
            $application->status = 'hired';
            $application->offer_designation = $validated['designation'];
            $application->offer_joining_date = $validated['joining_date'];
            if (!empty($validated['salary_package'])) {
                $application->offer_salary_package = $validated['salary_package'];
            }
            $application->save();
        }

        AuditLogService::log(
            'joining_recorded',
            "{$admin->name} saved Joining Form for {$joining->candidate_name} at {$joining->company_name} ({$joining->joining_status}).",
            ['recruiter' => $joining->recruiter_name, 'company' => $joining->company_name, 'status' => $joining->joining_status],
            'interviews',
            $joining,
            'success',
            $admin
        );

        return redirect()->back()->with('success', "Joining record saved for {$joining->candidate_name}.");
    }

    public function updateJoining(Request $request, CandidateJoining $joining)
    {
        [$eligible] = $this->resolveJoiningEligibility(
            $joining->interview,
            $joining->application,
            $joining->candidate_phone,
            $joining->candidate_email
        );
        if (!$eligible) {
            return redirect()->back()->with('error', 'Joining blocked: Candidate interview is not marked Passed.');
        }

        $validated = $request->validate([
            'joining_status' => 'required|in:pending_joining,offer_accepted,joined,backed_out',
            'joining_date'   => 'nullable|date',
            'salary_package' => 'nullable|string|max:255',
            'employee_code'  => 'nullable|string|max:100',
            'work_location'  => 'nullable|string|max:255',
            'remarks'        => 'nullable|string|max:2000',
        ]);

        $joining->update($validated);

        if ($joining->application && $validated['joining_status'] === 'joined') {
            $joining->application->update(['status' => 'hired']);
        }

        return redirect()->back()->with('success', 'Joining record updated.');
    }

    /**
     * Download Official Joining Letter PDF (ONLY if Interview is Passed).
     */
    public function downloadJoiningLetter(CandidateJoining $joining)
    {
        [$eligible] = $this->resolveJoiningEligibility(
            $joining->interview,
            $joining->application,
            $joining->candidate_phone,
            $joining->candidate_email
        );

        if (!$eligible) {
            return redirect()->back()->with('error', 'Joining Letter blocked: Candidate must pass the interview first.');
        }

        $logoPath = HrDocumentService::resolveCompanyLogoPath($joining->companyRelation?->logo);
        $refNumber = 'JL-' . str_pad((string) $joining->id, 5, '0', STR_PAD_LEFT);

        $pdf = PDF::loadView('pdf.joining_letter', [
            'joining'   => $joining,
            'logoPath'  => $logoPath,
            'refNumber' => $refNumber,
        ]);

        $filename = 'Joining-Letter-' . Str::slug($joining->candidate_name ?: 'candidate') . '.pdf';
        return $pdf->download($filename);
    }

    public function destroyJoining(CandidateJoining $joining)
    {
        $admin = auth('admin')->user();
        $perms = $admin ? $admin->permissionList() : [];
        if (!$admin || (!$admin->isSuperAdmin() && !in_array('manage_joining_forms', $perms, true))) {
            abort(403, 'Missing permission to delete joining records.');
        }
        $joining->delete();
        return redirect()->back()->with('success', 'Joining record deleted.');
    }

    public function export(Request $request)
    {
        $data = $this->buildPipelineDataset($request);
        $format = strtolower((string) $request->input('format', 'xlsx'));
        $lineups = $data['lineups'];
        $recruiterStats = $data['recruiterStats'];

        $spreadsheet = new Spreadsheet();

        // Sheet 1: Detailed Recruiter -> Lineup -> Pass -> Joining
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Lineup & Joining');
        $headers = [
            'Lineup Date', 'Interview Date', 'Time', 'Recruiter Name', 'Company Name',
            'Job Role', 'Candidate Name', 'Candidate Phone', 'Mode', 'Round',
            'Interview Status', 'Result (Pass/Fail)', 'Joining Status', 'Joining Date',
            'Salary Package', 'Employee Code', 'Remarks',
        ];
        $sheet->fromArray([$headers], null, 'A1');
        $sheet->getStyle('A1:Q1')->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '0C3DA4']],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
        ]);

        $rowNum = 2;
        foreach ($lineups as $row) {
            $sheet->fromArray([[
                $row['lineup_date'] ?: '—',
                $row['interview_date'] ?: '—',
                $row['interview_time'] ?: '—',
                $row['recruiter_name'],
                $row['company_name'],
                $row['job_title'],
                $row['candidate_name'],
                $row['candidate_phone'] ?: '—',
                strtoupper((string) $row['mode']),
                $row['round'],
                strtoupper((string) $row['status']),
                strtoupper((string) $row['result']),
                strtoupper((string) ($row['joining']['joining_status'] ?? 'NOT RECORDED')),
                $row['joining']['joining_date'] ?? '—',
                $row['joining']['salary_package'] ?? '—',
                $row['joining']['employee_code'] ?? '—',
                $row['joining']['remarks'] ?? ($row['remark'] ?: ''),
            ]], null, "A{$rowNum}");
            $rowNum++;
        }

        foreach (range('A', 'Q') as $col) {
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }

        // Sheet 2: Recruiter Summary
        $summarySheet = $spreadsheet->createSheet();
        $summarySheet->setTitle('Recruiter Summary');
        $summarySheet->fromArray([[
            'Recruiter', 'Total Lineups', 'Scheduled', 'Conducted', 'Passed', 'Failed', 'No Show', 'Joined', 'Pass %', 'Companies Breakdown'
        ]], null, 'A1');
        $summarySheet->getStyle('A1:J1')->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '0F172A']],
        ]);
        $r = 2;
        foreach ($recruiterStats as $st) {
            $compSummary = collect($st['companies_sent'])->map(fn($c) => "{$c['company_name']}: {$c['sent_count']} (Pass {$c['passed']}, Last {$c['last_sent_date']})")->implode(' | ');
            $summarySheet->fromArray([[
                $st['recruiter_name'],
                $st['total_lineups'],
                $st['scheduled'],
                $st['conducted'],
                $st['passed'],
                $st['failed'],
                $st['no_show'],
                $st['joined'],
                $st['pass_rate'] . '%',
                $compSummary,
            ]], null, "A{$r}");
            $r++;
        }
        foreach (range('A', 'J') as $col) {
            $summarySheet->getColumnDimension($col)->setAutoSize(true);
        }

        $filename = 'recruiter-lineup-report-' . now()->format('Ymd_His');
        if ($format === 'csv') {
            $writer = new Csv($spreadsheet);
            return response()->streamDownload(function () use ($writer) {
                $writer->save('php://output');
            }, "{$filename}.csv", ['Content-Type' => 'text/csv']);
        }

        $writer = new Xlsx($spreadsheet);
        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, "{$filename}.xlsx", ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
    }
}
