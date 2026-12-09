<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class ForceAdminOnboardingMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        if (!($request->is('admin') || $request->is('admin/*'))) {
            return $next($request);
        }

        if (!Auth::guard('admin')->check()) {
            return $next($request);
        }

        $admin = Auth::guard('admin')->user();
        if (!$admin) {
            return $next($request);
        }

        $routeName = $request->route()?->getName();

        // Always allow logout & login endpoints
        if (in_array($routeName, ['admin.logout', 'admin.login', 'admin.login.submit'], true)) {
            return $next($request);
        }

        // Step 1: Mandatory password change on first login or after Super Admin password reset
        if ((bool) $admin->must_change_password) {
            if (in_array($routeName, ['admin.force-password.show', 'admin.force-password.update'], true)) {
                return $next($request);
            }

            if ($request->expectsJson() && !$request->header('X-Inertia')) {
                return response()->json([
                    'message'  => 'Please change your temporary password before continuing.',
                    'redirect' => route('admin.force-password.show'),
                ], 403);
            }

            return redirect()->route('admin.force-password.show')
                ->with('warning', 'First-time login: Kripya pehle apna naya password set karein.');
        }

        // Step 2: Mandatory profile completion before accessing Admin/Team workspace
        if (!$admin->isProfileComplete()) {
            $allowedForProfile = [
                'admin.profile',
                'admin.profile.update',
                'admin.profile.password',
                'admin.force-password.show',
                'admin.force-password.update',
                'admin.logout',
            ];

            if (in_array($routeName, $allowedForProfile, true)) {
                return $next($request);
            }

            if ($request->expectsJson() && !$request->header('X-Inertia')) {
                return response()->json([
                    'message'  => 'Please complete your Admin/Team profile before continuing.',
                    'redirect' => route('admin.profile', ['complete' => 1]),
                ], 403);
            }

            return redirect()->route('admin.profile', ['complete' => 1])
                ->with('warning', 'Portal access karne se pehle kripya apna profile (Phone, City, Designation) complete karein.');
        }

        return $next($request);
    }
}
