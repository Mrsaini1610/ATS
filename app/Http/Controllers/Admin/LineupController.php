<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\CandidateJoining;
use App\Models\Category;
use App\Models\Company;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\CandidateDuplicateService;
use App\Services\HrDocumentService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Mccarlosen\LaravelMpdf\Facades\LaravelMpdf as PDF;

class LineupController extends Controller
{
    protected function currentAdmin(): Admin
    {
        $admin = Auth::guard('admin')->user();
        if (!$admin) {
            abort(403, 'Unauthorized');
        }
        return $admin;
    }

    protected function canAccessLineup(Admin $admin, User $user): bool
    {
        if (!$user->is_lineup) {
            return false;
        }
        if ($admin->isSuperAdmin()) {
            return true;
        }
        return $user->lineup_created_by_uuid === $admin->uuid || (int) $user->created_by === (int) $admin->id;
    }

    public function index(Request $request): Response
    {
        $admin = $this->currentAdmin();
        $isSuperAdmin = $admin->isSuperAdmin();

        $search = trim((string) $request->input('search', ''));
        $adminFilter = trim((string) $request->input('admin_filter', 'all'));
        $memberFilter = trim((string) $request->input('member_filter', 'all'));
        $statusFilter = trim((string) $request->input('status', 'all'));

        $query = User::query()
            ->where('is_lineup', true)
            ->with([
                'lineupCreator:id,uuid,name,email,role,created_by,referral_code',
                'creator:id,uuid,name,email,role,created_by,referral_code',
                'lineupOwnerAdmin:id,uuid,name,email,role',
                'referredByAdmin:id,uuid,name,role,referral_code',
                'joining',
            ])
            ->latest();

        if (!$isSuperAdmin) {
            // Admin & Team Member strictly see only lineup candidates they added (UUID scoped)
            $query->where('lineup_created_by_uuid', $admin->uuid);
        } else {
            if ($adminFilter !== '' && $adminFilter !== 'all') {
                $query->where('lineup_owner_admin_uuid', $adminFilter);
            }
            if ($memberFilter !== '' && $memberFilter !== 'all') {
                $query->where('lineup_created_by_uuid', $memberFilter);
            }
        }

        if ($statusFilter !== '' && $statusFilter !== 'all') {
            $query->where('lineup_status', $statusFilter);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('city', 'like', "%{$search}%")
                  ->orWhere('lineup_company_name', 'like', "%{$search}%")
                  ->orWhere('job_title', 'like', "%{$search}%");
            });
        }

        $lineups = $query->get()->map(function (User $u) {
            $creator = $u->lineupCreator ?: $u->creator;
            $owner = $u->lineupOwnerAdmin;
            $referredBy = $u->referredByAdmin ?: $creator;
            $joining = $u->joining;

            $hierarchyLabel = 'Direct';
            if ($creator) {
                if ($creator->role === 'team_member') {
                    $adminName = $owner && $owner->uuid !== $creator->uuid ? $owner->name : 'Super Admin';
                    $hierarchyLabel = "{$adminName} → {$creator->name}";
                } elseif ($creator->role === 'admin') {
                    $hierarchyLabel = "{$creator->name} (Admin)";
                } else {
                    $hierarchyLabel = "{$creator->name} (Super Admin)";
                }
            }

            return [
                'uuid'                  => $u->uuid,
                'user_uuid'             => $u->uuid,
                'name'                  => $u->full_name ?: ($u->username ?? 'Candidate'),
                'phone'                 => $u->phone,
                'email'                 => $u->email,
                'dob'                   => $u->dob ? $u->dob->format('Y-m-d') : '',
                'dob_label'             => $u->dob ? $u->dob->format('d M Y') : '—',
                'qualification'         => $u->education,
                'job_title'             => $u->job_title,
                'experience'            => $u->total_experience_years ? "{$u->total_experience_years} Years" : 'Fresher',
                'category'              => $u->lineup_category,
                'skills'                => is_array($u->skills) ? $u->skills : [],
                'state'                 => $u->state,
                'city'                  => $u->city,
                'area'                  => $u->area,
                'company_name'          => $u->lineup_company_name,
                'lineup_date'           => $u->lineup_date ? $u->lineup_date->format('Y-m-d') : null,
                'lineup_date_label'     => $u->lineup_date ? $u->lineup_date->format('d M Y') : ($u->created_at ? $u->created_at->format('d M Y') : '—'),
                'status'                => $u->lineup_status ?: 'lined_up',
                'remarks'               => $u->lineup_remarks,
                'creator_uuid'          => $creator?->uuid,
                'creator_name'          => $creator?->name ?? 'Admin',
                'creator_role'          => $creator?->role ?? 'admin',
                'owner_admin_uuid'      => $owner?->uuid,
                'owner_admin_name'      => $owner?->name ?? ($creator?->name ?? 'Super Admin'),
                'hierarchy_label'       => $hierarchyLabel,
                'referred_by_admin_uuid'=> $referredBy?->uuid,
                'referred_by_name'      => $referredBy?->name ?? ($creator?->name ?? 'Admin'),
                'referred_by_role'      => $referredBy?->role ?? ($creator?->role ?? 'admin'),
                'referral_code'         => $u->referral_code_used ?: $referredBy?->referral_code,
                'created_at'            => $u->created_at ? $u->created_at->format('d M Y, h:i A') : null,
                'joining'               => $joining ? [
                    'uuid'               => $joining->uuid,
                    'company_name'       => $joining->company_name,
                    'designation'        => $joining->designation,
                    'salary_package'     => $joining->salary_package,
                    'employee_code'      => $joining->employee_code,
                    'joining_date'       => $joining->joining_date?->format('Y-m-d'),
                    'joining_date_label' => $joining->joining_date?->format('d M Y'),
                    'work_location'      => $joining->work_location,
                    'joining_status'     => $joining->joining_status,
                    'remarks'            => $joining->remarks,
                    'letter_url'         => route('admin.lineups.joining.letter', $joining->uuid),
                ] : null,
            ];
        })->values();

        // SuperAdmin hierarchy summary (Admin -> Team Members breakdown)
        $hierarchySummary = [];
        $adminsList = [];
        $membersList = [];

        if ($isSuperAdmin) {
            $allStaff = Admin::where('status', 1)->orderBy('name')->get(['id', 'uuid', 'name', 'role', 'created_by']);
            $staffById = $allStaff->keyBy('id');
            $staffByUuid = $allStaff->keyBy('uuid');

            $adminsList = $allStaff->whereIn('role', ['admin', 'super_admin'])->map(fn ($a) => [
                'uuid' => $a->uuid,
                'name' => $a->name,
                'role' => $a->role,
            ])->values();

            $membersList = $allStaff->map(fn ($a) => [
                'uuid'       => $a->uuid,
                'name'       => $a->name,
                'role'       => $a->role,
                'admin_uuid' => $a->created_by ? ($staffById[$a->created_by]->uuid ?? null) : null,
            ])->values();

            $allLineupsRaw = User::where('is_lineup', true)->with('joining:uuid,candidate_uuid,joining_status')->get();
            $grouped = [];
            foreach ($allLineupsRaw as $row) {
                $creator = $row->lineup_created_by_uuid ? ($staffByUuid[$row->lineup_created_by_uuid] ?? null) : null;
                $owner = $row->lineup_owner_admin_uuid ? ($staffByUuid[$row->lineup_owner_admin_uuid] ?? $creator) : $creator;
                $ownerKey = $owner ? (string) $owner->uuid : 'direct';
                if (!isset($grouped[$ownerKey])) {
                    $grouped[$ownerKey] = [
                        'admin_uuid' => $owner?->uuid ?? 'direct',
                        'admin_name' => $owner?->name ?? 'Super Admin',
                        'admin_role' => $owner?->role ?? 'super_admin',
                        'total'      => 0,
                        'joined'     => 0,
                        'members'    => [],
                    ];
                }
                $grouped[$ownerKey]['total']++;
                if ($row->joining && $row->joining->joining_status === 'joined') {
                    $grouped[$ownerKey]['joined']++;
                }

                $memKey = $creator ? (string) $creator->uuid : 'unknown';
                if (!isset($grouped[$ownerKey]['members'][$memKey])) {
                    $grouped[$ownerKey]['members'][$memKey] = [
                        'uuid'   => $creator?->uuid ?? 'unknown',
                        'name'   => $creator?->name ?? 'Unknown',
                        'role'   => $creator?->role ?? 'team_member',
                        'total'  => 0,
                        'joined' => 0,
                    ];
                }
                $grouped[$ownerKey]['members'][$memKey]['total']++;
                if ($row->joining && $row->joining->joining_status === 'joined') {
                    $grouped[$ownerKey]['members'][$memKey]['joined']++;
                }
            }

            $hierarchySummary = collect($grouped)->map(function ($g) {
                $g['members'] = array_values($g['members']);
                return $g;
            })->values()->all();
        }

        $categories = Category::where('status', 'active')
            ->select('uuid', 'name', 'icon')
            ->orderBy('name')
            ->get()
            ->map(fn ($c) => ['uuid' => $c->uuid, 'name' => $c->name]);

        $companies = Company::orderBy('name')->get(['uuid', 'name']);

        $referralAdmins = Admin::where('status', 1)
            ->orderBy('name')
            ->get(['uuid', 'name', 'role', 'referral_code'])
            ->map(fn ($a) => [
                'uuid'          => $a->uuid,
                'name'          => $a->name,
                'role'          => $a->role,
                'referral_code' => $a->referral_code,
            ]);

        $pipelineData = (new RecruiterPipelineController())->buildPipelineDataset($request);

        return Inertia::render('Admin/Lineups', [
            'lineups'          => $lineups,
            'hierarchySummary' => $hierarchySummary,
            'adminsList'       => $adminsList,
            'membersList'      => $membersList,
            'referralAdmins'   => $referralAdmins,
            'categories'       => $categories,
            'companies'        => $companies,
            'isSuperAdmin'     => $isSuperAdmin,
            'initialTab'       => trim((string) $request->input('tab', 'direct_lineups')),
            'interviewLineups' => $pipelineData['lineups'] ?? [],
            'passedInterviews' => $pipelineData['passedInterviews'] ?? [],
            'recruiterStats'   => $pipelineData['recruiterStats'] ?? [],
            'companyStats'     => $pipelineData['companyStats'] ?? [],
            'joinings'         => $pipelineData['joinings'] ?? [],
            'metrics'          => $pipelineData['metrics'] ?? [],
            'recruitersList'   => $pipelineData['recruitersList'] ?? [],
            'companiesList'    => $pipelineData['companiesList'] ?? [],
            'pipelineFilters'  => $pipelineData['filters'] ?? [],
            'filters'          => [
                'search'        => $search,
                'admin_filter'  => $adminFilter ?: 'all',
                'member_filter' => $memberFilter ?: 'all',
                'status'        => $statusFilter ?: 'all',
            ],
        ]);
    }

    public function store(Request $request)
    {
        $actor = $this->currentAdmin();

        $normPhone = CandidateDuplicateService::normalizePhone($request->input('phone'));
        $normEmail = CandidateDuplicateService::normalizeEmail($request->input('email'));
        $request->merge([
            'phone' => $normPhone,
            'email' => $normEmail !== '' ? $normEmail : null,
        ]);

        $validated = $request->validate([
            'name'                 => 'required|string|max:255',
            'phone'                => 'required|digits:10',
            'dob'                  => 'required|date|before:today',
            'qualification'        => 'required|string|max:255',
            'state'                => 'required|string|max:255',
            'city'                 => 'required|string|max:255',
            'area'                 => 'required|string|max:255',
            'email'                => 'nullable|email|max:255',
            'jobTitle'             => 'nullable|string|max:255',
            'experience'           => 'nullable|string|max:50',
            'category'             => 'nullable|string|max:255',
            'company_name'         => 'nullable|string|max:255',
            'lineup_date'          => 'nullable|date',
            'status'               => 'nullable|in:lined_up,shortlisted,interview_scheduled,joined,on_hold,rejected',
            'remarks'              => 'nullable|string|max:2000',
            'referred_by_admin_id' => 'nullable|string',
            'referral_code'        => 'nullable|string|max:32',
        ], [
            'name.required'          => 'Candidate full name is required.',
            'phone.required'         => '10-digit mobile number is required.',
            'phone.digits'           => 'Mobile number must be exactly 10 digits.',
            'dob.required'           => 'Date of birth is required.',
            'qualification.required' => 'Qualification is required.',
            'state.required'         => 'State is required.',
            'city.required'          => 'City is required.',
            'area.required'          => 'Area is required.',
            'email.email'            => 'Please enter a valid email address.',
        ]);

        // Duplicate check directly against existing users table
        $userDup = CandidateDuplicateService::checkUserDuplicates($normPhone, $normEmail);
        $dupErrors = [];
        if ($userDup['phone']) {
            $dupErrors['phone'] = "Mobile number {$normPhone} is already registered in Users/Lineup. Duplicate upload not allowed.";
        }
        if ($normEmail !== '' && $userDup['email']) {
            $dupErrors['email'] = "Email address {$normEmail} is already registered in Users/Lineup. Duplicate upload not allowed.";
        }
        if (!empty($dupErrors)) {
            return redirect()->back()->withInput()->withErrors($dupErrors)->with('error', collect($dupErrors)->first());
        }

        $categoryModel = !empty($validated['category'])
            ? Category::where('name', $validated['category'])->orWhere('uuid', $validated['category'])->first()
            : null;
        $skills = !empty($categoryModel?->name)
            ? [$categoryModel->name]
            : (!empty($validated['category']) ? [$validated['category']] : null);

        $ownerAdminUuid = $actor->uuid;
        if ($actor->isTeamMember() && $actor->created_by) {
            $managerUuid = Admin::where('id', $actor->created_by)->value('uuid');
            if ($managerUuid) {
                $ownerAdminUuid = $managerUuid;
            }
        }

        // Resolve Reference / Referral attribution (defaults to currently logged-in Admin/Team Member)
        $canPickOtherRef = $actor->isSuperAdmin() || $actor->isAdmin() || in_array('manage_referrals', $actor->permissionList(), true);
        $referredAdmin = $actor;
        $rawRefUuid = trim((string) ($validated['referred_by_admin_id'] ?? ''));
        $rawRefCode = strtoupper(trim((string) ($validated['referral_code'] ?? '')));

        if ($canPickOtherRef) {
            if ($rawRefUuid !== '') {
                $found = Admin::findByUuidOrId($rawRefUuid);
                if (!$found) {
                    return redirect()->back()->withInput()->withErrors(['referred_by_admin_id' => 'Selected reference staff member not found.']);
                }
                $referredAdmin = $found;
            } elseif ($rawRefCode !== '') {
                $found = Admin::where('status', 1)->whereRaw('UPPER(referral_code) = ?', [$rawRefCode])->first();
                if (!$found) {
                    return redirect()->back()->withInput()->withErrors(['referral_code' => "Invalid referral code '{$rawRefCode}'."]);
                }
                $referredAdmin = $found;
            }
        }
        $resolvedRefCode = $referredAdmin->referral_code ?: ($rawRefCode !== '' ? $rawRefCode : null);

        $baseSlug = Str::slug($validated['name']) ?: 'candidate';
        $username = $baseSlug . '-' . rand(1000, 9999);
        while (User::where('username', $username)->exists()) {
            $username = $baseSlug . '-' . rand(10000, 99999);
        }

        $user = User::create([
            'uuid'                        => (string) Str::uuid(),
            'full_name'                   => $validated['name'],
            'username'                    => $username,
            'phone'                       => $normPhone,
            'email'                       => $normEmail !== '' ? $normEmail : null,
            'dob'                         => $validated['dob'],
            'education'                   => $validated['qualification'],
            'state'                       => $validated['state'],
            'city'                        => $validated['city'],
            'area'                        => $validated['area'],
            'job_title'                   => $validated['jobTitle'] ?? null,
            'bio'                         => $validated['jobTitle'] ?? null,
            'skills'                      => $skills,
            'total_experience_years'      => preg_replace('/[^0-9]/', '', (string) ($validated['experience'] ?? '0')) ?: null,
            'registered_from'             => 'web',
            'is_online'                   => true,
            'created_by'                  => $actor->id,
            'is_lineup'                   => true,
            'lineup_created_by_uuid'      => $actor->uuid,
            'lineup_owner_admin_uuid'     => $ownerAdminUuid,
            'lineup_company_name'         => $validated['company_name'] ?? null,
            'lineup_category'             => $validated['category'] ?? null,
            'lineup_date'                 => $validated['lineup_date'] ?? now()->toDateString(),
            'lineup_status'               => $validated['status'] ?? 'lined_up',
            'lineup_remarks'              => $validated['remarks'] ?? null,
            'referral_code_used'          => $resolvedRefCode,
            'referred_by_admin_id'        => $referredAdmin->id,
            'referral_filled_by_admin_id' => $actor->id,
            'referred_at'                 => now(),
            'password'                    => Hash::make('Password@123'),
        ]);

        AuditLogService::log(
            action: 'lineup_candidate_added',
            description: "{$actor->name} added candidate {$user->full_name} ({$user->phone}) in Users & Lineup.",
            details: [
                'user_uuid' => $user->uuid,
                'phone'     => $user->phone,
                'company'   => $user->lineup_company_name,
            ],
            module: 'lineups',
            entity: $user,
            status: 'success',
            actor: $actor
        );

        return redirect()->back()->with('success', 'Candidate added to Users & Lineup list!');
    }

    public function update(Request $request, User $lineup)
    {
        $actor = $this->currentAdmin();
        if (!$this->canAccessLineup($actor, $lineup)) {
            abort(403, 'Unauthorized');
        }

        $normPhone = CandidateDuplicateService::normalizePhone($request->input('phone'));
        $normEmail = CandidateDuplicateService::normalizeEmail($request->input('email'));
        $request->merge([
            'phone' => $normPhone,
            'email' => $normEmail !== '' ? $normEmail : null,
        ]);

        $validated = $request->validate([
            'name'                 => 'required|string|max:255',
            'phone'                => 'required|digits:10',
            'dob'                  => 'required|date|before:today',
            'qualification'        => 'required|string|max:255',
            'state'                => 'required|string|max:255',
            'city'                 => 'required|string|max:255',
            'area'                 => 'required|string|max:255',
            'email'                => 'nullable|email|max:255',
            'jobTitle'             => 'nullable|string|max:255',
            'experience'           => 'nullable|string|max:50',
            'category'             => 'nullable|string|max:255',
            'company_name'         => 'nullable|string|max:255',
            'lineup_date'          => 'nullable|date',
            'status'               => 'nullable|in:lined_up,shortlisted,interview_scheduled,joined,on_hold,rejected',
            'remarks'              => 'nullable|string|max:2000',
            'referred_by_admin_id' => 'nullable|string',
            'referral_code'        => 'nullable|string|max:32',
        ]);

        $userDup = CandidateDuplicateService::checkUserDuplicates($normPhone, $normEmail, $lineup->id);
        $dupErrors = [];
        if ($userDup['phone']) {
            $dupErrors['phone'] = "Mobile number {$normPhone} is already used by another candidate.";
        }
        if ($normEmail !== '' && $userDup['email']) {
            $dupErrors['email'] = "Email {$normEmail} is already used by another candidate.";
        }
        if (!empty($dupErrors)) {
            return redirect()->back()->withInput()->withErrors($dupErrors)->with('error', collect($dupErrors)->first());
        }

        $referredAdmin = $lineup->referredByAdmin ?: $actor;
        $canPickOtherRef = $actor->isSuperAdmin() || $actor->isAdmin() || in_array('manage_referrals', $actor->permissionList(), true);
        $rawRefUuid = trim((string) ($validated['referred_by_admin_id'] ?? ''));
        $rawRefCode = strtoupper(trim((string) ($validated['referral_code'] ?? '')));
        if ($canPickOtherRef) {
            if ($rawRefUuid !== '') {
                $found = Admin::findByUuidOrId($rawRefUuid);
                if ($found) $referredAdmin = $found;
            } elseif ($rawRefCode !== '') {
                $found = Admin::where('status', 1)->whereRaw('UPPER(referral_code) = ?', [$rawRefCode])->first();
                if (!$found) {
                    return redirect()->back()->withInput()->withErrors(['referral_code' => "Invalid referral code '{$rawRefCode}'."]);
                }
                $referredAdmin = $found;
            }
        }
        $resolvedRefCode = $referredAdmin->referral_code ?: ($rawRefCode !== '' ? $rawRefCode : null);

        $lineup->update([
            'full_name'                   => $validated['name'],
            'phone'                       => $normPhone,
            'email'                       => $normEmail !== '' ? $normEmail : null,
            'dob'                         => $validated['dob'],
            'education'                   => $validated['qualification'],
            'state'                       => $validated['state'],
            'city'                        => $validated['city'],
            'area'                        => $validated['area'],
            'job_title'                   => $validated['jobTitle'] ?? null,
            'total_experience_years'      => preg_replace('/[^0-9]/', '', (string) ($validated['experience'] ?? '0')) ?: null,
            'lineup_company_name'         => $validated['company_name'] ?? null,
            'lineup_category'             => $validated['category'] ?? null,
            'lineup_date'                 => $validated['lineup_date'] ?? $lineup->lineup_date,
            'lineup_status'               => $validated['status'] ?? $lineup->lineup_status,
            'lineup_remarks'              => $validated['remarks'] ?? null,
            'referral_code_used'          => $resolvedRefCode,
            'referred_by_admin_id'        => $referredAdmin->id,
            'referral_filled_by_admin_id' => $lineup->referral_filled_by_admin_id ?: $actor->id,
            'referred_at'                 => $lineup->referred_at ?: now(),
        ]);

        return redirect()->back()->with('success', 'Lineup candidate updated successfully.');
    }

    public function storeJoining(Request $request, User $lineup)
    {
        $actor = $this->currentAdmin();
        if (!$this->canAccessLineup($actor, $lineup)) {
            abort(403, 'Unauthorized');
        }

        $validated = $request->validate([
            'company_name'   => 'required|string|max:255',
            'designation'    => 'required|string|max:255',
            'salary_package' => 'nullable|string|max:255',
            'employee_code'  => 'nullable|string|max:100',
            'joining_date'   => 'required|date',
            'work_location'  => 'nullable|string|max:255',
            'joining_status' => 'required|in:pending_joining,offer_accepted,joined,backed_out',
            'remarks'        => 'nullable|string|max:2000',
        ]);

        $existingJoining = CandidateJoining::where('candidate_uuid', $lineup->uuid)->first();
        $dup = CandidateDuplicateService::checkJoiningDuplicates(
            $lineup->phone,
            $lineup->email,
            $existingJoining?->id
        );
        if ($dup['phone']) {
            return redirect()->back()->withErrors([
                'candidate_phone' => "A joining form already exists for mobile number {$lineup->phone}.",
            ])->with('error', "Duplicate joining: Mobile {$lineup->phone} already has a joining record.");
        }
        if (!empty($lineup->email) && $dup['email']) {
            return redirect()->back()->withErrors([
                'candidate_email' => "A joining form already exists for email {$lineup->email}.",
            ])->with('error', "Duplicate joining: Email {$lineup->email} already has a joining record.");
        }

        $company = Company::where('name', $validated['company_name'])->first();
        $creatorAdmin = $lineup->lineupCreator ?: $lineup->creator;

        $joining = CandidateJoining::updateOrCreate(
            ['candidate_uuid' => $lineup->uuid],
            [
                'candidate_id'    => $lineup->id,
                'candidate_name'  => $lineup->full_name,
                'candidate_phone' => $lineup->phone,
                'candidate_email' => $lineup->email,
                'recruiter_id'    => $creatorAdmin?->id ?? $actor->id,
                'recruiter_name'  => $creatorAdmin?->name ?? $actor->name,
                'company_id'      => $company?->id,
                'company_uuid'    => $company?->uuid,
                'company_name'    => $validated['company_name'],
                'job_title'       => $lineup->job_title ?: $validated['designation'],
                'designation'     => $validated['designation'],
                'employee_code'   => $validated['employee_code'] ?? null,
                'salary_package'  => $validated['salary_package'] ?? null,
                'joining_date'    => $validated['joining_date'],
                'work_location'   => $validated['work_location'] ?? null,
                'joining_status'  => $validated['joining_status'],
                'remarks'         => $validated['remarks'] ?? null,
                'recorded_by'     => $actor->id,
            ]
        );

        if ($validated['joining_status'] === 'joined') {
            $lineup->update([
                'lineup_status'       => 'joined',
                'lineup_company_name' => $validated['company_name'],
            ]);
        }

        AuditLogService::log(
            action: 'lineup_joining_saved',
            description: "{$actor->name} generated Joining Form for Lineup candidate {$lineup->full_name}.",
            details: ['candidate_uuid' => $lineup->uuid, 'joining_uuid' => $joining->uuid],
            module: 'lineups',
            entity: $joining,
            status: 'success',
            actor: $actor
        );

        return redirect()->back()->with('success', "Joining form saved for {$lineup->full_name}. You can now download the Joining Letter PDF!");
    }

    public function downloadJoiningLetter(CandidateJoining $joining)
    {
        $actor = $this->currentAdmin();
        if (!$actor->isSuperAdmin() && (int) $joining->recorded_by !== (int) $actor->id && (int) $joining->recruiter_id !== (int) $actor->id) {
            abort(403, 'Unauthorized');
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

    public function destroy(User $lineup)
    {
        $actor = $this->currentAdmin();
        if (!$this->canAccessLineup($actor, $lineup)) {
            abort(403, 'Unauthorized');
        }
        // Keep the User profile intact and simply remove the Lineup flag
        $lineup->update([
            'is_lineup'      => false,
            'lineup_status'  => null,
        ]);
        return redirect()->back()->with('success', 'Candidate removed from Lineup list (profile kept in Users).');
    }
}
