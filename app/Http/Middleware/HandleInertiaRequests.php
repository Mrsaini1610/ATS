<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Middleware;
use Inertia\Inertia;
use App\Models\Admin;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $adminUser = null;

        // Check if admin guard is authenticated
        if (Auth::guard('admin')->check()) {
            $adminUser = Auth::guard('admin')->user();
        }
        // Fallback: If session has our custom admin id, fetch directly
        elseif (session()->has('admin_id')) {
            $adminUser = Admin::find(session('admin_id'));
            if ($adminUser) {
                Auth::guard('admin')->setUser($adminUser);
            }
        }

        $candidateUser = $request->user();
        if ($candidateUser) {
            $candidateMissing = $candidateUser->missingProfileFields();
            $candidateData = array_merge($candidateUser->toArray(), [
                'is_profile_complete'    => count($candidateMissing) === 0,
                'missing_profile_fields' => $candidateMissing,
            ]);
        } else {
            $candidateData = null;
        }

        $adminMissing = $adminUser ? $adminUser->missingProfileFields() : [];

        return array_merge(parent::share($request), [
            'auth' => [
                'user' => $candidateData,
                'unread_notifications_count' => $candidateUser ? \App\Models\UserNotification::where('user_id', $candidateUser->id)->whereNull('read_at')->count() : 0,
                'admin' => $adminUser ? [
                    'id'                     => $adminUser->uuid,
                    'uuid'                   => $adminUser->uuid,
                    'name'                   => $adminUser->name,
                    'username'               => $adminUser->username,
                    'email'                  => $adminUser->email,
                    'phone'                  => $adminUser->phone,
                    'city'                   => $adminUser->city,
                    'designation'            => $adminUser->designation,
                    'address'                => $adminUser->address,
                    'bio'                    => $adminUser->bio,
                    'role'                   => $adminUser->role, // super_admin, admin, team_member
                    'referral_code'          => $adminUser->referral_code,
                    'permissions'            => $adminUser->permissionList(),
                    'profile_image'          => $adminUser->profile_image,
                    'must_change_password'   => (bool) $adminUser->must_change_password,
                    'is_profile_complete'    => count($adminMissing) === 0,
                    'missing_profile_fields' => $adminMissing,
                    'presence'               => \App\Services\PresenceService::getAdminPresence($adminUser),
                    'unread_notifications_count' => \App\Models\AdminNotification::where('admin_id', $adminUser->id)->whereNull('read_at')->count(),
                ] : null,
            ],
            'csrf_token' => csrf_token(),
            'siteSettings' => fn () => \App\Models\SiteSetting::getPublicSettings(),
            'flash' => Inertia::always(function () use ($request) {
                $session = $request->hasSession() ? $request->session() : null;
                $success = $session ? ($session->get('success') ?? $session->get('status')) : null;
                $error   = $session ? $session->get('error') : null;
                $warning = $session ? $session->get('warning') : null;
                $info    = $session ? $session->get('info') : null;
                $loggedOutOtherDevice = $session ? $session->get('logged_out_other_device') : null;
                $actionUrl = $session ? ($session->get('action_url') ?? $session->get('document_upload_url')) : null;
                $documentUploadUrl = $session ? $session->get('document_upload_url') : null;

                // Fallback: check if flasher envelopes exist in session
                if ($session && $session->has('flasher::envelopes')) {
                    try {
                        $rawEnvelopes = $session->get('flasher::envelopes', []);
                        if (is_array($rawEnvelopes)) {
                            foreach ($rawEnvelopes as $raw) {
                                $env = null;
                                if ($raw instanceof \Flasher\Prime\Notification\Envelope) {
                                    $env = $raw;
                                } elseif (is_string($raw)) {
                                    $env = @unserialize($raw);
                                }
                                if ($env instanceof \Flasher\Prime\Notification\Envelope) {
                                    $t = $env->getType();
                                    $m = $env->getMessage();
                                    if ($t === 'success' && empty($success)) $success = $m;
                                    elseif ($t === 'error' && empty($error)) $error = $m;
                                    elseif ($t === 'warning' && empty($warning)) $warning = $m;
                                    elseif ($t === 'info' && empty($info)) $info = $m;
                                }
                            }
                        }
                        $session->forget('flasher::envelopes');
                    } catch (\Throwable $e) {
                        // ignore gracefully
                    }
                }

                return [
                    'success' => $success,
                    'error'   => $error,
                    'warning' => $warning,
                    'info'    => $info,
                    'logged_out_other_device' => $loggedOutOtherDevice,
                    'action_url'              => $actionUrl,
                    'document_upload_url'     => $documentUploadUrl,
                    'bulk_upload_result'      => $session ? $session->get('bulk_upload_result') : null,
                    '_key'    => ($success || $error || $warning || $info || $loggedOutOtherDevice) ? uniqid('flash_', true) : null,
                ];
            }),
            'messages' => Inertia::always(function () use ($request) {
                return ['envelopes' => []];
            }),
        ]);
    }
}

