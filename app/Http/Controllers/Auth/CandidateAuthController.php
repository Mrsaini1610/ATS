<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Validator;
use App\Services\GeocodingService;
use App\Services\MailService;
use App\Services\AuditLogService;
use App\Services\OtpService;

class CandidateAuthController extends Controller
{
    /**
     * Login / Unified Candidate Auth Page Render
     */
    public function showLogin()
    {
        // If already logged in, check profile status
        if (Auth::guard('web')->check()) {
            $user = Auth::guard('web')->user();
            if (!$user->isProfileComplete()) {
                return inertia('Candidate/Login', [
                    'initialStep' => 'profile',
                    'candidate'   => $user,
                ]);
            }
            return redirect()->route('home');
        }

        return inertia('Candidate/Login');
    }

    /**
     * Register Route - Redirect to Unified Login/Register
     */
    public function showRegister()
    {
        return redirect()->route('login');
    }

    /**
     * Optional pre-check for phone number
     */
    public function checkPhoneLogin(Request $request)
    {
        // 1. IP-based Rate Limiter
        $ipKey = 'candidate-check-phone-ip:' . $request->ip();
        if (RateLimiter::tooManyAttempts($ipKey, 10)) {
            $seconds = RateLimiter::availableIn($ipKey);
            return response()->json([
                'success' => false,
                'message' => "Too many requests from this IP address. Please try again in {$seconds} seconds.",
            ], 429);
        }
        RateLimiter::hit($ipKey, 60);

        // 2. Server-side validation
        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'phone' => ['required', 'string', 'regex:/^[6-9]\d{9}$/'],
        ], [
            'phone.required' => 'Mobile number is required.',
            'phone.regex'    => 'Please provide a valid 10-digit mobile number.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Please provide a valid 10-digit mobile number.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $user = User::where('phone', $request->phone)->first();

        // 3. Generic response: avoid leaking sensitive status
        return response()->json([
            'success' => true,
            'exists'  => (bool) $user,
            'message' => 'Phone verified successfully.',
        ]);
    }

    /**
     * Step 1: Send OTP via SMS Gateway (MSG91)
     */
    public function sendOtp(Request $request, OtpService $otpService)
    {
        $ip = $request->ip();
        $ipKey = 'web-send-otp-ip:' . $ip;

        if (RateLimiter::tooManyAttempts($ipKey, 5)) {
            $seconds = RateLimiter::availableIn($ipKey);
            return response()->json([
                'success' => false,
                'message' => "Too many OTP requests from this IP address. Please try again in {$seconds} seconds.",
            ], 429);
        }

        $rawPhone = preg_replace('/\D/', '', (string) $request->input('phone'));
        if (strlen($rawPhone) === 12 && str_starts_with($rawPhone, '91')) {
            $rawPhone = substr($rawPhone, 2);
        }

        $phoneKey = 'web-send-otp-phone:' . ($rawPhone ?: 'empty');
        if (!empty($rawPhone) && RateLimiter::tooManyAttempts($phoneKey, 3)) {
            $seconds = RateLimiter::availableIn($phoneKey);
            return response()->json([
                'success' => false,
                'message' => "Too many OTP requests for this mobile number. Please try again in {$seconds} seconds.",
            ], 429);
        }

        $validator = Validator::make(['phone' => $rawPhone], [
            'phone' => ['required', 'string', 'regex:/^[6-9]\d{9}$/'],
        ], [
            'phone.required' => 'Mobile number is required.',
            'phone.regex'    => 'Please provide a valid 10-digit Indian mobile number.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Please provide a valid 10-digit Indian mobile number.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        RateLimiter::hit($ipKey, 60);
        RateLimiter::hit($phoneKey, 60);

        $result = $otpService->sendOtp($rawPhone);

        if ($result['status']) {
            return response()->json([
                'success'    => true,
                'message'    => 'OTP sent successfully.',
                'phone'      => $rawPhone,
                'session_id' => $result['sessionId'],
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => $result['message'] ?? 'Unable to send OTP. Please try again.',
        ], 400);
    }

    /**
     * Final Login / Registration Action after OTP verification
     */
    public function phoneLogin(Request $request, GeocodingService $geocodingService, OtpService $otpService)
    {
        // 1. IP-based Rate Limiter
        $ipKey = 'candidate-login-ip:' . $request->ip();
        if (RateLimiter::tooManyAttempts($ipKey, 5)) {
            $seconds = RateLimiter::availableIn($ipKey);
            return response()->json([
                'success' => false,
                'message' => "Too many login attempts from this IP address. Please try again in {$seconds} seconds.",
            ], 429);
        }

        $rawPhone = preg_replace('/\D/', '', (string) $request->input('phone'));
        if (strlen($rawPhone) === 12 && str_starts_with($rawPhone, '91')) {
            $rawPhone = substr($rawPhone, 2);
        }

        // 2. Server-Side Validation
        $validator = Validator::make(array_merge($request->all(), ['phone' => $rawPhone]), [
            'phone'         => ['required', 'string', 'regex:/^[6-9]\d{9}$/'],
            'session_id'    => ['nullable', 'string'],
            'otp'           => ['nullable', 'string', 'regex:/^\d{4,6}$/'],
            'job_id'        => ['nullable', 'string', 'max:100'],
            'referral_code' => ['nullable', 'string', 'max:32'],
            'latitude'      => ['nullable', 'numeric', 'between:-90,90'],
            'longitude'     => ['nullable', 'numeric', 'between:-180,180'],
        ], [
            'phone.required' => 'Mobile number is required.',
            'phone.regex'    => 'Please provide a valid 10-digit Indian mobile number.',
            'otp.regex'      => 'Please provide a valid 4 to 6 digit OTP.',
        ]);

        if ($validator->fails()) {
            RateLimiter::hit($ipKey, 60);
            return response()->json([
                'success' => false,
                'message' => 'Invalid login details. Please check your information and try again.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $rawRef = trim((string) ($request->input('referral_code') ?? $request->input('referralCode') ?? ''));
        $referredAdmin = null;
        if ($rawRef !== '') {
            $referredAdmin = \App\Models\Admin::findByReferralCode($rawRef);
            if (!$referredAdmin) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid referral code. Please enter a valid Admin/Team code or leave it blank.',
                    'errors'  => ['referral_code' => ['Invalid referral code.']],
                ], 422);
            }
        }

        // Verify OTP if session_id and otp are passed
        if ($request->filled('session_id') && $request->filled('otp')) {
            $verifyResult = $otpService->verifyOtp($request->input('session_id'), $request->input('otp'), $rawPhone);
            if (!$verifyResult['status']) {
                RateLimiter::hit($ipKey, 60);
                return response()->json([
                    'success' => false,
                    'message' => $verifyResult['message'] ?? 'Invalid or expired OTP code.',
                ], 400);
            }
        }

        try {
            $phone = $request->phone;
            $lat = $request->latitude;
            $lng = $request->longitude;
            $detectedCity = $request->input('city') ?: null;
            $detectedArea = $request->input('area') ?: null;

            if (!empty($lat) && !empty($lng) && is_numeric($lat) && is_numeric($lng)) {
                $geo = $geocodingService->reverseGeocodeResult((float)$lat, (float)$lng);
                $detectedCity = $geo['city'] ?? $detectedCity;
                $detectedArea = $geo['area'] ?? $detectedArea;
            } elseif (empty($detectedCity)) {
                $ip = (string) $request->ip();
                $isLocal = ($ip === '' || $ip === '127.0.0.1' || $ip === '::1' || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.'));
                if (!$isLocal) {
                    try {
                        $ipRes = \Illuminate\Support\Facades\Http::timeout(3)->get("http://ip-api.com/json/{$ip}");
                        if ($ipRes->successful()) {
                            $ipData = $ipRes->json();
                            if (($ipData['status'] ?? '') === 'success') {
                                $lat = $lat ?: ($ipData['lat'] ?? null);
                                $lng = $lng ?: ($ipData['lon'] ?? null);
                                $detectedCity = $ipData['city'] ?? $detectedCity;
                            }
                        }
                    } catch (\Throwable $e) {}
                }
            }

            $user = User::where('phone', $phone)->first();
            $isNew = false;

            if (!$user) {
                // Auto-create user record in DB
                $user = User::create([
                    'phone'                => $phone,
                    'full_name'            => 'Candidate ' . substr($phone, -4),
                    'username'             => 'user_' . $phone,
                    'password'             => Hash::make(uniqid('pass_')),
                    'registered_from'      => 'web',
                    'city'                 => $detectedCity,
                    'area'                 => $detectedArea,
                    'web_latitude'         => $lat,
                    'web_longitude'        => $lng,
                    'web_is_online'        => true,
                    'web_last_active'      => now(),
                    'is_online'            => true,
                    'last_active'          => now(),
                    'latitude'             => $lat,
                    'longitude'            => $lng,
                    'is_profile_complete'  => false,
                    'created_by'           => $referredAdmin?->id,
                    'referral_code_used'   => $referredAdmin?->referral_code,
                    'referred_by_admin_id' => $referredAdmin?->id,
                    'referred_at'          => $referredAdmin ? now() : null,
                ]);
                $isNew = true;
            } else {
                // Update web tracking fields for existing user
                $updateFields = [
                    'web_is_online'   => true,
                    'web_last_active' => now(),
                    'web_latitude'    => $lat ?? $user->web_latitude,
                    'web_longitude'   => $lng ?? $user->web_longitude,
                    'is_online'       => true,
                    'last_active'     => now(),
                    'latitude'        => $lat ?? $user->latitude,
                    'longitude'       => $lng ?? $user->longitude,
                    'city'            => $user->city ?: $detectedCity,
                    'area'            => $user->area ?: $detectedArea,
                ];
                if ($referredAdmin && empty($user->referred_by_admin_id)) {
                    $updateFields['referral_code_used']   = $referredAdmin->referral_code;
                    $updateFields['referred_by_admin_id'] = $referredAdmin->id;
                    $updateFields['referred_at']          = now();
                    if (empty($user->created_by)) {
                        $updateFields['created_by'] = $referredAdmin->id;
                    }
                }
                $user->update($updateFields);
            }

            // Login candidate
            Auth::guard('web')->login($user, remember: true);
            $request->session()->regenerate();
            $newSessionId = $request->session()->getId();

            // Enforce single web session (invalidates any older web session on other devices/browsers)
            $user->update([
                'current_web_session_id' => $newSessionId,
                'last_web_login_at'      => now(),
            ]);

            // Sync admin session ID if an Admin is already authenticated in this session
            if (Auth::guard('admin')->check()) {
                $currentAdmin = Auth::guard('admin')->user();
                if ($currentAdmin) {
                    $currentAdmin->update([
                        'current_web_session_id' => $newSessionId,
                    ]);
                }
            }

            // Clear rate limiter on successful login
            RateLimiter::clear($ipKey);

            // Check if profile is complete
            $isProfileComplete = $user->isProfileComplete();

            // Audit Trail Log for Candidate Login / Registration
            AuditLogService::log(
                action: $isNew ? 'candidate_registered' : 'candidate_logged_in',
                description: $isNew
                    ? "Candidate {$user->full_name} ({$user->phone}) registered on Web."
                    : "Candidate {$user->full_name} ({$user->phone}) logged in on Web.",
                details: [
                    'phone'               => $user->phone,
                    'city'                => $user->city ?: $detectedCity,
                    'area'                => $user->area ?: $detectedArea,
                    'latitude'            => $lat ?? $user->web_latitude ?? $user->latitude,
                    'longitude'           => $lng ?? $user->web_longitude ?? $user->longitude,
                    'location'            => collect([$user->area ?: $detectedArea, $user->city ?: $detectedCity])->filter()->implode(', ') ?: null,
                    'is_profile_complete' => $isProfileComplete,
                    'platform'            => 'web',
                ],
                module: 'auth',
                entity: $user,
                status: 'success',
                actor: $user,
                request: $request
            );

            // Send Registration Welcome Email OR Security Login Alert ("Welcome Back") via defer()
            if (!empty($user->email)) {
                $meta = [
                    'platform' => 'web',
                    'device'   => AuditLogService::resolveDeviceName($request, [], 'web'),
                    'location' => AuditLogService::resolveLocation($request, ['city' => $user->city, 'state' => $user->state, 'type' => 'candidate', 'id' => $user->id]),
                    'ip'       => $request->ip(),
                    'time'     => now()->format('d M Y, h:i A'),
                ];
                defer(function () use ($user, $isNew, $meta) {
                    try {
                        if ($isNew) {
                            MailService::sendWelcomeCandidate($user, $meta);
                        } else {
                            MailService::sendCandidateLoginAlert($user, $meta);
                        }
                    } catch (\Throwable $e) {
                        \Illuminate\Support\Facades\Log::warning('Login/Registration mail dispatch failed: ' . $e->getMessage());
                    }
                });
            }

            // Dynamic redirect URL
            $redirectUrl = !$isProfileComplete
                ? route('profile', ['complete' => 1])
                : ($request->job_id ? "/apply/{$request->job_id}" : route('home'));

            return response()->json([
                'success'          => true,
                'is_new'           => $isNew,
                'profile_complete' => $isProfileComplete,
                'csrf_token'       => csrf_token(),
                'user'             => [
                    'id'         => $user->uuid,
                    'uuid'       => $user->uuid,
                    'full_name'  => $user->full_name,
                    'email'      => $user->email,
                    'phone'      => $user->phone,
                    'gender'     => $user->gender,
                    'dob'        => $user->dob ? $user->dob->format('Y-m-d') : null,
                    'city'       => $user->city,
                    'area'       => $user->area,
                    'job_title'  => $user->job_title,
                    'education'  => $user->education,
                    'experience' => $user->total_experience_years,
                ],
                'redirect'         => $redirectUrl,
            ]);

        } catch (\Throwable $e) {
            RateLimiter::hit($ipKey, 60);

            \Illuminate\Support\Facades\Log::error('Candidate phoneLogin exception', [
                'ip'    => $request->ip(),
                'error' => $e->getMessage(),
            ]);

            // 3. Generic Error message
            return response()->json([
                'success' => false,
                'message' => 'Unable to complete login at this time. Please try again later.',
            ], 500);
        }
    }

    /**
     * Complete Candidate Profile onboarding
     */
    public function completeProfile(Request $request)
    {
        $user = Auth::guard('web')->user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Please login to continue.'
            ], 401);
        }

        // Rate Limiter
        $key = 'complete-profile:' . $user->id . '|' . $request->ip();
        if (RateLimiter::tooManyAttempts($key, 5)) {
            $seconds = RateLimiter::availableIn($key);
            return response()->json([
                'success' => false,
                'message' => "Too many attempts from this IP. Please try again in {$seconds} seconds."
            ], 429);
        }
        RateLimiter::hit($key, 60);

        $validated = $request->validate([
            'full_name'     => ['required', 'string', 'min:2', 'max:100'],
            'email'         => ['required', 'email', 'max:150', 'unique:users,email,' . $user->id],
            'gender'        => ['required', 'string', 'in:male,female,other,Male,Female,Other'],
            'dob'           => ['required', 'date', 'before:-18 years'],
            'city'          => ['required', 'string', 'max:100'],
            'area'          => ['nullable', 'string', 'max:100'],
            'job_title'     => ['nullable', 'string', 'max:100'],
            'experience'    => ['nullable', 'string', 'max:50'],
            'education'     => ['nullable', 'string', 'max:100'],
            'referral_code' => ['nullable', 'string', 'max:32'],
            'latitude'      => ['nullable', 'numeric'],
            'longitude'     => ['nullable', 'numeric'],
            'job_id'        => ['nullable', 'string'],
        ], [
            'email.required'     => 'Kripya apna email address darj karein.',
            'email.email'        => 'Kripya sahi email address darj karein.',
            'email.unique'       => 'Yeh email address pehle se registered hai.',
            'dob.before'         => 'Aapki umar kam se kam 18 saal honi chahiye.',
            'full_name.required' => 'Kripya apna poora naam darj karein.',
            'gender.required'    => 'Kripya apna gender select karein.',
            'city.required'      => 'Kripya apna shehar (City) darj karein.',
        ]);

        $rawRef = trim((string) ($request->input('referral_code') ?? $request->input('referralCode') ?? ''));
        $referredAdmin = null;
        if ($rawRef !== '') {
            $referredAdmin = \App\Models\Admin::findByReferralCode($rawRef);
            if (!$referredAdmin) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid referral code. Please enter a valid Admin/Team referral code or leave it blank.',
                    'errors'  => ['referral_code' => ['Invalid referral code.']],
                ], 422);
            }
        }

        $lat = $request->latitude ?? $user->web_latitude ?? $user->latitude;
        $lng = $request->longitude ?? $user->web_longitude ?? $user->longitude;

        $updatePayload = [
            'full_name'              => $validated['full_name'],
            'email'                  => $validated['email'],
            'gender'                 => strtolower($validated['gender']),
            'dob'                    => $validated['dob'],
            'city'                   => $validated['city'],
            'area'                   => $validated['area'] ?? $user->area,
            'job_title'              => $validated['job_title'] ?? $user->job_title,
            'education'              => $validated['education'] ?? $user->education,
            'total_experience_years' => $validated['experience'] ?? $user->total_experience_years,
            'web_latitude'           => $lat,
            'web_longitude'          => $lng,
            'latitude'               => $lat,
            'longitude'              => $lng,
            'is_profile_complete'    => true,
            'web_is_online'          => true,
            'web_last_active'        => now(),
            'is_online'              => true,
            'last_active'            => now(),
        ];

        if ($referredAdmin && empty($user->referred_by_admin_id)) {
            $updatePayload['referral_code_used']   = $referredAdmin->referral_code;
            $updatePayload['referred_by_admin_id'] = $referredAdmin->id;
            $updatePayload['referred_at']          = now();
            if (empty($user->created_by)) {
                $updatePayload['created_by'] = $referredAdmin->id;
            }
        }

        $user->update($updatePayload);

        // Dispatch Welcome Email asynchronously via defer() so profile completion responds immediately
        $meta = [
            'platform' => 'web',
            'device'   => AuditLogService::resolveDeviceName($request, [], 'web'),
            'location' => collect([$user->area, $user->city, $user->state])->filter()->implode(', ') ?: 'Website',
            'ip'       => $request->ip(),
            'time'     => now()->format('d M Y, h:i A'),
        ];
        defer(function () use ($user, $meta) {
            try {
                MailService::sendWelcomeCandidate($user, $meta);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Candidate welcome email trigger error: ' . $e->getMessage());
            }
        });

        // Audit Trail Log for Candidate Onboarding
        AuditLogService::log(
            action: 'candidate_profile_completed',
            description: "Candidate {$user->full_name} ({$user->phone}) completed profile details on Web.",
            details: [
                'full_name'  => $user->full_name,
                'email'      => $user->email,
                'city'       => $user->city,
                'area'       => $user->area,
                'latitude'   => $lat,
                'longitude'  => $lng,
                'location'   => collect([$user->area, $user->city])->filter()->implode(', ') ?: null,
                'job_title'  => $user->job_title,
                'education'  => $user->education,
                'experience' => $user->total_experience_years,
                'platform'   => 'web',
            ],
            module: 'users',
            entity: $user,
            status: 'success',
            actor: $user,
            request: $request
        );

        // Destination redirect
        $redirectUrl = route('home');
        if ($request->job_id) {
            $redirectUrl = "/apply/{$request->job_id}";
        }

        return response()->json([
            'success'  => true,
            'message'  => 'Profile complete ho gaya!',
            'redirect' => $redirectUrl,
            'user'     => $user,
        ]);
    }

    /**
     * Check Phone Number for Registration (legacy fallback)
     */
    public function checkPhoneRegister(Request $request)
    {
        $request->validate([
            'phone' => ['required', 'string', 'regex:/^[6-9]\d{9}$/'],
        ]);

        $exists = User::where('phone', $request->phone)->exists();

        return response()->json([
            'exists' => $exists
        ]);
    }

    /**
     * Candidate Logout (Updates web tracking)
     */
    public function logout(Request $request)
    {
        $user = Auth::guard('web')->user();

        if ($user) {
            AuditLogService::log(
                action: 'candidate_logged_out',
                description: "Candidate {$user->full_name} ({$user->phone}) logged out from Web.",
                details: [
                    'phone'    => $user->phone,
                    'platform' => 'web',
                ],
                module: 'auth',
                entity: $user,
                status: 'success',
                actor: $user,
                request: $request
            );

            $user->update([
                'web_is_online'          => false,
                'web_last_active'        => now(),
                'is_online'              => (bool) $user->app_is_online,
                'last_active'            => now(),
                'current_web_session_id' => null,
            ]);
        }

        Auth::guard('web')->logout();
        $request->session()->forget(Auth::guard('web')->getName());

        // Only invalidate entire session if admin is not logged in
        if (!Auth::guard('admin')->check()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return redirect()->route('login');
    }
}