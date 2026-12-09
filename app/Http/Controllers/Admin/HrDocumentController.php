<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ClientCompany;
use App\Models\Company;
use App\Models\ExperienceLetter;
use App\Models\SalarySlip;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\HrDocumentService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class HrDocumentController extends Controller
{
    protected function authorizePermission(string ...$required)
    {
        $admin = auth('admin')->user();
        if (!$admin) {
            abort(403, 'Unauthorized');
        }
        if ($admin->isSuperAdmin()) {
            return $admin;
        }
        $perms = $admin->permissionList();
        foreach (array_merge($required, ['manage_hr_documents']) as $perm) {
            if (in_array($perm, $perms, true)) {
                return $admin;
            }
        }
        abort(403, 'Unauthorized: Missing permission for Salary Slips & Experience Letters.');
    }

    public function index(Request $request): Response
    {
        $admin = $this->authorizePermission('view_hr_documents', 'create_hr_documents', 'email_hr_documents', 'delete_hr_documents');

        $salarySlips = SalarySlip::latest('id')->get()->map(function ($s) {
            return [
                'uuid'              => $s->uuid,
                'slip_number'       => $s->slip_number,
                'candidate_uuid'    => $s->candidate_uuid,
                'candidate_name'    => $s->candidate_name,
                'candidate_email'   => $s->candidate_email,
                'candidate_phone'   => $s->candidate_phone,
                'employee_code'     => $s->employee_code,
                'designation'       => $s->designation,
                'department'        => $s->department,
                'company_uuid'      => $s->company_uuid,
                'company_name'      => $s->company_name,
                'company_address'   => $s->company_address,
                'month'             => (int) $s->month,
                'year'              => (int) $s->year,
                'pay_period'        => $s->pay_period ?: Carbon::createFromDate((int) $s->year, (int) $s->month, 1)->format('F Y'),
                'working_days'      => (float) $s->working_days,
                'paid_days'         => (float) $s->paid_days,
                'basic_salary'      => (float) $s->basic_salary,
                'hra'               => (float) $s->hra,
                'conveyance'        => (float) $s->conveyance,
                'special_allowance' => (float) $s->special_allowance,
                'bonus'             => (float) $s->bonus,
                'gross_salary'      => (float) $s->gross_salary,
                'pf_deduction'      => (float) $s->pf_deduction,
                'esi_deduction'     => (float) $s->esi_deduction,
                'tds_deduction'     => (float) $s->tds_deduction,
                'other_deductions'  => (float) $s->other_deductions,
                'total_deductions'  => (float) $s->total_deductions,
                'net_salary'        => (float) $s->net_salary,
                'bank_name'         => $s->bank_name,
                'account_number'    => $s->account_number,
                'pan_number'        => $s->pan_number,
                'uan_number'        => $s->uan_number,
                'remarks'           => $s->remarks,
                'pdf_url'           => $s->pdf_path ? asset('storage/' . $s->pdf_path) : null,
                'email_sent_at'     => $s->email_sent_at?->format('d M Y, h:i A'),
                'created_at'        => $s->created_at?->format('d M Y'),
            ];
        });

        $experienceLetters = ExperienceLetter::latest('id')->get()->map(function ($l) {
            return [
                'uuid'                     => $l->uuid,
                'letter_number'            => $l->letter_number,
                'candidate_uuid'           => $l->candidate_uuid,
                'candidate_name'           => $l->candidate_name,
                'candidate_email'          => $l->candidate_email,
                'candidate_phone'          => $l->candidate_phone,
                'employee_code'            => $l->employee_code,
                'designation'              => $l->designation,
                'department'               => $l->department,
                'company_uuid'             => $l->company_uuid,
                'company_name'             => $l->company_name,
                'company_address'          => $l->company_address,
                'joining_date'             => $l->joining_date?->format('Y-m-d'),
                'joining_date_display'     => $l->joining_date?->format('d M Y'),
                'relieving_date'           => $l->relieving_date?->format('Y-m-d'),
                'relieving_date_display'   => $l->relieving_date?->format('d M Y'),
                'issue_date'               => $l->issue_date?->format('Y-m-d'),
                'performance_remarks'      => $l->performance_remarks,
                'responsibilities_summary' => $l->responsibilities_summary,
                'signatory_name'           => $l->signatory_name,
                'signatory_designation'    => $l->signatory_designation,
                'pdf_url'                  => $l->pdf_path ? asset('storage/' . $l->pdf_path) : null,
                'email_sent_at'            => $l->email_sent_at?->format('d M Y, h:i A'),
                'created_at'               => $l->created_at?->format('d M Y'),
            ];
        });

        $candidates = User::orderBy('full_name')->get(['id', 'uuid', 'full_name', 'email', 'phone', 'job_title'])->map(fn($u) => [
            'uuid'      => $u->uuid,
            'name'      => $u->full_name ?: ('Candidate ' . substr((string) $u->phone, -4)),
            'email'     => $u->email,
            'phone'     => $u->phone,
            'job_title' => $u->job_title,
        ]);

        $employerCompanies = Company::orderBy('name')->get(['id', 'uuid', 'name', 'address', 'location', 'logo'])->map(fn($c) => [
            'uuid'    => $c->uuid,
            'name'    => $c->name,
            'address' => $c->address ?: ($c->location ?: ''),
            'logo'    => $c->logo,
        ]);

        $clientCompanies = ClientCompany::orderBy('name')->get(['id', 'uuid', 'name', 'address', 'area', 'city', 'state'])->map(fn($c) => [
            'uuid'    => $c->uuid,
            'name'    => $c->name,
            'address' => $c->address ?: trim(collect([$c->area, $c->city, $c->state])->filter()->implode(', ')),
            'logo'    => null,
        ]);

        $companies = $employerCompanies->concat($clientCompanies)->unique('name')->values();

        return Inertia::render('Admin/HrDocuments', [
            'salarySlips'       => $salarySlips,
            'experienceLetters' => $experienceLetters,
            'candidates'        => $candidates,
            'companies'         => $companies,
        ]);
    }

    protected function resolveCompanyData(Request $request): array
    {
        $companyUuid = $request->input('company_uuid');
        $company = $companyUuid ? Company::where('uuid', $companyUuid)->first() : null;
        $clientCompany = (!$company && $companyUuid) ? ClientCompany::where('uuid', $companyUuid)->first() : null;

        $fallbackAddress = $company?->address
            ?: ($company?->location
                ?: ($clientCompany?->address ?: trim(collect([$clientCompany?->area, $clientCompany?->city, $clientCompany?->state])->filter()->implode(', '))));

        return [
            'company_id'      => $company?->id,
            'company_uuid'    => $company?->uuid ?? $clientCompany?->uuid,
            'company_name'    => trim((string) ($request->input('company_name') ?: $company?->name ?: $clientCompany?->name ?: 'ATS TECHNOLOGY PVT LTD')),
            'company_address' => trim((string) ($request->input('company_address') ?: $fallbackAddress ?: 'Jaipur, Rajasthan, India')),
            'company_logo'    => $company?->logo,
        ];
    }

    protected function resolveCandidateData(Request $request): ?User
    {
        $candUuid = $request->input('candidate_uuid');
        return $candUuid ? User::where('uuid', $candUuid)->first() : null;
    }

    public function storeSalarySlip(Request $request)
    {
        $admin = $this->authorizePermission('create_hr_documents');

        $validated = $request->validate([
            'candidate_uuid'    => 'nullable|string',
            'candidate_name'    => 'required|string|max:255',
            'candidate_email'   => 'nullable|email|max:255',
            'candidate_phone'   => 'nullable|string|max:50',
            'employee_code'     => 'nullable|string|max:100',
            'designation'       => 'required|string|max:255',
            'department'        => 'nullable|string|max:255',
            'company_uuid'      => 'nullable|string',
            'company_name'      => 'required|string|max:255',
            'company_address'   => 'nullable|string|max:1000',
            'month'             => 'required|integer|min:1|max:12',
            'year'              => 'required|integer|min:2000|max:2100',
            'working_days'      => 'required|numeric|min:1|max:31',
            'paid_days'         => 'required|numeric|min:0|max:31',
            'basic_salary'      => 'required|numeric|min:0',
            'hra'               => 'nullable|numeric|min:0',
            'conveyance'        => 'nullable|numeric|min:0',
            'special_allowance' => 'nullable|numeric|min:0',
            'bonus'             => 'nullable|numeric|min:0',
            'pf_deduction'      => 'nullable|numeric|min:0',
            'esi_deduction'     => 'nullable|numeric|min:0',
            'tds_deduction'     => 'nullable|numeric|min:0',
            'other_deductions'  => 'nullable|numeric|min:0',
            'bank_name'         => 'nullable|string|max:255',
            'account_number'    => 'nullable|string|max:100',
            'pan_number'        => 'nullable|string|max:50',
            'uan_number'        => 'nullable|string|max:50',
            'remarks'           => 'nullable|string|max:1000',
            'send_email'        => 'nullable|boolean',
        ]);

        $candidate = $this->resolveCandidateData($request);
        $compData = $this->resolveCompanyData($request);

        $basic   = (float) $validated['basic_salary'];
        $hra     = (float) ($validated['hra'] ?? 0);
        $conv    = (float) ($validated['conveyance'] ?? 0);
        $spec    = (float) ($validated['special_allowance'] ?? 0);
        $bonus   = (float) ($validated['bonus'] ?? 0);
        $gross   = $basic + $hra + $conv + $spec + $bonus;

        $pf      = (float) ($validated['pf_deduction'] ?? 0);
        $esi     = (float) ($validated['esi_deduction'] ?? 0);
        $tds     = (float) ($validated['tds_deduction'] ?? 0);
        $other   = (float) ($validated['other_deductions'] ?? 0);
        $totDed  = $pf + $esi + $tds + $other;
        $net     = max(0, $gross - $totDed);

        $payPeriod = Carbon::createFromDate((int) $validated['year'], (int) $validated['month'], 1)->format('F Y');

        $slip = SalarySlip::create([
            'candidate_id'      => $candidate?->id,
            'candidate_uuid'    => $candidate?->uuid,
            'candidate_name'    => $validated['candidate_name'],
            'candidate_email'   => $validated['candidate_email'] ?? $candidate?->email,
            'candidate_phone'   => $validated['candidate_phone'] ?? $candidate?->phone,
            'employee_code'     => $validated['employee_code'] ?? null,
            'designation'       => $validated['designation'],
            'department'        => $validated['department'] ?? null,
            'company_id'        => $compData['company_id'],
            'company_uuid'      => $compData['company_uuid'],
            'company_name'      => $compData['company_name'],
            'company_address'   => $compData['company_address'],
            'company_logo'      => $compData['company_logo'],
            'month'             => (int) $validated['month'],
            'year'              => (int) $validated['year'],
            'pay_period'        => $payPeriod,
            'working_days'      => (float) $validated['working_days'],
            'paid_days'         => (float) $validated['paid_days'],
            'basic_salary'      => $basic,
            'hra'               => $hra,
            'conveyance'        => $conv,
            'special_allowance' => $spec,
            'bonus'             => $bonus,
            'gross_salary'      => $gross,
            'pf_deduction'      => $pf,
            'esi_deduction'     => $esi,
            'tds_deduction'     => $tds,
            'other_deductions'  => $other,
            'total_deductions'  => $totDed,
            'net_salary'        => $net,
            'bank_name'         => $validated['bank_name'] ?? null,
            'account_number'    => $validated['account_number'] ?? null,
            'pan_number'        => $validated['pan_number'] ?? null,
            'uan_number'        => $validated['uan_number'] ?? null,
            'remarks'           => $validated['remarks'] ?? null,
            'generated_by'      => $admin->id,
        ]);

        HrDocumentService::generateSalarySlipPdf($slip);

        $emailStatusMsg = '';
        if ($request->boolean('send_email') && !empty($slip->candidate_email)) {
            $sent = HrDocumentService::sendSalarySlipEmail($slip);
            $emailStatusMsg = $sent ? ' and emailed to candidate!' : ' (email failed — please check candidate email/SMTP).';
        }

        AuditLogService::log(
            'salary_slip_generated',
            "{$admin->name} generated Salary Slip {$slip->slip_number} for {$slip->candidate_name} ({$slip->company_name}).",
            ['slip_number' => $slip->slip_number, 'company' => $slip->company_name, 'net_salary' => $slip->net_salary],
            'hr_documents',
            $slip,
            'success',
            $admin
        );

        return redirect()->back()->with('success', "Salary Slip ({$slip->slip_number}) generated{$emailStatusMsg}");
    }

    public function downloadSalarySlip(SalarySlip $salarySlip)
    {
        $this->authorizePermission('view_hr_documents', 'create_hr_documents', 'email_hr_documents');

        if (empty($salarySlip->pdf_path) || !Storage::disk('public')->exists($salarySlip->pdf_path)) {
            HrDocumentService::generateSalarySlipPdf($salarySlip);
        }

        return response()->download(
            storage_path('app/public/' . ltrim($salarySlip->pdf_path, '/')),
            'Salary-Slip-' . \Illuminate\Support\Str::slug($salarySlip->candidate_name . '-' . $salarySlip->pay_period) . '.pdf'
        );
    }

    public function sendSalarySlipEmail(Request $request, SalarySlip $salarySlip)
    {
        $admin = $this->authorizePermission('email_hr_documents');

        if ($request->filled('email')) {
            $request->validate(['email' => 'required|email|max:255']);
            $salarySlip->update(['candidate_email' => $request->input('email')]);
        }

        if (empty($salarySlip->candidate_email)) {
            return redirect()->back()->with('error', 'Candidate email address is missing.');
        }

        $sent = HrDocumentService::sendSalarySlipEmail($salarySlip);
        if (!$sent) {
            return redirect()->back()->with('error', 'Failed to send Salary Slip email. Check logs/SMTP settings.');
        }

        AuditLogService::log(
            'salary_slip_emailed',
            "{$admin->name} emailed Salary Slip {$salarySlip->slip_number} to {$salarySlip->candidate_email}.",
            ['slip_number' => $salarySlip->slip_number, 'email' => $salarySlip->candidate_email],
            'hr_documents',
            $salarySlip,
            'success',
            $admin
        );

        return redirect()->back()->with('success', "Salary Slip emailed to {$salarySlip->candidate_email}!");
    }

    public function destroySalarySlip(SalarySlip $salarySlip)
    {
        $this->authorizePermission('delete_hr_documents');
        if ($salarySlip->pdf_path && Storage::disk('public')->exists($salarySlip->pdf_path)) {
            Storage::disk('public')->delete($salarySlip->pdf_path);
        }
        $salarySlip->delete();
        return redirect()->back()->with('success', 'Salary Slip deleted.');
    }

    public function storeExperienceLetter(Request $request)
    {
        $admin = $this->authorizePermission('create_hr_documents');

        $validated = $request->validate([
            'candidate_uuid'           => 'nullable|string',
            'candidate_name'           => 'required|string|max:255',
            'candidate_email'          => 'nullable|email|max:255',
            'candidate_phone'          => 'nullable|string|max:50',
            'employee_code'            => 'nullable|string|max:100',
            'designation'              => 'required|string|max:255',
            'department'               => 'nullable|string|max:255',
            'company_uuid'             => 'nullable|string',
            'company_name'             => 'required|string|max:255',
            'company_address'          => 'nullable|string|max:1000',
            'joining_date'             => 'required|date',
            'relieving_date'           => 'required|date|after_or_equal:joining_date',
            'issue_date'               => 'nullable|date',
            'responsibilities_summary' => 'nullable|string|max:2000',
            'performance_remarks'      => 'nullable|string|max:2000',
            'signatory_name'           => 'nullable|string|max:255',
            'signatory_designation'    => 'nullable|string|max:255',
            'send_email'               => 'nullable|boolean',
        ]);

        $candidate = $this->resolveCandidateData($request);
        $compData = $this->resolveCompanyData($request);

        $letter = ExperienceLetter::create([
            'candidate_id'             => $candidate?->id,
            'candidate_uuid'           => $candidate?->uuid,
            'candidate_name'           => $validated['candidate_name'],
            'candidate_email'          => $validated['candidate_email'] ?? $candidate?->email,
            'candidate_phone'          => $validated['candidate_phone'] ?? $candidate?->phone,
            'employee_code'            => $validated['employee_code'] ?? null,
            'designation'              => $validated['designation'],
            'department'               => $validated['department'] ?? null,
            'company_id'               => $compData['company_id'],
            'company_uuid'             => $compData['company_uuid'],
            'company_name'             => $compData['company_name'],
            'company_address'          => $compData['company_address'],
            'company_logo'             => $compData['company_logo'],
            'joining_date'             => $validated['joining_date'],
            'relieving_date'           => $validated['relieving_date'],
            'issue_date'               => $validated['issue_date'] ?? now()->toDateString(),
            'responsibilities_summary' => $validated['responsibilities_summary'] ?? null,
            'performance_remarks'      => $validated['performance_remarks'] ?? null,
            'signatory_name'           => $validated['signatory_name'] ?? 'Authorized Signatory',
            'signatory_designation'    => $validated['signatory_designation'] ?? 'HR Department',
            'generated_by'             => $admin->id,
        ]);

        HrDocumentService::generateExperienceLetterPdf($letter);

        $emailStatusMsg = '';
        if ($request->boolean('send_email') && !empty($letter->candidate_email)) {
            $sent = HrDocumentService::sendExperienceLetterEmail($letter);
            $emailStatusMsg = $sent ? ' and emailed to candidate!' : ' (email failed — please check email/SMTP).';
        }

        AuditLogService::log(
            'experience_letter_generated',
            "{$admin->name} generated Experience Letter {$letter->letter_number} for {$letter->candidate_name} ({$letter->company_name}).",
            ['letter_number' => $letter->letter_number, 'company' => $letter->company_name],
            'hr_documents',
            $letter,
            'success',
            $admin
        );

        return redirect()->back()->with('success', "Experience Letter ({$letter->letter_number}) generated{$emailStatusMsg}");
    }

    public function downloadExperienceLetter(ExperienceLetter $experienceLetter)
    {
        $this->authorizePermission('view_hr_documents', 'create_hr_documents', 'email_hr_documents');

        if (empty($experienceLetter->pdf_path) || !Storage::disk('public')->exists($experienceLetter->pdf_path)) {
            HrDocumentService::generateExperienceLetterPdf($experienceLetter);
        }

        return response()->download(
            storage_path('app/public/' . ltrim($experienceLetter->pdf_path, '/')),
            'Experience-Letter-' . \Illuminate\Support\Str::slug($experienceLetter->candidate_name) . '.pdf'
        );
    }

    public function sendExperienceLetterEmail(Request $request, ExperienceLetter $experienceLetter)
    {
        $admin = $this->authorizePermission('email_hr_documents');

        if ($request->filled('email')) {
            $request->validate(['email' => 'required|email|max:255']);
            $experienceLetter->update(['candidate_email' => $request->input('email')]);
        }

        if (empty($experienceLetter->candidate_email)) {
            return redirect()->back()->with('error', 'Candidate email address is missing.');
        }

        $sent = HrDocumentService::sendExperienceLetterEmail($experienceLetter);
        if (!$sent) {
            return redirect()->back()->with('error', 'Failed to send Experience Letter email.');
        }

        AuditLogService::log(
            'experience_letter_emailed',
            "{$admin->name} emailed Experience Letter {$experienceLetter->letter_number} to {$experienceLetter->candidate_email}.",
            ['letter_number' => $experienceLetter->letter_number, 'email' => $experienceLetter->candidate_email],
            'hr_documents',
            $experienceLetter,
            'success',
            $admin
        );

        return redirect()->back()->with('success', "Experience Letter emailed to {$experienceLetter->candidate_email}!");
    }

    public function destroyExperienceLetter(ExperienceLetter $experienceLetter)
    {
        $this->authorizePermission('delete_hr_documents');
        if ($experienceLetter->pdf_path && Storage::disk('public')->exists($experienceLetter->pdf_path)) {
            Storage::disk('public')->delete($experienceLetter->pdf_path);
        }
        $experienceLetter->delete();
        return redirect()->back()->with('success', 'Experience Letter deleted.');
    }
}
