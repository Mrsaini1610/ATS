<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class ForceCandidateProfileMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        // Never intercept admin panel, API, health, storage, or auth background heartbeat routes
        if (
            $request->is('admin') ||
            $request->is('admin/*') ||
            $request->is('api/*') ||
            $request->is('location/*') ||
            $request->is('documents/upload/*') ||
            $request->is('auth/*') ||
            $request->is('notifications/live-sync') ||
            $request->is('notifications/mark-read/*') ||
            $request->is('broadcasting/*') ||
            $request->is('storage/*') ||
            $request->is('up')
        ) {
            return $next($request);
        }

        if (!Auth::guard('web')->check()) {
            return $next($request);
        }

        $user = Auth::guard('web')->user();
        if (!$user || $user->isProfileComplete()) {
            return $next($request);
        }

        $routeName = $request->route()?->getName();

        $allowedRoutes = [
            'login',
            'register',
            'profile',
            'profile.edit',
            'profile.update',
            'profile.avatar',
            'profile.education.save',
            'profile.education.delete',
            'profile.experience.save',
            'profile.experience.delete',
            'profile.certificate.save',
            'profile.certificate.delete',
            'profile.resume.upload',
            'profile.resume.download',
            'candidate.complete-profile',
            'candidate.logout',
            'logout',
        ];

        if (
            in_array($routeName, $allowedRoutes, true) ||
            $request->is('login') ||
            $request->is('register') ||
            $request->is('profile') ||
            $request->is('profile/*') ||
            $request->is('user/profile') ||
            $request->is('settings')
        ) {
            return $next($request);
        }

        if ($request->expectsJson() && !$request->header('X-Inertia')) {
            return response()->json([
                'message'  => 'Please complete your candidate profile first.',
                'redirect' => route('profile', ['complete' => 1]),
            ], 403);
        }

        return redirect()->route('profile', ['complete' => 1])
            ->with('warning', 'Aage badhne se pehle kripya apna Candidate Profile complete karein.');
    }
}
