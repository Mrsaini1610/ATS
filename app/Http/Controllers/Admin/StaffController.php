<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Services\MailService;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    public function index(Request $request): Response
    {
        $currentUser = Auth::guard('admin')->user();
        if (! $currentUser || $currentUser->isTeamMember()) {
            abort(403, 'Team members are not allowed to access Staff & Team.');
        }

        $query = Admin::query()->with('creator:id,uuid,name,role,email')->withCount('referredUsers')->latest();

        if ($currentUser->isAdmin()) {
            // Admin only sees their own team members; never super admin or other admins
            $query->where('created_by', $currentUser->id)->where('role', 'team_member');
        } else {
            // Super Admin sees all other staff
            $query->where('id', '!=', $currentUser->id);
        }

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('username', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $staff = $query->paginate(10)->withQueryString();

        $staff->getCollection()->transform(function ($member) {
            return [
                'id'                => $member->uuid ?: (string) $member->id,
                'uuid'              => $member->uuid ?: (string) $member->id,
                'name'              => $member->name,
                'username'          => $member->username,
                'email'             => $member->email,
                'phone'              => $member->phone ?? '—',
                'city'               => $member->city ?? '',
                'designation'        => $member->designation ?? '',
                'role'               => $member->role,
                'roleLabel'          => str_replace('_', ' ', ucwords($member->role, '_')),
                'referralCode'       => $member->referral_code,
                'referredCount'      => (int) ($member->referred_users_count ?? 0),
                'active'             => (bool) $member->status,
                'mustChangePassword' => (bool) $member->must_change_password,
                'isProfileComplete'  => $member->isProfileComplete(),
                'permissions'        => $member->permissionList(),
                'createdBy'         => $member->creator?->uuid,
                'assignedAdminId'   => $member->creator?->uuid,
                'assignedAdminName' => $member->creator ? $member->creator->name : ($member->role === 'team_member' ? 'Super Admin' : 'System'),
                'createdAt'         => $member->created_at ? $member->created_at->format('d M Y') : 'Recent',
                'presence'          => \App\Services\PresenceService::getAdminPresence($member),
            ];
        });

        $adminsList = Admin::where('role', 'admin')
            ->where('status', 1)
            ->select('uuid', 'name', 'email', 'phone')
            ->orderBy('name')
            ->get()
            ->map(fn($a) => [
                'id'    => $a->uuid,
                'uuid'  => $a->uuid,
                'name'  => $a->name,
                'email' => $a->email,
                'phone' => $a->phone,
            ]);

        return Inertia::render('Admin/Team', [
            'members' => $staff->items(),
            'admins'  => $adminsList,
            'filters' => $request->only(['search', 'role']),
        ]);
    }

    public function store(Request $request)
    {
        $currentUser = Auth::guard('admin')->user();
        if (! $currentUser || $currentUser->isTeamMember()) {
            abort(403, 'Team members are not allowed to create staff.');
        }

        $allowedRoles = $currentUser->isSuperAdmin() ? ['admin', 'team_member'] : ['team_member'];

        $rawPhone = preg_replace('/\D/', '', (string) $request->input('phone', ''));
        $normalizedPhone = $rawPhone !== '' ? substr($rawPhone, -10) : null;
        $request->merge([
            'email' => trim(strtolower((string) $request->input('email', ''))),
            'username' => trim((string) $request->input('username', '')),
            'phone' => $normalizedPhone,
        ]);

        $validated = $request->validate([
            'name'              => 'required|string|max:255',
            'username'          => ['required', 'string', 'max:255', Rule::unique('admins', 'username')->whereNull('deleted_at')],
            'email'             => ['required', 'email', 'max:255', Rule::unique('admins', 'email')->whereNull('deleted_at')],
            'phone'             => ['nullable', 'digits:10'],
            'role'              => [$currentUser->isSuperAdmin() ? 'required' : 'nullable', Rule::in($allowedRoles)],
            'assigned_admin_id' => 'nullable',
            'permissions'       => 'nullable|array',
        ], [
            'username.unique' => 'This username is already taken by another Admin or Team Member.',
            'email.unique'    => 'This email address is already registered for another Admin or Team Member.',
            'phone.digits'    => 'Phone number must be exactly 10 digits.',
        ]);

        if (!empty($normalizedPhone)) {
            $duplicatePhone = Admin::whereNull('deleted_at')
                ->where(function ($q) use ($normalizedPhone) {
                    $q->where('phone', $normalizedPhone)
                      ->orWhere('phone', 'like', "%{$normalizedPhone}");
                })
                ->exists();
            if ($duplicatePhone) {
                return redirect()->back()->withInput()->withErrors([
                    'phone' => 'This phone number is already registered for another Admin or Team Member.',
                ]);
            }
        }

        $role = $currentUser->isAdmin() ? 'team_member' : ($validated['role'] ?? 'team_member');
        $permissions = $validated['permissions'] ?? [];
        if ($currentUser->isAdmin()) {
            $adminPerms = $currentUser->permissionList();
            $permissions = array_values(array_intersect($permissions, $adminPerms));
        }
        if ($role === 'team_member') {
            $staffPerms = ['view_team_member', 'create_team_member', 'edit_team_member', 'status_team_member', 'delete_team_member'];
            $permissions = array_values(array_diff($permissions, $staffPerms));
        }

        $createdBy = $currentUser->id;
        if ($currentUser->isSuperAdmin() && $role === 'team_member' && !empty($validated['assigned_admin_id'])) {
            $manager = Admin::findByUuidOrId($validated['assigned_admin_id']);
            if ($manager) {
                $createdBy = $manager->id;
            }
        }

        // Always auto-generate a temporary password for new Admin/Team registrations
        $tempPassword = Admin::generateTemporaryPassword();

        $staff = Admin::create([
            'name'                 => $validated['name'],
            'username'             => $validated['username'],
            'email'                => $validated['email'],
            'phone'                => $validated['phone'] ?? null,
            'password'             => Hash::make($tempPassword),
            'role'                 => $role,
            'permissions'          => $permissions,
            'status'               => true,
            'is_profile_complete'  => false,
            'created_by'           => $createdBy,
            'must_change_password' => true,
        ]);

        // Dispatch auto-generated credentials email to newly created staff member and alert Super Admin
        try {
            MailService::sendStaffCreated($staff, $tempPassword, $currentUser->name);
        } catch (\Throwable $e) {
            Log::error("Staff creation mail error: " . $e->getMessage());
        }

        AuditLogService::log(
            action: 'staff_created',
            description: "Staff member '{$staff->name}' ({$staff->email}) created with role {$role} and auto-generated password mailed.",
            details: [
                'staff_id' => $staff->id,
                'role'     => $role,
                'email'    => $staff->email,
                'platform' => 'web',
            ],
            module: 'team',
            entity: $staff,
            status: 'success'
        );

        return redirect()->back()->with('success', 'Staff member created. Auto-generated login password sent via email to ' . $staff->email);
    }

    public function update(Request $request, Admin $admin)
    {
        $currentUser = Auth::guard('admin')->user();
        if (! $currentUser || $currentUser->isTeamMember()) {
            abort(403, 'Unauthorized.');
        }

        if ($currentUser->isAdmin() && ((int) $admin->created_by !== (int) $currentUser->id || $admin->role !== 'team_member')) {
            abort(403, 'You can only update your own team members.');
        }

        // Only Super Admin can reset or modify another admin/team member's password
        if ($request->filled('password') && !$currentUser->isSuperAdmin()) {
            abort(403, 'Only Super Admin can reset passwords.');
        }

        $allowedRoles = $currentUser->isSuperAdmin() ? ['admin', 'team_member'] : ['team_member'];

        $rawPhone = preg_replace('/\D/', '', (string) $request->input('phone', ''));
        $normalizedPhone = $rawPhone !== '' ? substr($rawPhone, -10) : null;
        $request->merge([
            'email' => trim(strtolower((string) $request->input('email', ''))),
            'username' => trim((string) $request->input('username', '')),
            'phone' => $normalizedPhone,
        ]);

        $validated = $request->validate([
            'name'              => 'required|string|max:255',
            'username'          => ['required', 'string', 'max:255', Rule::unique('admins', 'username')->whereNull('deleted_at')->ignore($admin->id)],
            'email'             => ['required', 'email', 'max:255', Rule::unique('admins', 'email')->whereNull('deleted_at')->ignore($admin->id)],
            'phone'             => ['nullable', 'digits:10'],
            'password'          => 'nullable|string|min:6',
            'role'              => [$currentUser->isSuperAdmin() ? 'required' : 'nullable', Rule::in($allowedRoles)],
            'assigned_admin_id' => 'nullable',
            'permissions'       => 'nullable|array',
        ], [
            'username.unique' => 'This username is already taken by another Admin or Team Member.',
            'email.unique'    => 'This email address is already registered for another Admin or Team Member.',
            'phone.digits'    => 'Phone number must be exactly 10 digits.',
        ]);

        if (!empty($normalizedPhone)) {
            $duplicatePhone = Admin::whereNull('deleted_at')
                ->where('id', '!=', $admin->id)
                ->where(function ($q) use ($normalizedPhone) {
                    $q->where('phone', $normalizedPhone)
                      ->orWhere('phone', 'like', "%{$normalizedPhone}");
                })
                ->exists();
            if ($duplicatePhone) {
                return redirect()->back()->withInput()->withErrors([
                    'phone' => 'This phone number is already registered for another Admin or Team Member.',
                ]);
            }
        }

        $role = $currentUser->isAdmin() ? 'team_member' : ($validated['role'] ?? 'team_member');
        $permissions = $validated['permissions'] ?? [];
        if ($currentUser->isAdmin()) {
            $adminPerms = $currentUser->permissionList();
            $permissions = array_values(array_intersect($permissions, $adminPerms));
        }
        if ($role === 'team_member') {
            $staffPerms = ['view_team_member', 'create_team_member', 'edit_team_member', 'status_team_member', 'delete_team_member'];
            $permissions = array_values(array_diff($permissions, $staffPerms));
        }

        $updateData = [
            'name'        => $validated['name'],
            'username'    => $validated['username'],
            'email'       => $validated['email'],
            'phone'       => $validated['phone'] ?? null,
            'role'        => $role,
            'permissions' => $permissions,
        ];

        if (empty($admin->referral_code)) {
            $updateData['referral_code'] = Admin::generateUniqueReferralCode($validated['name']);
        }

        if ($currentUser->isSuperAdmin() && $role === 'team_member' && array_key_exists('assigned_admin_id', $validated)) {
            $manager = !empty($validated['assigned_admin_id']) ? Admin::findByUuidOrId($validated['assigned_admin_id']) : null;
            $updateData['created_by'] = $manager ? $manager->id : $currentUser->id;
        }

        $passwordResetBySuperAdmin = null;
        if (!empty($validated['password']) && $currentUser->isSuperAdmin()) {
            $passwordResetBySuperAdmin = $validated['password'];
            $updateData['password'] = Hash::make($passwordResetBySuperAdmin);
            $updateData['must_change_password'] = true;
            $updateData['current_web_session_id'] = null;
        }

        $admin->update($updateData);
        $admin->update(['is_profile_complete' => $admin->fresh()->isProfileComplete()]);

        if ($passwordResetBySuperAdmin) {
            try {
                MailService::sendStaffPasswordReset($admin, $passwordResetBySuperAdmin, $currentUser->name);
            } catch (\Throwable $e) {
                Log::error("Staff password reset mail error: " . $e->getMessage());
            }
        }

        AuditLogService::log(
            action: 'staff_updated',
            description: "Staff member '{$admin->name}' ({$admin->email}) details updated.",
            details: [
                'staff_id' => $admin->id,
                'role'     => $role,
                'platform' => 'web',
            ],
            module: 'team',
            entity: $admin,
            status: 'success'
        );

        return redirect()->back()->with('success', $passwordResetBySuperAdmin
            ? "Staff member updated & new temporary password emailed to {$admin->email}."
            : 'Staff member successfully updated.');
    }

    /**
     * Super Admin exclusive: Auto-generate a new temporary password, email it, and force password change on next login.
     */
    public function resetPassword(Admin $admin)
    {
        $currentUser = Auth::guard('admin')->user();
        if (! $currentUser || ! $currentUser->isSuperAdmin()) {
            abort(403, 'Only Super Admin can reset passwords.');
        }

        if ($admin->id === $currentUser->id) {
            return back()->with('error', 'Use your Profile page to change your own password.');
        }

        $tempPassword = Admin::generateTemporaryPassword();
        $admin->update([
            'password'               => Hash::make($tempPassword),
            'must_change_password'   => true,
            'current_web_session_id' => null,
        ]);

        try {
            MailService::sendStaffPasswordReset($admin, $tempPassword, $currentUser->name);
        } catch (\Throwable $e) {
            Log::error("Staff password reset mail error: " . $e->getMessage());
        }

        AuditLogService::log(
            action: 'staff_password_reset_by_superadmin',
            description: "Super Admin {$currentUser->name} reset password for '{$admin->name}' ({$admin->email}) and mailed temporary password.",
            details: [
                'staff_id' => $admin->id,
                'email'    => $admin->email,
                'role'     => $admin->role,
            ],
            module: 'team',
            entity: $admin,
            status: 'success',
            actor: $currentUser
        );

        return back()->with('success', "Password reset for {$admin->name}. New temporary password sent to {$admin->email}.");
    }

    public function assignAdmin(Request $request, Admin $admin)
    {
        $currentUser = Auth::guard('admin')->user();
        if (! $currentUser || ! $currentUser->isSuperAdmin()) {
            abort(403, 'Only Super Admin can assign team members to other admins.');
        }

        $validated = $request->validate([
            'assigned_admin_id' => 'nullable',
        ]);

        $targetAdmin = !empty($validated['assigned_admin_id']) ? Admin::findByUuidOrId($validated['assigned_admin_id']) : null;
        $assignedAdminId = $targetAdmin ? $targetAdmin->id : $currentUser->id;
        $adminName = $targetAdmin ? $targetAdmin->name : 'Super Admin';

        $admin->update(['created_by' => $assignedAdminId]);

        return redirect()->back()->with('success', "Team member '{$admin->name}' successfully assigned to {$adminName}.");
    }

    public function toggleStatus(Admin $admin)
    {
        $currentUser = Auth::guard('admin')->user();
        if (! $currentUser || $currentUser->isTeamMember()) {
            abort(403, 'Unauthorized.');
        }

        if ($currentUser->isAdmin() && ((int) $admin->created_by !== (int) $currentUser->id || $admin->role !== 'team_member')) {
            abort(403, 'You can only manage your own team members.');
        }

        if ($admin->role === 'super_admin') {
            return back()->with('error', 'Super Admin status cannot be toggled.');
        }

        $admin->update([
            'status' => !$admin->status,
        ]);

        AuditLogService::log(
            action: 'staff_status_toggled',
            description: "Staff member '{$admin->name}' status changed to " . ($admin->status ? 'Active' : 'Inactive'),
            details: [
                'staff_id' => $admin->id,
                'status'   => $admin->status,
                'platform' => 'web',
            ],
            module: 'team',
            entity: $admin,
            status: 'success'
        );

        return back()->with('success', 'Staff status updated.');
    }

    public function destroy(Admin $admin)
    {
        $currentUser = Auth::guard('admin')->user();
        if (! $currentUser || $currentUser->isTeamMember()) {
            abort(403, 'Unauthorized.');
        }

        if ($currentUser->isAdmin() && ((int) $admin->created_by !== (int) $currentUser->id || $admin->role !== 'team_member')) {
            abort(403, 'You can only delete your own team members.');
        }

        if ($admin->role === 'super_admin') {
            return back()->with('error', 'Super Admin cannot be deleted.');
        }

        AuditLogService::log(
            action: 'staff_deleted',
            description: "Staff member '{$admin->name}' ({$admin->email}) deleted.",
            details: [
                'staff_id' => $admin->id,
                'email'    => $admin->email,
                'platform' => 'web',
            ],
            module: 'team',
            entity: $admin,
            status: 'success'
        );

        $admin->delete();

        return back()->with('success', 'Staff member deleted.');
    }
}