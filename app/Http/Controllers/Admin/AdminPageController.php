<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class AdminPageController extends Controller
{
    protected function dashboardRouteFor($admin): string
    {
        if ($admin && $admin->role === 'super_admin') {
            return route('admin.super.dashboard');
        }
        if ($admin && $admin->role === 'team_member') {
            return route('admin.member.dashboard');
        }
        return route('admin.dashboard');
    }

    public function showForcePassword()
    {
        $admin = Auth::guard('admin')->user();
        if (!$admin) {
            return redirect()->route('admin.login');
        }

        if (!$admin->must_change_password) {
            return !$admin->isProfileComplete()
                ? redirect()->route('admin.profile', ['complete' => 1])
                : redirect($this->dashboardRouteFor($admin));
        }

        return Inertia::render('Admin/ForcePassword');
    }

    public function updateForcePassword(Request $request)
    {
        $admin = Auth::guard('admin')->user();
        if (!$admin) {
            return redirect()->route('admin.login');
        }

        $validated = $request->validate([
            'current_password' => ['required', function ($attribute, $value, $fail) use ($admin) {
                if (!Hash::check($value, $admin->password)) {
                    $fail('The temporary / current password provided is incorrect.');
                }
            }],
            'new_password'     => ['required', 'string', 'min:6', 'confirmed', function ($attribute, $value, $fail) use ($admin) {
                if (Hash::check($value, $admin->password)) {
                    $fail('New password must be different from your temporary password.');
                }
            }],
        ], [
            'new_password.min'       => 'New password must be at least 6 characters.',
            'new_password.confirmed' => 'New password and confirmation do not match.',
        ]);

        $admin->update([
            'password'             => Hash::make($validated['new_password']),
            'must_change_password' => false,
            'password_changed_at'  => now(),
        ]);

        AuditLogService::log(
            action: 'admin_force_password_changed',
            description: "{$admin->name} ({$admin->email}) changed their temporary password after login.",
            details: ['role' => $admin->role, 'platform' => 'web'],
            module: 'auth',
            entity: $admin,
            status: 'success',
            actor: $admin,
            request: $request
        );

        if (!$admin->fresh()->isProfileComplete()) {
            return redirect()->route('admin.profile', ['complete' => 1])
                ->with('success', 'Password changed! Ab aage badhne ke liye apna profile complete karein.');
        }

        return redirect($this->dashboardRouteFor($admin))
            ->with('success', 'Password changed successfully. Welcome to ATS!');
    }

    public function profile(): Response
    {
        return Inertia::render('Admin/AdminProfile');
    }

    public function updateProfile(Request $request)
    {
        $admin = Auth::guard('admin')->user();
        if (!$admin) {
            return redirect()->route('admin.login');
        }

        $wasIncomplete = !$admin->isProfileComplete();

        $validated = $request->validate([
            'name'        => 'required|string|max:255',
            'phone'       => 'required|string|min:10|max:20',
            'city'        => 'required|string|max:120',
            'designation' => 'required|string|max:120',
            'address'     => 'nullable|string|max:255',
            'bio'         => 'nullable|string|max:1000',
        ], [
            'name.required'        => 'Full name is required.',
            'phone.required'       => 'Phone number (10 digits) is required.',
            'phone.min'            => 'Please enter a valid 10-digit phone number.',
            'city.required'        => 'City / Location is required.',
            'designation.required' => 'Designation / Role title is required.',
        ]);

        $admin->update($validated);
        $isNowComplete = $admin->fresh()->isProfileComplete();
        $admin->update(['is_profile_complete' => $isNowComplete]);

        AuditLogService::log(
            action: 'admin_profile_updated',
            description: "{$admin->name} ({$admin->email}) updated their profile.",
            details: ['is_profile_complete' => $isNowComplete, 'platform' => 'web'],
            module: 'auth',
            entity: $admin,
            status: 'success',
            actor: $admin,
            request: $request
        );

        if ($wasIncomplete && $isNowComplete) {
            return redirect($this->dashboardRouteFor($admin))
                ->with('success', 'Profile completed! Welcome to ATS Dashboard.');
        }

        return back()->with('success', 'Profile updated successfully.');
    }

    public function updatePassword(Request $request)
    {
        $admin = Auth::guard('admin')->user();
        if (!$admin) {
            return redirect()->route('admin.login');
        }

        $request->validate([
            'current_password' => ['required', function ($attribute, $value, $fail) use ($admin) {
                if (!Hash::check($value, $admin->password)) {
                    $fail('The current password provided is incorrect.');
                }
            }],
            'new_password'     => 'required|string|min:6|confirmed',
        ]);

        $admin->update([
            'password'             => Hash::make($request->new_password),
            'must_change_password' => false,
            'password_changed_at'  => now(),
        ]);

        return back()->with('success', 'Password updated successfully.');
    }

    public function notifications(): Response
    {
        return Inertia::render('Admin/AdminNotifications');
    }

    public function applications(): Response
    {
        return Inertia::render('Admin/Applications');
    }

    public function interviews(): Response
    {
        return Inertia::render('Admin/Interviews');
    }

    public function tasks(): Response
    {
        return Inertia::render('Admin/Tasks');
    }

    public function jobs(): Response
    {
        return Inertia::render('Admin/Jobs');
    }

    public function createJob(): Response
    {
        return Inertia::render('Admin/CreateJob');
    }

    public function users(): Response
    {
        return Inertia::render('Admin/Users');
    }

    public function companies(): Response
    {
        return Inertia::render('Admin/Companies');
    }

    public function categories(): Response
    {
        return Inertia::render('Admin/Categories');
    }

    public function skills(): Response
    {
        return Inertia::render('Admin/Skills');
    }

    public function bulkNotifications(): Response
    {
        return Inertia::render('Admin/BulkNotifications');
    }

    public function permissions(): Response
    {
        return Inertia::render('Admin/Permissions');
    }
}
