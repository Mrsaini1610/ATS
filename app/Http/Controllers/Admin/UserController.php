<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CandidateLineup;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\CandidateDuplicateService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    /**
     * Display all candidate profiles
     */
    public function index(Request $request): Response
    {
        $admin = auth('admin')->user();
        $canViewAll = $admin && ($admin->isSuperAdmin() || in_array('view_all_users', $admin->permissionList(), true));
        $scope = $request->query('scope', $canViewAll ? 'all' : 'your');
        if (! $canViewAll) {
            $scope = 'your';
        }

        $query = User::query()
            ->with(['referredByAdmin:id,uuid,name,role,referral_code', 'referralFilledBy:id,name,role'])
            ->withCount('jobApplications')
            ->latest();

        if ($scope === 'your') {
            if ($admin->isAdmin()) {
                $teamMemberIds = \App\Models\Admin::where('created_by', $admin->id)->pluck('id')->toArray();
                $clusterIds = array_merge([$admin->id], $teamMemberIds);
                $clusterJobIds = \App\Models\JobPost::whereIn('created_by', $clusterIds)
                    ->orWhereIn('assigned_to', $clusterIds)
                    ->pluck('id')
                    ->toArray();

                $query->where(function ($q) use ($clusterIds, $clusterJobIds) {
                    $q->whereIn('created_by', $clusterIds)
                      ->orWhereIn('referred_by_admin_id', $clusterIds)
                      ->orWhereHas('jobApplications', function ($sq) use ($clusterJobIds) {
                          $sq->whereIn('job_id', $clusterJobIds);
                      });
                });
            } else {
                $myJobIds = \App\Models\JobPost::where('created_by', $admin->id)
                    ->orWhere('assigned_to', $admin->id)
                    ->pluck('id')
                    ->toArray();

                $query->where(function ($q) use ($admin, $myJobIds) {
                    $q->where('created_by', $admin->id)
                      ->orWhere('referred_by_admin_id', $admin->id)
                      ->orWhereHas('jobApplications', function ($sq) use ($myJobIds) {
                          $sq->whereIn('job_id', $myJobIds);
                      });
                });
            }
        }

        $users = $query->get()->map(function ($user) {
            // Determine platform: web, app, or both
            $hasWeb = !empty($user->web_last_active) || ($user->registered_from ?? 'web') === 'web';
            $hasApp = !empty($user->app_last_active) || ($user->registered_from ?? null) === 'app';
            
            if (!empty($user->web_last_active) && !empty($user->app_last_active)) {
                $platform = 'both';
            } elseif (!empty($user->app_last_active) || ($user->registered_from ?? null) === 'app') {
                $platform = 'app';
            } else {
                $platform = 'web';
            }

            return [
                'id'             => $user->uuid,
                'uuid'           => $user->uuid,
                'name'           => $user->full_name ?? ($user->username ?? 'Candidate'),
                'phone'          => $user->phone ?? '—',
                'email'          => $user->email ?? '—',
                'dob'            => $user->dob ? $user->dob->format('d M Y') : '—',
                'dob_raw'        => $user->dob ? $user->dob->format('Y-m-d') : null,
                'qualification'  => $user->education ?? '—',
                'state'          => $user->state ?? '—',
                'city'           => $user->city ?? '—',
                'area'           => $user->area ?? '—',
                'jobTitle'       => $user->job_title ?? ($user->bio ?? 'General Candidate'),
                'experience'     => $user->total_experience_years ? "{$user->total_experience_years} Years" : 'Fresher',
                'status'         => $user->is_online ? 'active' : 'inactive',
                'registeredAt'   => $user->created_at ? $user->created_at->format('d M Y') : null,
                'appliedCount'   => $user->job_applications_count ?? 0,
                'platform'       => $platform, // 'web' | 'app' | 'both'
                'registeredFrom' => $user->registered_from ?? 'web',
                'webLastActive'  => $user->web_last_active ? $user->web_last_active->format('d M Y, h:i A') : null,
                'appLastActive'  => $user->app_last_active ? $user->app_last_active->format('d M Y, h:i A') : null,
                'presence'       => \App\Services\PresenceService::getUserPresence($user),
                'skills'         => is_array($user->skills) ? $user->skills : (json_decode($user->skills, true) ?: []),
                'referralCodeUsed'     => $user->referral_code_used,
                'referredByAdminId'    => $user->referredByAdmin?->uuid,
                'referredByAdminUuid'  => $user->referredByAdmin?->uuid,
                'referredByAdminName'  => $user->referredByAdmin?->name,
                'referredByAdminRole'  => $user->referredByAdmin?->role,
                'referralFilledByName' => $user->referralFilledBy?->name,
                'referredAt'           => $user->referred_at ? $user->referred_at->format('d M Y, h:i A') : null,
            ];
        });

        $categories = \App\Models\Category::where('status', 'active')
            ->select('uuid', 'name', 'icon')
            ->orderBy('name')
            ->get()
            ->map(fn($c) => [
                'id'   => $c->uuid,
                'uuid' => $c->uuid,
                'name' => $c->name,
                'icon' => $c->icon,
            ]);

        $referralAdmins = \App\Models\Admin::where('status', 1)
            ->orderBy('name')
            ->get(['uuid', 'name', 'role', 'referral_code'])
            ->map(fn($a) => [
                'id'            => $a->uuid,
                'uuid'          => $a->uuid,
                'name'          => $a->name,
                'role'          => $a->role,
                'referral_code' => $a->referral_code,
            ]);

        return Inertia::render('Admin/Users', [
            'users'          => $users,
            'categories'     => $categories,
            'referralAdmins' => $referralAdmins,
            'canViewAll'     => $canViewAll,
            'scope'          => $scope,
        ]);
    }

    /**
     * Admin creates a candidate profile
     */
    public function store(Request $request)
    {
        $normPhone = CandidateDuplicateService::normalizePhone($request->input('phone'));
        $normEmail = CandidateDuplicateService::normalizeEmail($request->input('email'));
        $request->merge([
            'phone' => $normPhone,
            'email' => $normEmail !== '' ? $normEmail : null,
        ]);

        $validated = $request->validate([
            'name'          => 'required|string|max:255',
            'phone'         => 'required|digits:10',
            'dob'           => 'required|date|before:today',
            'qualification' => 'required|string|max:255',
            'state'         => 'required|string|max:255',
            'city'          => 'required|string|max:255',
            'area'          => 'required|string|max:255',
            'email'         => 'nullable|email|max:255',
            'jobTitle'             => 'nullable|string|max:255',
            'experience'           => 'nullable|string|max:50',
            'category'             => 'nullable|string|max:255',
        ], [
            'name.required'          => 'Candidate full name is required.',
            'phone.required'         => 'Phone number is required.',
            'phone.digits'           => 'Phone number must be a valid 10-digit mobile number.',
            'dob.required'           => 'Date of birth is required.',
            'dob.before'             => 'Date of birth must be a past date.',
            'qualification.required' => 'Qualification is required.',
            'state.required'         => 'State is required.',
            'city.required'          => 'City is required.',
            'area.required'          => 'Area is required.',
            'email.email'            => 'Please enter a valid email address.',
        ]);

        $userDup = CandidateDuplicateService::checkUserDuplicates($normPhone, $normEmail);
        $lineupDup = CandidateDuplicateService::checkLineupDuplicates($normPhone, $normEmail);
        $dupErrors = [];
        if ($userDup['phone'] || $lineupDup['phone']) {
            $dupErrors['phone'] = "Mobile number {$normPhone} is already registered. Duplicate phone upload is not allowed.";
        }
        if ($normEmail !== '' && ($userDup['email'] || $lineupDup['email'])) {
            $dupErrors['email'] = "Email address {$normEmail} is already registered. Duplicate email upload is not allowed.";
        }
        if (!empty($dupErrors)) {
            return redirect()->back()->withInput()->withErrors($dupErrors)->with('error', collect($dupErrors)->first());
        }

        $baseSlug = Str::slug($validated['name']) ?: 'candidate';
        $username = $baseSlug . '-' . rand(1000, 9999);
        while (User::where('username', $username)->exists()) {
            $username = $baseSlug . '-' . rand(10000, 99999);
        }

        $categoryModel = !empty($validated['category'])
            ? \App\Models\Category::where(function ($q) use ($validated) {
                $val = (string) $validated['category'];
                $q->where('name', $val)->orWhere('uuid', $val);
                if (ctype_digit($val)) {
                    $q->orWhere('id', (int) $val);
                }
            })->first()
            : null;

        $actor = auth('admin')->user();

        $referredAdmin = null;
        if ($request->filled('referred_by_admin_id')) {
            $referredAdmin = \App\Models\Admin::findByUuidOrId($request->input('referred_by_admin_id'));
        } elseif ($request->filled('referral_code')) {
            $code = strtoupper(trim((string) $request->input('referral_code')));
            if ($code !== '') {
                $referredAdmin = \App\Models\Admin::where('status', 1)->whereRaw('UPPER(referral_code) = ?', [$code])->first();
            }
        }

        $user = User::create([
            'uuid'                        => (string) Str::uuid(),
            'full_name'                   => $validated['name'],
            'username'                    => $username,
            'phone'                       => $validated['phone'],
            'email'                       => $validated['email'] ?? null,
            'dob'                         => $validated['dob'],
            'education'                   => $validated['qualification'],
            'state'                       => $validated['state'],
            'city'                        => $validated['city'],
            'area'                        => $validated['area'],
            'job_title'                   => $validated['jobTitle'] ?? null,
            'bio'                         => $validated['jobTitle'] ?? null,
            'skills'                      => !empty($categoryModel?->name) ? [$categoryModel->name] : (!empty($validated['category']) ? [$validated['category']] : null),
            'total_experience_years'      => preg_replace('/[^0-9]/', '', $validated['experience'] ?? '0') ?: null,
            'registered_from'             => 'web',
            'is_online'                   => true,
            'created_by'                  => $actor?->id,
            'referral_code_used'          => $referredAdmin?->referral_code,
            'referred_by_admin_id'        => $referredAdmin?->id,
            'referral_filled_by_admin_id' => $referredAdmin ? $actor?->id : null,
            'referred_at'                 => $referredAdmin ? now() : null,
            'password'                    => Hash::make('Password@123'),
        ]);

        if (!empty($user->email)) {
            try {
                \App\Services\MailService::sendWelcomeCandidate($user);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Candidate welcome email error: " . $e->getMessage());
            }
        }

        AuditLogService::log(
            action: 'candidate_created_by_admin',
            description: "Admin registered candidate {$user->full_name} ({$user->phone}).",
            details: [
                'candidate_id' => $user->id,
                'phone'        => $user->phone,
                'city'         => $user->city,
                'qualification'=> $user->education,
            ],
            module: 'users',
            entity: $user,
            status: 'success'
        );

        return redirect()->back()->with('success', 'Candidate successfully registered.');
    }

    /**
     * Toggle candidate active/inactive state
     */
    public function toggleStatus(User $user)
    {
        $user->is_online = ! $user->is_online;
        $user->save();

        AuditLogService::log(
            action: 'candidate_status_toggled',
            description: "Admin toggled status for candidate {$user->full_name} to " . ($user->is_online ? 'Active' : 'Inactive'),
            details: [
                'candidate_id' => $user->id,
                'is_online'    => $user->is_online,
            ],
            module: 'users',
            entity: $user,
            status: 'success'
        );

        return redirect()->back()->with('success', 'Candidate status update ho gaya.');
    }

    /**
     * Authorized Admin / Team Member fills or assigns a Referral Code for any Admin / Team Member.
     */
    public function updateReferral(Request $request, User $user)
    {
        $actor = auth('admin')->user();
        if (!$actor || (!$actor->isSuperAdmin() && !in_array('manage_referrals', $actor->permissionList(), true))) {
            abort(403, 'Unauthorized: Missing referral management permission.');
        }

        $validated = $request->validate([
            'referred_by_admin_id' => 'nullable',
            'referral_code'        => 'nullable|string|max:32',
            'clear'                => 'nullable|boolean',
        ]);

        if ($request->boolean('clear')) {
            $user->update([
                'referral_code_used'          => null,
                'referred_by_admin_id'        => null,
                'referral_filled_by_admin_id' => $actor->id,
                'referred_at'                 => null,
            ]);

            AuditLogService::log(
                action: 'candidate_referral_cleared',
                description: "{$actor->name} cleared referral code on candidate {$user->full_name}.",
                details: ['candidate_id' => $user->id],
                module: 'users',
                entity: $user,
                status: 'success',
                actor: $actor
            );

            return redirect()->back()->with('success', 'Referral code removed from candidate.');
        }

        $targetAdmin = null;
        if (!empty($validated['referred_by_admin_id'])) {
            $targetAdmin = \App\Models\Admin::where('status', 1)
                ->whereUuidOrId($validated['referred_by_admin_id'])
                ->first();
        } elseif (!empty($validated['referral_code'])) {
            $targetAdmin = \App\Models\Admin::findByReferralCode($validated['referral_code']);
        }

        if (!$targetAdmin) {
            return redirect()->back()->withErrors([
                'referral_code' => 'Please choose a valid Admin / Team Member or enter a valid Referral Code.',
            ]);
        }

        if (empty($targetAdmin->referral_code)) {
            $targetAdmin->referral_code = \App\Models\Admin::generateUniqueReferralCode($targetAdmin->name);
            $targetAdmin->save();
        }

        $user->update([
            'referral_code_used'          => $targetAdmin->referral_code,
            'referred_by_admin_id'        => $targetAdmin->id,
            'referral_filled_by_admin_id' => $actor->id,
            'referred_at'                 => now(),
            'created_by'                  => $user->created_by ?: $targetAdmin->id,
        ]);

        AuditLogService::log(
            action: 'candidate_referral_updated',
            description: "{$actor->name} assigned referral code {$targetAdmin->referral_code} ({$targetAdmin->name}) to candidate {$user->full_name}.",
            details: [
                'candidate_id'   => $user->id,
                'referral_code'  => $targetAdmin->referral_code,
                'referred_by_id' => $targetAdmin->id,
                'referred_by'    => $targetAdmin->name,
                'filled_by'      => $actor->name,
            ],
            module: 'users',
            entity: $user,
            status: 'success',
            actor: $actor
        );

        return redirect()->back()->with('success', "Referral code {$targetAdmin->referral_code} ({$targetAdmin->name}) saved for {$user->full_name}.");
    }

    /**
     * Download CSV template for bulk candidate upload.
     */
    public function downloadBulkTemplate()
    {
        $actor = auth('admin')->user();
        $canAssignReferral = $actor && ($actor->isSuperAdmin() || in_array('manage_referrals', $actor->permissionList(), true));

        $headers = [
            'Name *',
            'Phone *',
            'DOB (YYYY-MM-DD) *',
            'Qualification *',
            'State *',
            'City *',
            'Area *',
            'Email',
            'Job Title',
            'Experience (Years)',
            'Category',
            'Skills (Comma Separated)',
        ];
        if ($canAssignReferral) {
            $headers[] = 'Referral Code';
        }

        $sampleCategory = \App\Models\Category::where('status', 'active')->orderBy('name')->value('name') ?? 'IT / Software';
        $sampleRef = $canAssignReferral ? ($actor->referral_code ?? '') : null;

        $row1 = [
            'Rahul Sharma',
            '9876543210',
            '1998-05-14',
            'Graduate - B.Tech / B.E.',
            'Rajasthan',
            'Jaipur',
            'Malviya Nagar',
            'rahul.sharma@example.com',
            'Software Developer',
            '2',
            $sampleCategory,
            'React, Laravel, SQL',
        ];
        $row2 = [
            'Priya Verma',
            '9829012345',
            '2001-11-22',
            '12th Pass',
            'Rajasthan',
            'Jaipur',
            'Vaishali Nagar',
            '',
            'Customer Support Executive',
            'Fresher',
            $sampleCategory,
            'Communication, MS Office',
        ];
        if ($canAssignReferral) {
            $row1[] = $sampleRef;
            $row2[] = '';
        }

        $callback = function () use ($headers, $row1, $row2) {
            $handle = fopen('php://output', 'w');
            // UTF-8 BOM for proper Excel column display
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, $headers);
            fputcsv($handle, $row1);
            fputcsv($handle, $row2);
            fclose($handle);
        };

        return response()->streamDownload($callback, 'ATS_Candidates_Bulk_Template.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * Bulk upload candidates from parsed rows or uploaded CSV file.
     */
    public function bulkStore(Request $request)
    {
        $actor = auth('admin')->user();
        $canAssignAnyReferral = $actor && ($actor->isSuperAdmin() || in_array('manage_referrals', $actor->permissionList(), true));

        $rawRows = [];
        if ($request->hasFile('file')) {
            $request->validate([
                'file' => 'required|file|mimes:csv,txt|max:10240',
            ], [
                'file.mimes' => 'Direct file upload supports CSV (.csv). For Excel (.xlsx/.xls), select the file in the Bulk Upload dialog.',
            ]);
            $rawRows = $this->parseBulkCsvFile($request->file('file'));
        } else {
            $validated = $request->validate([
                'rows' => 'required|array|min:1|max:1000',
            ], [
                'rows.required' => 'Please upload a valid Excel/CSV file containing candidate rows.',
                'rows.max'      => 'Maximum 1000 candidates can be uploaded in a single batch.',
            ]);
            $rawRows = $validated['rows'];
        }

        if (empty($rawRows)) {
            $msg = 'No candidate rows found in the uploaded file.';
            if ($request->wantsJson()) {
                return response()->json(['status' => false, 'message' => $msg], 422);
            }
            return redirect()->back()->with('error', $msg);
        }

        if (count($rawRows) > 1000) {
            $msg = 'Maximum 1000 candidates can be uploaded in a single batch. Please split the file.';
            if ($request->wantsJson()) {
                return response()->json(['status' => false, 'message' => $msg], 422);
            }
            return redirect()->back()->with('error', $msg);
        }

        // Preload lookup maps to avoid N+1 queries
        $categoriesByKey = [];
        foreach (\App\Models\Category::select('id', 'uuid', 'name')->get() as $cat) {
            $categoriesByKey[strtolower(trim((string) $cat->name))] = $cat;
            $categoriesByKey[strtolower(trim((string) $cat->uuid))] = $cat;
        }

        $adminsByCode = [];
        if ($canAssignAnyReferral) {
            foreach (\App\Models\Admin::where('status', 1)->whereNotNull('referral_code')->get(['id', 'name', 'referral_code']) as $adm) {
                $adminsByCode[strtoupper(trim($adm->referral_code))] = $adm;
            }
        }

        $candidatePhones = [];
        $candidateEmails = [];
        foreach ($rawRows as $row) {
            if (!is_array($row)) continue;
            $p = $this->normalizeBulkPhone($row['phone'] ?? '');
            if ($p !== '') $candidatePhones[] = $p;
            $em = strtolower(trim((string) ($row['email'] ?? '')));
            if ($em !== '') $candidateEmails[] = $em;
        }

        $existingPhones = [];
        foreach (User::whereNotNull('phone')->pluck('phone') as $p) {
            $np = CandidateDuplicateService::normalizePhone($p);
            if ($np !== '') $existingPhones[$np] = true;
        }
        foreach (CandidateLineup::whereNotNull('phone')->pluck('phone') as $p) {
            $np = CandidateDuplicateService::normalizePhone($p);
            if ($np !== '') $existingPhones[$np] = true;
        }

        $existingEmails = [];
        foreach (User::whereNotNull('email')->pluck('email') as $em) {
            $ne = CandidateDuplicateService::normalizeEmail($em);
            if ($ne !== '') $existingEmails[$ne] = true;
        }
        foreach (CandidateLineup::whereNotNull('email')->pluck('email') as $em) {
            $ne = CandidateDuplicateService::normalizeEmail($em);
            if ($ne !== '') $existingEmails[$ne] = true;
        }

        $seenPhones = [];
        $seenEmails = [];
        $readyPayloads = [];
        $rowErrors = [];
        $defaultPasswordHash = Hash::make('Password@123');
        $minAllowedDob = now()->subYears(14)->endOfDay();

        foreach ($rawRows as $idx => $row) {
            $rowNumber = (int) ($row['_row'] ?? ($idx + 2));
            if (!is_array($row)) {
                $rowErrors[] = ['row' => $rowNumber, 'name' => '—', 'phone' => '—', 'reason' => 'Malformed row data.'];
                continue;
            }

            $name = trim((string) ($row['name'] ?? ''));
            $phone = $this->normalizeBulkPhone($row['phone'] ?? '');
            $dobCarbon = $this->parseBulkDob($row['dob'] ?? null);
            $qualification = trim((string) ($row['qualification'] ?? ''));
            $state = trim((string) ($row['state'] ?? ''));
            $city = trim((string) ($row['city'] ?? ''));
            $area = trim((string) ($row['area'] ?? ''));
            $emailRaw = trim((string) ($row['email'] ?? ''));
            $emailLower = strtolower($emailRaw);
            $jobTitle = trim((string) ($row['jobTitle'] ?? $row['job_title'] ?? ''));
            $experienceRaw = trim((string) ($row['experience'] ?? ''));
            $categoryRaw = trim((string) ($row['category'] ?? ''));
            $skillsRaw = $row['skills'] ?? '';
            $refCodeRaw = strtoupper(trim((string) ($row['referral_code'] ?? '')));

            $issues = [];
            if ($name === '') $issues[] = 'Name is required';
            if (!preg_match('/^[6-9]\d{9}$/', $phone) && !preg_match('/^\d{10}$/', $phone)) {
                $issues[] = 'Valid 10-digit phone is required';
            } elseif (isset($existingPhones[$phone])) {
                $issues[] = "Phone {$phone} already registered";
            } elseif (isset($seenPhones[$phone])) {
                $issues[] = "Duplicate phone {$phone} in file";
            }

            if (!$dobCarbon) {
                $issues[] = 'Valid DOB (YYYY-MM-DD) is required';
            } elseif ($dobCarbon->gt($minAllowedDob)) {
                $issues[] = 'Candidate must be at least 14 years old';
            }

            if ($qualification === '') $issues[] = 'Qualification is required';
            if ($state === '') $issues[] = 'State is required';
            if ($city === '') $issues[] = 'City is required';
            if ($area === '') $issues[] = 'Area is required';

            if ($emailRaw !== '') {
                if (!filter_var($emailRaw, FILTER_VALIDATE_EMAIL)) {
                    $issues[] = "Invalid email '{$emailRaw}'";
                } elseif (isset($existingEmails[$emailLower])) {
                    $issues[] = "Email {$emailRaw} already registered";
                } elseif (isset($seenEmails[$emailLower])) {
                    $issues[] = "Duplicate email {$emailRaw} in file";
                }
            }

            $refAdmin = null;
            if ($canAssignAnyReferral && $refCodeRaw !== '') {
                $refAdmin = $adminsByCode[$refCodeRaw] ?? null;
                if (!$refAdmin) {
                    $issues[] = "Invalid referral code '{$refCodeRaw}'";
                }
            }

            if (!empty($issues)) {
                $rowErrors[] = [
                    'row'    => $rowNumber,
                    'name'   => $name ?: '—',
                    'phone'  => $phone ?: (string) ($row['phone'] ?? '—'),
                    'reason' => implode('; ', $issues),
                ];
                continue;
            }

            $seenPhones[$phone] = true;
            if ($emailLower !== '') {
                $seenEmails[$emailLower] = true;
            }

            $categoryModel = $categoryRaw !== '' ? ($categoriesByKey[strtolower($categoryRaw)] ?? null) : null;
            $skillsList = null;
            if (is_array($skillsRaw)) {
                $skillsList = array_values(array_filter(array_map('trim', $skillsRaw)));
            } elseif (is_string($skillsRaw) && trim($skillsRaw) !== '') {
                $skillsList = array_values(array_filter(array_map('trim', explode(',', $skillsRaw))));
            } elseif ($categoryModel) {
                $skillsList = [$categoryModel->name];
            }

            $expYears = preg_replace('/[^0-9]/', '', $experienceRaw);
            $baseSlug = Str::slug($name) ?: 'candidate';
            $username = substr($baseSlug, 0, 40) . '-' . strtolower(Str::random(6));

            $readyPayloads[] = [
                'uuid'                        => (string) Str::uuid(),
                'full_name'                   => $name,
                'username'                    => $username,
                'phone'                       => $phone,
                'email'                       => $emailRaw !== '' ? $emailRaw : null,
                'dob'                         => $dobCarbon->format('Y-m-d'),
                'education'                   => $qualification,
                'state'                       => $state,
                'city'                        => $city,
                'area'                        => $area,
                'job_title'                   => $jobTitle !== '' ? $jobTitle : null,
                'bio'                         => $jobTitle !== '' ? $jobTitle : null,
                'skills'                      => !empty($skillsList) ? $skillsList : null,
                'total_experience_years'      => $expYears !== '' ? $expYears : null,
                'registered_from'             => 'web',
                'is_online'                   => true,
                'created_by'                  => $refAdmin?->id ?? $actor?->id,
                'referral_code_used'          => $refAdmin?->referral_code,
                'referred_by_admin_id'        => $refAdmin?->id,
                'referral_filled_by_admin_id' => $refAdmin ? $actor?->id : null,
                'referred_at'                 => $refAdmin ? now() : null,
                'password'                    => $defaultPasswordHash,
            ];
        }

        $importedCount = 0;
        if (!empty($readyPayloads)) {
            DB::transaction(function () use ($readyPayloads, &$importedCount) {
                foreach ($readyPayloads as $payload) {
                    // Guarantee username uniqueness even in concurrent/same-prefix batches
                    while (User::where('username', $payload['username'])->exists()) {
                        $payload['username'] = substr(Str::slug($payload['full_name']) ?: 'candidate', 0, 36) . '-' . strtolower(Str::random(7));
                    }
                    User::create($payload);
                    $importedCount++;
                }
            });
        }

        $skippedCount = count($rowErrors);
        $totalCount = count($rawRows);

        AuditLogService::log(
            action: 'candidates_bulk_uploaded',
            description: ($actor?->name ?? 'Admin') . " bulk uploaded {$importedCount} candidate(s) (skipped: {$skippedCount}, total rows: {$totalCount}).",
            details: [
                'imported' => $importedCount,
                'skipped'  => $skippedCount,
                'total'    => $totalCount,
                'errors'   => array_slice($rowErrors, 0, 20),
            ],
            module: 'users',
            entity: $actor,
            status: $importedCount > 0 ? 'success' : 'warning',
            actor: $actor
        );

        $summary = [
            'imported' => $importedCount,
            'skipped'  => $skippedCount,
            'total'    => $totalCount,
            'errors'   => $rowErrors,
        ];

        $message = $importedCount > 0
            ? ($skippedCount > 0
                ? "{$importedCount} candidates imported, {$skippedCount} duplicate/invalid row(s) skipped."
                : "Successfully imported {$importedCount} candidate(s).")
            : "No candidates were imported. {$skippedCount} row(s) had validation or duplicate issues.";

        if ($request->wantsJson()) {
            return response()->json([
                'status'  => $importedCount > 0,
                'message' => $message,
                'summary' => $summary,
            ], $importedCount > 0 ? 200 : 422);
        }

        return redirect()->back()
            ->with($importedCount > 0 ? 'success' : 'error', $message)
            ->with('bulk_upload_result', $summary);
    }

    private function normalizeBulkPhone($raw): string
    {
        $digits = preg_replace('/\D+/', '', (string) $raw);
        if (strlen($digits) === 12 && str_starts_with($digits, '91')) {
            return substr($digits, 2);
        }
        if (strlen($digits) === 11 && str_starts_with($digits, '0')) {
            return substr($digits, 1);
        }
        return $digits;
    }

    private function parseBulkDob($raw): ?\Carbon\Carbon
    {
        if ($raw === null || trim((string) $raw) === '') {
            return null;
        }
        $str = trim((string) $raw);

        // Excel numeric serial date (e.g. 35929)
        if (is_numeric($str) && (float) $str > 1000 && (float) $str < 80000) {
            try {
                $unix = ((float) $str - 25569) * 86400;
                return \Carbon\Carbon::createFromTimestampUTC((int) round($unix))->startOfDay();
            } catch (\Throwable $e) {
                return null;
            }
        }

        foreach (['Y-m-d', 'd-m-Y', 'd/m/Y', 'Y/m/d', 'd M Y', 'm/d/Y'] as $fmt) {
            try {
                $dt = \Carbon\Carbon::createFromFormat($fmt, $str);
                if ($dt && $dt->format($fmt) === $str) {
                    return $dt->startOfDay();
                }
            } catch (\Throwable $e) {
                // try next format
            }
        }

        try {
            return \Carbon\Carbon::parse($str)->startOfDay();
        } catch (\Throwable $e) {
            return null;
        }
    }

    private function parseBulkCsvFile(\Illuminate\Http\UploadedFile $file): array
    {
        $handle = fopen($file->getRealPath(), 'r');
        if (!$handle) {
            return [];
        }

        $headerRow = fgetcsv($handle);
        if (!$headerRow) {
            fclose($handle);
            return [];
        }

        $normalizeHeader = static function ($h): string {
            $h = preg_replace('/^\xEF\xBB\xBF/', '', (string) $h);
            $h = strtolower(trim(str_replace('*', '', $h)));
            return match (true) {
                str_contains($h, 'name') && !str_contains($h, 'user') => 'name',
                str_contains($h, 'phone') || str_contains($h, 'mobile') => 'phone',
                str_contains($h, 'dob') || str_contains($h, 'birth') => 'dob',
                str_contains($h, 'qualif') || str_contains($h, 'educat') => 'qualification',
                $h === 'state' => 'state',
                $h === 'city' => 'city',
                $h === 'area' || str_contains($h, 'local') => 'area',
                str_contains($h, 'email') => 'email',
                str_contains($h, 'title') || str_contains($h, 'role') => 'jobTitle',
                str_contains($h, 'exp') => 'experience',
                str_contains($h, 'cat') => 'category',
                str_contains($h, 'skill') => 'skills',
                str_contains($h, 'ref') => 'referral_code',
                default => $h,
            };
        };

        $keys = array_map($normalizeHeader, $headerRow);
        $rows = [];
        $lineNum = 2;
        while (($csvRow = fgetcsv($handle)) !== false) {
            if (count(array_filter($csvRow, fn($v) => trim((string) $v) !== '')) === 0) {
                $lineNum++;
                continue;
            }
            $mapped = ['_row' => $lineNum];
            foreach ($keys as $i => $key) {
                if ($key !== '') {
                    $mapped[$key] = isset($csvRow[$i]) ? trim((string) $csvRow[$i]) : '';
                }
            }
            $rows[] = $mapped;
            $lineNum++;
        }
        fclose($handle);
        return $rows;
    }
}