<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FcmToken;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Validator;
use Throwable;
use App\Services\MailService;
use App\Services\AuditLogService;
use App\Services\OtpService;
use App\Services\PushNotificationService;

class AuthController extends Controller
{
    /**
     * Clean and normalize Indian mobile number to 10 digits.
     */
    protected function normalizePhone(?string $phone): string
    {
        if (empty($phone)) {
            return '';
        }

        $cleaned = preg_replace('/\D+/', '', (string) $phone);

        if (strlen($cleaned) === 12 && str_starts_with($cleaned, '91')) {
            $cleaned = substr($cleaned, 2);
        } elseif (strlen($cleaned) === 11 && str_starts_with($cleaned, '0')) {
            $cleaned = substr($cleaned, 1);
        }

        return $cleaned;
    }

    /**
     * Step 1: Request OTP via SMS Gateway (MSG91)
     */
    public function sendOtp(Request $request, OtpService $otpService)
    {
        $ip = $request->ip();
        $ipKey = 'api-send-otp-ip:' . $ip;

        // 1. IP-based Rate Limiter (Brute-force / SMS flood prevention)
        if (RateLimiter::tooManyAttempts($ipKey, 5)) {
            $seconds = RateLimiter::availableIn($ipKey);
            return response()->json([
                'status'  => false,
                'message' => "Too many OTP requests from this IP address. Please try again in {$seconds} seconds.",
            ], 429);
        }

        // 2. Normalize and Server-Side Validate Phone
        $phone = $this->normalizePhone($request->input('phone'));
        $phoneKey = 'api-send-otp-phone:' . ($phone ?: 'empty');

        if (!empty($phone) && RateLimiter::tooManyAttempts($phoneKey, 3)) {
            $seconds = RateLimiter::availableIn($phoneKey);
            return response()->json([
                'status'  => false,
                'message' => "Too many OTP requests for this mobile number. Please try again in {$seconds} seconds.",
            ], 429);
        }

        $validator = Validator::make(['phone' => $phone], [
            'phone' => ['required', 'string', 'regex:/^[6-9]\d{9}$/'],
        ], [
            'phone.required' => 'Mobile number is required.',
            'phone.regex'    => 'Please provide a valid 10-digit Indian mobile number.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => false,
                'message' => 'Please provide a valid 10-digit Indian mobile number.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        RateLimiter::hit($ipKey, 60);
        RateLimiter::hit($phoneKey, 60);

        $result = $otpService->sendOtp($phone);

        if ($result['status']) {
            return response()->json([
                'status'      => true,
                'message'     => 'Verification code sent successfully.',
                'phone'       => $phone,
                'sessionInfo' => $result['sessionId'],
            ], 200);
        }

        return response()->json([
            'status'  => false,
            'message' => $result['message'] ?? 'Unable to send verification code. Please verify your mobile number and try again.',
        ], 400);
    }

    /**
     * Step 2: Verify OTP via sessionInfo + code & Auto-Register/Login
     */
    public function verifyOtp(Request $request, OtpService $otpService)
    {
        $ip = $request->ip();
        $ipKey = 'api-verify-otp-ip:' . $ip;

        // 1. IP-based Rate Limiter (Brute-force protection on code guessing)
        if (RateLimiter::tooManyAttempts($ipKey, 5)) {
            $seconds = RateLimiter::availableIn($ipKey);
            return response()->json([
                'status'  => false,
                'message' => "Too many verification attempts from this IP address. Please try again in {$seconds} seconds.",
            ], 429);
        }

        // 2. Normalize and Server-Side Validate Input
        $phone = $this->normalizePhone($request->input('phone'));
        $phoneKey = 'api-verify-otp-phone:' . ($phone ?: 'empty');

        if (!empty($phone) && RateLimiter::tooManyAttempts($phoneKey, 5)) {
            $seconds = RateLimiter::availableIn($phoneKey);
            return response()->json([
                'status'  => false,
                'message' => "Too many verification attempts for this mobile number. Please try again in {$seconds} seconds.",
            ], 429);
        }

        $rawReferralCode = trim((string) ($request->input('referral_code') ?? $request->input('referralCode') ?? ''));

        $validator = Validator::make([
            'phone'         => $phone,
            'sessionInfo'   => $request->input('sessionInfo'),
            'code'          => $request->input('code'),
            'referral_code' => $rawReferralCode !== '' ? $rawReferralCode : null,
            'device_id'     => $request->input('device_id') ?? $request->input('deviceId'),
            'fcm_token'     => $request->input('fcm_token') ?? $request->input('fcmToken'),
        ], [
            'phone'         => ['required', 'string', 'regex:/^[6-9]\d{9}$/'],
            'sessionInfo'   => ['required', 'string', 'max:1000'],
            'code'          => ['required', 'string', 'regex:/^\d{4,6}$/'],
            'referral_code' => ['nullable', 'string', 'max:32'],
            'device_id'     => ['nullable', 'string', 'max:100'],
            'fcm_token'     => ['nullable', 'string', 'max:500'],
        ], [
            'phone.required'       => 'Mobile number is required.',
            'phone.regex'          => 'Please provide a valid 10-digit Indian mobile number.',
            'sessionInfo.required' => 'Session information is required.',
            'code.required'        => 'OTP code is required.',
            'code.regex'           => 'OTP code must be 4 to 6 digits.',
        ]);

        if ($validator->fails()) {
            RateLimiter::hit($ipKey, 60);
            return response()->json([
                'status'  => false,
                'message' => 'Invalid verification details. Please check and try again.',
                'errors'  => $validator->errors()
            ], 422);
        }

        $referredAdmin = null;
        if ($rawReferralCode !== '') {
            $referredAdmin = \App\Models\Admin::findByReferralCode($rawReferralCode);
            if (!$referredAdmin) {
                return response()->json([
                    'status'  => false,
                    'message' => 'Invalid referral code. Please enter a valid Admin/Team referral code or leave it blank.',
                    'errors'  => ['referral_code' => ['Invalid referral code.']],
                ], 422);
            }
        }

        $sessionInfo = $request->input('sessionInfo');
        $code        = $request->input('code');

        try {
            // Verify code against session via MSG91
            $verifyResult = $otpService->verifyOtp($sessionInfo, $code, $phone);

            if (!$verifyResult['status']) {
                RateLimiter::hit($ipKey, 60);
                if (!empty($phone)) {
                    RateLimiter::hit($phoneKey, 60);
                }

                return response()->json([
                    'status'  => false,
                    'message' => $verifyResult['message'] ?? 'Invalid or expired verification code. Please check and try again.',
                ], 400);
            }

            // Verification succeeded: clear rate limiter
            RateLimiter::clear($ipKey);
            RateLimiter::clear($phoneKey);

            // Fetch or Create User
            $user = User::where('phone', $phone)->first();
            $isNewUser = false;

            $lat = $request->input('latitude');
            $lng = $request->input('longitude');
            $reqCity = $request->input('city');
            $reqArea = $request->input('area');

            if (!$user) {
                $user = User::create([
                    'phone'                => $phone,
                    'username'             => 'user_' . $phone,
                    'registered_from'      => 'app',
                    'is_profile_complete'  => false,
                    'city'                 => $reqCity,
                    'area'                 => $reqArea,
                    'latitude'             => is_numeric($lat) ? $lat : null,
                    'longitude'            => is_numeric($lng) ? $lng : null,
                    'app_latitude'         => is_numeric($lat) ? $lat : null,
                    'app_longitude'        => is_numeric($lng) ? $lng : null,
                    'app_is_online'        => true,
                    'app_last_active'      => now(),
                    'is_online'            => true,
                    'last_active'          => now(),
                    'created_by'           => $referredAdmin?->id,
                    'referral_code_used'   => $referredAdmin?->referral_code,
                    'referred_by_admin_id' => $referredAdmin?->id,
                    'referred_at'          => $referredAdmin ? now() : null,
                ]);
                $isNewUser = true;
            } else {
                $updateFields = [
                    'app_is_online'   => true,
                    'app_last_active' => now(),
                    'is_online'       => true,
                    'last_active'     => now(),
                    'city'            => $user->city ?: $reqCity,
                    'area'            => $user->area ?: $reqArea,
                    'latitude'        => is_numeric($lat) ? $lat : $user->latitude,
                    'longitude'       => is_numeric($lng) ? $lng : $user->longitude,
                    'app_latitude'    => is_numeric($lat) ? $lat : $user->app_latitude,
                    'app_longitude'   => is_numeric($lng) ? $lng : $user->app_longitude,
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

            // Register or Update FCM Token if provided by mobile app
            $fcmToken = $request->input('fcm_token') ?? $request->input('fcmToken');
            $deviceId = $request->input('device_id') ?? $request->input('deviceId') ?? 'app_device';

            // Check if user was previously logged in on another mobile device
            $previousDeviceId = $user->current_app_device_id;
            if ($previousDeviceId && $previousDeviceId !== $deviceId) {
                try {
                    PushNotificationService::sendCandidatePersonal(
                        $user,
                        'Device Session Expired',
                        'Aapka account kisi dusre mobile device par login ho gaya hai. Suraksha ke liye is device par logout kar diya gaya hai.',
                        ['type' => 'LOGGED_OUT_OTHER_DEVICE']
                    );
                } catch (Throwable $e) {}
            }

            if (!empty($fcmToken)) {
                try {
                    FcmToken::updateOrCreate(
                        [
                            'user_id'   => $user->id,
                            'guard'     => 'api',
                            'device_id' => $deviceId,
                        ],
                        [
                            'user_uuid'  => $user->uuid,
                            'token'      => $fcmToken,
                            'deleted_at' => null,
                        ]
                    );
                } catch (Throwable $e) {
                    Log::warning('FCM Token save failed during verifyOtp: ' . $e->getMessage());
                }
            }

            // Enforce Single App Session: Revoke all prior mobile app tokens
            $user->tokens()->where('name', 'auth_token')->delete();

            $user->update([
                'current_app_device_id' => $deviceId,
                'last_app_login_at'     => now(),
            ]);

            // Issue new Sanctum Token for this active app device
            $token = $user->createToken('auth_token')->plainTextToken;

            // Load candidate relations
            $user->load(['educations', 'experiences', 'resumes', 'certificates', 'referredByAdmin:id,uuid,name,role,referral_code']);

            // Audit Trail Log for Mobile App Login / Registration
            AuditLogService::log(
                action: $isNewUser ? 'candidate_registered' : 'candidate_logged_in',
                description: $isNewUser
                    ? "Candidate {$user->full_name} ({$user->phone}) registered via Mobile App."
                    : "Candidate {$user->full_name} ({$user->phone}) logged in via Mobile App.",
                details: [
                    'phone'               => $user->phone,
                    'city'                => $user->city,
                    'area'                => $user->area,
                    'latitude'            => $user->app_latitude ?? $user->latitude,
                    'longitude'           => $user->app_longitude ?? $user->longitude,
                    'location'            => collect([$user->area, $user->city])->filter()->implode(', ') ?: null,
                    'device_id'           => $deviceId,
                    'referral_code_used'  => $user->referral_code_used,
                    'referred_by'         => $referredAdmin?->name,
                    'is_profile_complete' => (bool) $user->isProfileComplete(),
                    'platform'            => 'app',
                ],
                module: 'auth',
                entity: $user,
                status: 'success',
                actor: $user,
                request: $request
            );

            // Send welcome mail if candidate registered OR Login alert ("Welcome Back") if existing login
            if (!empty($user->email)) {
                $meta = [
                    'platform' => 'app',
                    'device'   => AuditLogService::resolveDeviceName($request, ['device_id' => $deviceId], 'app'),
                    'location' => AuditLogService::resolveLocation($request, ['city' => $user->city, 'state' => $user->state, 'type' => 'candidate', 'id' => $user->id]),
                    'ip'       => $ip,
                    'time'     => now()->format('d M Y, h:i A'),
                ];
                defer(function () use ($user, $isNewUser, $meta) {
                    try {
                        if ($isNewUser) {
                            MailService::sendWelcomeCandidate($user, $meta);
                        } else {
                            MailService::sendCandidateLoginAlert($user, $meta);
                        }
                    } catch (\Throwable $e) {
                        Log::warning('App login/register mail dispatch failed: ' . $e->getMessage());
                    }
                });
            }

            return response()->json([
                'status'              => true,
                'message'             => $isNewUser ? 'User registered and logged in successfully' : 'Login successful',
                'is_new_user'         => $isNewUser,
                'is_profile_complete' => (bool) $user->isProfileComplete(),
                'token'               => $token,
                'user'                => $user
            ], 200);

        } catch (Throwable $e) {
            RateLimiter::hit($ipKey, 60);

            Log::error('API verifyOtp exception for IP ' . $ip . ': ' . $e->getMessage());
            return response()->json([
                'status'  => false,
                'message' => 'An unexpected error occurred during verification. Please try again later.'
            ], 500);
        }
    }

    /**
     * Standalone Endpoint: Update or refresh FCM token (e.g. app startup / onTokenRefresh)
     */
    public function updateFcmToken(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'fcm_token' => 'required|string',
            'device_id' => 'nullable|string',
        ], [
            'fcm_token.required' => 'FCM token is required.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => false,
                'message' => $validator->errors()->first(),
                'errors'  => $validator->errors()
            ], 422);
        }

        $user = $request->user();
        $deviceId = $request->input('device_id') ?? $request->input('deviceId') ?? 'app_device';

        try {
            FcmToken::updateOrCreate(
                [
                    'user_id'   => $user->id,
                    'guard'     => 'api',
                    'device_id' => $deviceId,
                ],
                [
                    'user_uuid'  => $user->uuid,
                    'token'      => $request->input('fcm_token'),
                    'deleted_at' => null,
                ]
            );

            return response()->json([
                'status'  => true,
                'success' => true,
                'message' => 'FCM token updated successfully',
            ], 200);

        } catch (Throwable $e) {
            return response()->json([
                'status'  => false,
                'success' => false,
                'message' => 'Failed to update FCM token: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Validate optional Admin / Team Member referral code before/during App registration.
     */
    public function checkReferralCode(Request $request)
    {
        $rawCode = trim((string) ($request->input('referral_code') ?? $request->input('referralCode') ?? ''));
        if ($rawCode === '') {
            return response()->json([
                'status'  => false,
                'message' => 'Referral code is required to verify.',
            ], 422);
        }

        $admin = \App\Models\Admin::findByReferralCode($rawCode);
        if (!$admin) {
            return response()->json([
                'status'  => false,
                'message' => 'Invalid referral code.',
            ], 404);
        }

        return response()->json([
            'status'  => true,
            'message' => 'Referral code verified.',
            'data'    => [
                'referral_code' => $admin->referral_code,
                'name'          => $admin->name,
                'role'          => $admin->role,
            ],
        ], 200);
    }

    /**
     * Logout User
     */
    public function logout(Request $request)
    {
        $user = $request->user();

        if ($user) {
            AuditLogService::log(
                action: 'candidate_logged_out',
                description: "Candidate {$user->full_name} ({$user->phone}) logged out from Mobile App.",
                details: [
                    'phone'    => $user->phone,
                    'platform' => 'app',
                ],
                module: 'auth',
                entity: $user,
                status: 'success',
                actor: $user,
                request: $request
            );

            $user->update([
                'app_is_online'   => false,
                'app_last_active' => now(),
                'is_online'       => (bool) $user->web_is_online,
                'last_active'     => now(),
            ]);

            // Clear FCM Token for this app / device
            try {
                $fcmToken = $request->input('fcm_token') ?? $request->input('fcmToken');
                $deviceId = $request->input('device_id') ?? $request->input('deviceId');

                $query = FcmToken::where('user_id', $user->id)
                    ->where('guard', 'api');

                if (!empty($fcmToken)) {
                    $query->where('token', $fcmToken)->delete();
                } elseif (!empty($deviceId)) {
                    $query->where('device_id', $deviceId)->delete();
                } else {
                    $query->delete();
                }
            } catch (Throwable $e) {
                Log::warning('FCM Token delete failed during logout: ' . $e->getMessage());
            }

            if ($request->user()->currentAccessToken()) {
                $request->user()->currentAccessToken()->delete();
            }

            return response()->json([
                'status'  => true,
                'message' => 'Logged out successfully'
            ], 200);
        }

        return response()->json([
            'status'  => false,
            'message' => 'User not authenticated'
        ], 401);
    }

    /**
     * Mobile App Heartbeat: Update app active/online presence
     */
    public function heartbeat(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['status' => false, 'message' => 'Unauthenticated'], 401);
        }

        $now = now();
        $isOnline = $request->boolean('is_online', true);

        if ($isOnline) {
            $user->updateQuietly([
                'app_is_online'   => true,
                'app_last_active' => $now,
                'is_online'       => true,
                'last_active'     => $now,
            ]);
        } else {
            $user->updateQuietly([
                'app_is_online'   => false,
                'app_last_active' => $now,
                'is_online'       => (bool) $user->web_is_online,
                'last_active'     => $now,
            ]);
        }

        return response()->json([
            'status'  => true,
            'message' => 'Heartbeat recorded successfully',
        ]);
    }
}
