<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\EmailLog;
use App\Models\Interview;
use App\Models\JobApplication;
use App\Models\JobPost;
use App\Models\SystemErrorLog;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Throwable;

class AuditLogService
{
    /**
     * Record an audit action ("Kisne kya kiya").
     */
    public static function log(
        string $action,
        string $description,
        array $details = [],
        ?string $module = null,
        ?Model $entity = null,
        string $status = 'success',
        $actor = null,
        ?Request $request = null
    ): ?AuditLog {
        try {
            $req = $request ?: (function_exists('request') ? request() : null);
            $actorData = self::resolveActor($actor, $req);
            $isAdminRoute = $req && ($req->is('admin*') || $req->is('api/admin*'));

            // Safety rule: On candidate website routes (non-admin), if an Admin is logged in,
            // log as Guest so admin browsing on candidate pages is never recorded as Admin activity.
            // But if actor is Candidate (from Mobile App or Web), DO NOT degrade them!
            if ($req && !$isAdminRoute && in_array($actorData['type'] ?? '', ['super_admin', 'admin', 'team_member', 'staff', 'system'], true)) {
                $ip = $req->ip() ?: 'Unknown IP';
                $actorData = [
                    'type'  => 'guest',
                    'id'    => null,
                    'name'  => "Guest ({$ip})",
                    'email' => null,
                ];
            }

            // Determine module automatically if omitted
            if (empty($module)) {
                $module = self::guessModule($action, $entity);
            }

            // Determine entity info
            $entityType = null;
            $entityId = null;
            if ($entity) {
                $entityType = class_basename($entity);
                $entityId = (string) ($entity->uuid ?? $entity->id ?? null);
            }

            // Determine platform (web or app)
            $platform = $details['platform'] ?? 'web';
            if (!isset($details['platform']) && $req) {
                $platformHeader = strtolower($req->header('X-Platform', ''));
                if ($platformHeader === 'app' || $req->is('api/*')) {
                    $platform = 'app';
                }
            }
            $details['platform'] = $platform;

            // Capture human-readable device name for candidate & visitor activity
            if (empty($details['device_name']) || $details['device_name'] === 'Flutter App') {
                $details['device_name'] = self::resolveDeviceName($req, $details, $platform);
            }

            // Capture location (area / city / state) & lat/lng coordinates
            if (empty($details['latitude']) && empty($details['longitude'])) {
                $reqLat = $req?->input('latitude') ?? $req?->header('X-User-Latitude');
                $reqLng = $req?->input('longitude') ?? $req?->header('X-User-Longitude');
                if (is_numeric($reqLat) && is_numeric($reqLng)) {
                    $details['latitude'] = (float) $reqLat;
                    $details['longitude'] = (float) $reqLng;
                } elseif (!empty($actorData['id']) && ($actorData['type'] ?? '') === 'candidate') {
                    $candUser = $actor instanceof \App\Models\User ? $actor : User::find($actorData['id']);
                    if ($candUser) {
                        $candLat = $candUser->latitude ?? $candUser->web_latitude ?? $candUser->app_latitude;
                        $candLng = $candUser->longitude ?? $candUser->web_longitude ?? $candUser->app_longitude;
                        if ($candLat && $candLng) {
                            $details['latitude'] = (float) $candLat;
                            $details['longitude'] = (float) $candLng;
                        }
                        if (empty($details['area']) && !empty($candUser->area)) {
                            $details['area'] = $candUser->area;
                        }
                        if (empty($details['city']) && !empty($candUser->city)) {
                            $details['city'] = $candUser->city;
                        }
                    }
                }
            }

            if (empty($details['location'])) {
                $loc = self::resolveLocation($req, $actorData, $details);
                if ($loc) {
                    $details['location'] = $loc;
                }
            }

            $audit = AuditLog::create([
                'actor_type'  => $actorData['type'],
                'actor_id'    => $actorData['id'],
                'actor_name'  => $actorData['name'],
                'actor_email' => $actorData['email'],
                'action'      => $action,
                'module'      => $module,
                'entity_type' => $entityType,
                'entity_id'   => $entityId,
                'description' => $description,
                'details'     => $details,
                'status'      => $status,
                'ip_address'  => $req ? $req->ip() : null,
                'user_agent'  => $req ? substr($req->userAgent() ?? '', 0, 500) : null,
                'platform'    => $platform,
            ]);

            return $audit;
        } catch (Throwable $e) {
            Log::warning("AuditLogService::log failed: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Record an incomplete or abandoned process ("Kisne konsi process aadhi ki").
     */
    public static function logIncomplete(
        string $action,
        string $description,
        array $details = [],
        ?string $module = null,
        ?Model $entity = null,
        $actor = null
    ): ?AuditLog {
        return self::log(
            $action,
            $description,
            $details,
            $module,
            $entity,
            'incomplete',
            $actor
        );
    }

    /**
     * Record an unhandled exception / error in the system ("kisi ko error aaye to error logs bane").
     */
    public static function logException(Throwable $e, ?Request $request = null): ?SystemErrorLog
    {
        try {
            $req = $request ?: (function_exists('request') ? request() : null);
            $actorData = self::resolveActor();

            $statusCode = 500;
            if (method_exists($e, 'getStatusCode')) {
                $statusCode = $e->getStatusCode();
            } elseif (property_exists($e, 'status')) {
                $statusCode = $e->status;
            }

            // Sanitize sensitive request parameters
            $requestData = [];
            if ($req) {
                try {
                    $requestData = $req->except(['password', 'password_confirmation', '_token', 'auth_token', 'token']);
                } catch (Throwable $ignore) {}
            }

            $errorLog = SystemErrorLog::create([
                'message'         => substr($e->getMessage() ?: 'Unhandled Exception', 0, 5000),
                'exception_class' => get_class($e),
                'file'            => $e->getFile(),
                'line'            => $e->getLine(),
                'trace'           => substr($e->getTraceAsString(), 0, 25000),
                'status_code'     => $statusCode ?: 500,
                'url'             => $req ? $req->fullUrl() : null,
                'method'          => $req ? $req->method() : null,
                'actor_type'      => $actorData['type'],
                'actor_id'        => $actorData['id'],
                'actor_name'      => $actorData['name'],
                'ip_address'      => $req ? $req->ip() : null,
                'user_agent'      => $req ? substr($req->userAgent() ?? '', 0, 500) : null,
                'request_data'    => $requestData,
            ]);

            return $errorLog;
        } catch (Throwable $err) {
            // Failsafe: avoid infinite exception loops
            Log::error("AuditLogService::logException failed: " . $err->getMessage());
            return null;
        }
    }

    /**
     * Resolve the current actor (Admin, Candidate, or System).
     */
    public static function resolveActor($actor = null, ?Request $request = null): array
    {
        if ($actor) {
            if ($actor instanceof \App\Models\Admin) {
                return [
                    'type'  => $actor->role ?: 'admin',
                    'id'    => $actor->id,
                    'name'  => $actor->name,
                    'email' => $actor->email,
                    'city'  => null,
                ];
            }
            if ($actor instanceof \App\Models\User) {
                return [
                    'type'  => 'candidate',
                    'id'    => $actor->id,
                    'name'  => $actor->full_name ?: $actor->name ?: 'Candidate',
                    'email' => $actor->email ?: $actor->phone,
                    'city'  => $actor->city ?: null,
                    'state' => $actor->state ?: null,
                ];
            }
        }

        $req = $request ?: (function_exists('request') ? request() : null);
        $isAdminRoute = $req && ($req->is('admin*') || $req->is('api/admin*'));

        // 1. If on Admin panel routes, resolve admin guard
        if ($isAdminRoute && Auth::guard('admin')->check()) {
            $admin = Auth::guard('admin')->user();
            return [
                'type'  => $admin->role ?: 'admin',
                'id'    => $admin->id,
                'name'  => $admin->name,
                'email' => $admin->email,
                'city'  => null,
            ];
        }

        // 2. Candidate guards (web session, sanctum API guard, request user, or bearer token)
        if (Auth::guard('web')->check()) {
            $user = Auth::guard('web')->user();
            return [
                'type'  => 'candidate',
                'id'    => $user->id,
                'name'  => $user->full_name ?: $user->name ?: 'Candidate',
                'email' => $user->email ?: $user->phone,
                'city'  => $user->city ?: null,
                'state' => $user->state ?: null,
            ];
        }

        if (Auth::guard('sanctum')->check()) {
            $user = Auth::guard('sanctum')->user();
            if ($user instanceof \App\Models\User) {
                return [
                    'type'  => 'candidate',
                    'id'    => $user->id,
                    'name'  => $user->full_name ?: $user->name ?: 'Candidate',
                    'email' => $user->email ?: $user->phone,
                    'city'  => $user->city ?: null,
                    'state' => $user->state ?: null,
                ];
            }
        }

        if ($req && $req->user() && $req->user() instanceof \App\Models\User) {
            $user = $req->user();
            return [
                'type'  => 'candidate',
                'id'    => $user->id,
                'name'  => $user->full_name ?: $user->name ?: 'Candidate',
                'email' => $user->email ?: $user->phone,
                'city'  => $user->city ?: null,
                'state' => $user->state ?: null,
            ];
        }

        // Direct Sanctum Bearer token check (crucial for API routes that run outside auth:sanctum middleware)
        if ($req && $req->bearerToken()) {
            try {
                $tokenModel = \Laravel\Sanctum\PersonalAccessToken::findToken($req->bearerToken());
                if ($tokenModel && $tokenModel->tokenable instanceof \App\Models\User) {
                    $user = $tokenModel->tokenable;
                    return [
                        'type'  => 'candidate',
                        'id'    => $user->id,
                        'name'  => $user->full_name ?: $user->name ?: 'Candidate',
                        'email' => $user->email ?: $user->phone,
                        'city'  => $user->city ?: null,
                        'state' => $user->state ?: null,
                    ];
                }
            } catch (\Throwable $e) {}
        }

        // 3. Candidate website or unauthenticated mobile app request
        // Even if admin session cookie exists in browser, treat as Guest on candidate portal routes.
        if ($req && !$isAdminRoute) {
            $ip = $req->ip() ?: 'Unknown IP';
            return [
                'type'  => 'guest',
                'id'    => null,
                'name'  => "Guest ({$ip})",
                'email' => null,
                'city'  => null,
            ];
        }

        // 4. Admin fallback when in admin route or console
        if (Auth::guard('admin')->check()) {
            $admin = Auth::guard('admin')->user();
            return [
                'type'  => $admin->role ?: 'admin',
                'id'    => $admin->id,
                'name'  => $admin->name,
                'email' => $admin->email,
                'city'  => null,
            ];
        }

        return [
            'type'  => 'system',
            'id'    => null,
            'name'  => 'System Automator',
            'email' => null,
            'city'  => null,
        ];
    }

    /**
     * Record a page visit ("kha kha visit kiya") for candidate or guest visitor.
     */
    public static function logPageView(string $pageTitle, ?string $url = null, array $extra = [], $actor = null): ?AuditLog
    {
        try {
            $req = function_exists('request') ? request() : null;
            if (!$req || (app()->runningInConsole() && empty($req->server('REQUEST_URI')) && empty($req->server('REQUEST_METHOD')))) {
                return null;
            }

            $path = $req->path();
            if (
                $req->header('X-Inertia-Partial-Data') ||
                str_starts_with($path, 'build/') ||
                str_starts_with($path, 'storage/') ||
                str_starts_with($path, '_') ||
                str_contains($path, 'session-check') ||
                str_contains($path, 'unread-count') ||
                str_contains($path, 'set-offline') ||
                str_contains($path, 'notifications-sync') ||
                str_contains($path, 'notifications/live-sync') ||
                str_contains($path, 'live-presence') ||
                $path === 'up'
            ) {
                return null;
            }

            $actorData = self::resolveActor($actor, $req);
            $isAdminRoute = $req->is('admin*') || $req->is('api/admin*');
            $ip = $req->ip() ?: '127.0.0.1';

            // On candidate portal, if actor is an Admin/SuperAdmin, treat as Guest so admin browsing is never logged as Admin
            // But if actor is Candidate (from Mobile App or Web), PRESERVE THEM!
            if (!$isAdminRoute && in_array($actorData['type'] ?? '', ['super_admin', 'admin', 'team_member', 'staff', 'system'], true)) {
                $actorData = [
                    'type'  => 'guest',
                    'id'    => null,
                    'name'  => "Guest ({$ip})",
                    'email' => null,
                ];
            }
            $pageUrl = $url ?: $req->fullUrl();

            // Detect platform (Web or Mobile App)
            $platform = 'web';
            $platformHeader = strtolower($req->header('X-Platform', ''));
            if ($platformHeader === 'app' || $req->is('api/*') || ($extra['platform'] ?? '') === 'app') {
                $platform = 'app';
            }

            // Use explicit screen path for mobile app page views (instead of `/api/activity/track`)
            $cleanPath = '/' . ltrim($path, '/');
            if ($platform === 'app' && !empty($extra['path'])) {
                $cleanPath = '/' . ltrim((string) $extra['path'], '/');
            } elseif ($platform === 'app' && !empty($url)) {
                $parsedPath = parse_url($url, PHP_URL_PATH);
                if (!empty($parsedPath)) {
                    $cleanPath = '/' . ltrim((string) $parsedPath, '/');
                }
            }

            // Anti-spam throttling: 5s per screen for Mobile App navigation, 120s for Web
            $throttleSeconds = $platform === 'app' ? 5 : 120;
            $cacheKey = 'audit_page_view_' . md5(($actorData['id'] ?? $ip) . '_' . $cleanPath);
            if (\Illuminate\Support\Facades\Cache::has($cacheKey)) {
                return null;
            }
            \Illuminate\Support\Facades\Cache::put($cacheKey, 1, now()->addSeconds($throttleSeconds));

            $platformTag = $platform === 'app' ? 'Mobile App' : ($isAdminRoute ? 'Admin Panel' : 'Website');
            $actorLabel = match ($actorData['type']) {
                'guest'       => "Guest Visitor ({$ip})",
                'candidate'   => "Candidate {$actorData['name']}",
                'super_admin', 'admin', 'team_member', 'staff' => "Admin {$actorData['name']}",
                default       => $actorData['name'],
            };

            $filterBits = [];
            if (!empty($extra['search'])) {
                $filterBits[] = 'Search: "' . $extra['search'] . '"';
            }
            if (!empty($extra['category'])) {
                $filterBits[] = 'Category: ' . $extra['category'];
            }
            if (!empty($extra['location'])) {
                $filterBits[] = 'Location: ' . $extra['location'];
            }
            $contextSuffix = !empty($filterBits) ? ' (' . implode(', ', $filterBits) . ')' : '';

            $actionSummary = "Opened {$pageTitle} ({$cleanPath}){$contextSuffix}";
            $description = "{$actorLabel} visited {$pageTitle} ({$cleanPath}) on {$platformTag}{$contextSuffix}";

            $details = array_merge([
                'page'           => $pageTitle,
                'page_name'      => $pageTitle,
                'path'           => $cleanPath,
                'url'            => $pageUrl,
                'action_summary' => $actionSummary,
                'platform'       => $platform,
                'ip'             => $ip,
                'user_agent'     => substr($req->userAgent() ?? '', 0, 500),
            ], $extra);

            return self::log(
                action: 'page_view',
                description: $description,
                details: $details,
                module: 'navigation',
                entity: null,
                status: 'success',
                actor: $actor ?: ($actorData['id'] ? \App\Models\User::find($actorData['id']) : null),
                request: $req
            );
        } catch (Throwable $e) {
            Log::warning("AuditLogService::logPageView failed: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Record a job post detail view ("kya dekha") for candidate or guest.
     */
    public static function logJobView(JobPost $job, array $extra = [], $actor = null): ?AuditLog
    {
        try {
            $req = function_exists('request') ? request() : null;
            $actorData = self::resolveActor($actor, $req);
            $isAdminRoute = $req && ($req->is('admin*') || $req->is('api/admin*'));
            $ip = $req ? $req->ip() : '127.0.0.1';

            // On candidate portal, if actor is Admin/SuperAdmin, treat as Guest (never Admin/SuperAdmin)
            // But if actor is Candidate (from Mobile App or Web), PRESERVE THEM!
            if ($req && !$isAdminRoute && in_array($actorData['type'] ?? '', ['super_admin', 'admin', 'team_member', 'staff', 'system'], true)) {
                $actorData = [
                    'type'  => 'guest',
                    'id'    => null,
                    'name'  => "Guest ({$ip})",
                    'email' => null,
                ];
            }

            // Detect platform
            $platform = 'web';
            if ($req) {
                $platformHeader = strtolower($req->header('X-Platform', ''));
                if ($platformHeader === 'app' || $req->is('api/*') || ($extra['platform'] ?? '') === 'app') {
                    $platform = 'app';
                }
            }

            // Anti-spam throttling: 45 seconds per actor & job
            $cacheKey = 'audit_job_view_' . md5(($actorData['id'] ?? $ip) . '_' . $job->id);
            if (\Illuminate\Support\Facades\Cache::has($cacheKey)) {
                return null;
            }
            \Illuminate\Support\Facades\Cache::put($cacheKey, 1, now()->addSeconds(45));

            $platformTag = $platform === 'app' ? 'Mobile App' : 'Website';
            $actorLabel = match ($actorData['type']) {
                'guest'       => "Guest Visitor ({$ip})",
                'candidate'   => "Candidate {$actorData['name']}",
                'super_admin', 'admin', 'team_member', 'staff' => "Admin {$actorData['name']}",
                default       => $actorData['name'],
            };

            $salary = $job->formatted_salary ?: ($job->min_salary ? "₹" . number_format($job->min_salary) . ($job->max_salary ? " - ₹" . number_format($job->max_salary) : "") : 'Not disclosed');
            $location = $job->location ?: 'Jaipur';

            $description = "{$actorLabel} viewed job opening '{$job->title}' at {$job->company} on {$platformTag}";

            $details = array_merge([
                'job_id'         => $job->id,
                'job_uuid'       => $job->uuid,
                'title'          => $job->title,
                'company'        => $job->company,
                'location'       => $location,
                'salary'         => $salary,
                'qualifications' => $job->qualifications,
                'experience'     => $job->experience ?: ($job->min_experience ? "{$job->min_experience}-{$job->max_experience} yrs" : 'Any'),
                'platform'       => $platform,
                'ip'             => $ip,
                'user_agent'     => $req ? substr($req->userAgent() ?? '', 0, 500) : '',
            ], $extra);

            return self::log(
                action: 'job_view',
                description: $description,
                details: $details,
                module: 'jobs',
                entity: $job,
                status: 'success',
                actor: $actor ?: ($actorData['id'] ? \App\Models\User::find($actorData['id']) : null),
                request: $req
            );
        } catch (Throwable $e) {
            Log::warning("AuditLogService::logJobView failed: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Guess module from action name or entity.
     */
    protected static function guessModule(string $action, ?Model $entity): string
    {
        if ($entity) {
            $class = strtolower(class_basename($entity));
            if (str_contains($class, 'jobapplication') || str_contains($class, 'application')) return 'applications';
            if (str_contains($class, 'jobpost') || str_contains($class, 'job')) return 'jobs';
            if (str_contains($class, 'user') || str_contains($class, 'candidate')) return 'users';
            if (str_contains($class, 'interview')) return 'interviews';
            if (str_contains($class, 'admin') || str_contains($class, 'staff')) return 'team';
            if (str_contains($class, 'company')) return 'companies';
        }

        $a = strtolower($action);
        if (str_contains($a, 'job')) return 'jobs';
        if (str_contains($a, 'application') || str_contains($a, 'apply') || str_contains($a, 'offer')) return 'applications';
        if (str_contains($a, 'interview')) return 'interviews';
        if (str_contains($a, 'user') || str_contains($a, 'candidate') || str_contains($a, 'profile') || str_contains($a, 'resume')) return 'users';
        if (str_contains($a, 'team') || str_contains($a, 'staff') || str_contains($a, 'admin')) return 'team';
        if (str_contains($a, 'login') || str_contains($a, 'auth') || str_contains($a, 'logout') || str_contains($a, 'otp')) return 'auth';

        return 'general';
    }

    /**
     * Query real-time incomplete / stalled processes across the platform.
     * ("Kisne konsi process aadhi ki")
     */
    public static function getIncompleteProcesses(int $limit = 50): array
    {
        $incomplete = [];

        // 0. Abandoned / Incomplete Job Applications (clicked Apply, did not finish submitting)
        try {
            $abandonedLogs = AuditLog::query()
                ->where('status', 'incomplete')
                ->whereIn('action', ['job_apply_abandoned', 'job_apply_step', 'job_apply_started'])
                ->latest('updated_at')
                ->limit(40)
                ->get();

            $seenApplyKeys = [];
            foreach ($abandonedLogs as $log) {
                $details = is_array($log->details) ? $log->details : [];
                if (!empty($details['completed'])) {
                    continue;
                }

                $jobUuid = (string) ($details['job_uuid'] ?? $log->entity_id ?? '');
                $jobId = $details['job_id'] ?? null;
                $actorId = $log->actor_id;
                $dedupeKey = ($actorId ?: $log->ip_address) . '_' . ($jobUuid ?: $log->id);
                if (isset($seenApplyKeys[$dedupeKey])) {
                    continue;
                }
                $seenApplyKeys[$dedupeKey] = true;

                // Skip if candidate subsequently completed applying for this job
                if ($actorId && ($jobUuid !== '' || $jobId)) {
                    $alreadyApplied = JobApplication::query()
                        ->where('candidate_id', $actorId)
                        ->where(function ($q) use ($jobUuid, $jobId) {
                            if ($jobUuid !== '') {
                                $q->where('job_uuid', $jobUuid);
                            }
                            if ($jobId) {
                                $q->orWhere('job_id', $jobId);
                            }
                        })
                        ->exists();
                    if ($alreadyApplied) {
                        continue;
                    }
                }

                $cand = $actorId ? User::find($actorId) : null;
                $candName = $cand?->full_name ?: $log->actor_name ?: 'Candidate';
                $jobTitle = $details['job_title'] ?? 'Job Opening';
                $company = $details['company'] ?? 'Employer';
                $step = (int) ($details['last_step'] ?? $details['step'] ?? 1);
                $stepName = $details['last_step_name'] ?? $details['step_name'] ?? "Step {$step}";
                $isAbandoned = ($log->action === 'job_apply_abandoned') || !empty($details['abandoned']);

                $incomplete[] = [
                    'id'             => 'apply-incomplete-' . $log->id,
                    'type'           => 'job_apply_incomplete',
                    'category'       => 'Abandoned Job Application',
                    'severity'       => $isAbandoned ? 'danger' : 'warning',
                    'title'          => "{$candName} - Left Apply Incomplete: {$jobTitle}",
                    'description'    => $log->description ?: "Clicked Apply on '{$jobTitle}' ({$company}) but did not complete submitting.",
                    'stalled_reason' => "Stopped at Step {$step} of 4 ({$stepName})" . (!empty($details['time_spent_seconds']) ? " • {$details['time_spent_seconds']}s" : ''),
                    'actor_name'     => $candName,
                    'actor_email'    => $cand?->email ?: $log->actor_email,
                    'actor_phone'    => $cand?->phone,
                    'platform'       => $log->platform ?: 'app',
                    'created_at'     => $log->updated_at ? $log->updated_at->format('d M Y, h:i A') : 'N/A',
                    'time_ago'       => $log->updated_at ? $log->updated_at->diffForHumans() : 'Recently',
                    'action_url'     => url('/admin/jobs'),
                ];
            }
        } catch (Throwable $e) {}

        // 1. Candidates who registered but have incomplete profiles (no resume, missing title/city, etc.)
        try {
            $incompleteCandidates = User::query()
                ->where(function ($q) {
                    $q->whereNull('city')
                      ->orWhereNull('phone')
                      ->orWhere('is_profile_complete', false);
                })
                ->latest()
                ->limit(20)
                ->get();

            foreach ($incompleteCandidates as $user) {
                $missing = [];
                if (empty($user->email)) $missing[] = 'Email missing';
                if (empty($user->city)) $missing[] = 'City / Location missing';
                if (empty($user->job_title)) $missing[] = 'Target Designation missing';
                if (empty($user->total_experience_years)) $missing[] = 'Experience details missing';

                $incomplete[] = [
                    'id'             => 'user-' . $user->id,
                    'type'           => 'candidate_profile_incomplete',
                    'category'       => 'Candidate Profile',
                    'severity'       => count($missing) >= 2 ? 'warning' : 'info',
                    'title'          => ($user->name ?: 'Candidate #' . $user->id) . ' - Profile Half Filled',
                    'description'    => 'Candidate registered via ' . strtoupper($user->registered_from ?: 'web') . ' but stopped without completing profile.',
                    'stalled_reason' => implode(', ', $missing),
                    'actor_name'     => $user->name ?: 'Candidate #' . $user->id,
                    'actor_email'    => $user->email,
                    'actor_phone'    => $user->phone,
                    'platform'       => $user->registered_from ?: 'web',
                    'created_at'     => $user->created_at ? $user->created_at->format('d M Y, h:i A') : 'N/A',
                    'time_ago'       => $user->created_at ? $user->created_at->diffForHumans() : 'Recently',
                    'action_url'     => url('/admin/users'),
                ];
            }
        } catch (Throwable $e) {}

        // 2. Job Applications stalled in review/calling without final decision for > 48 hours
        try {
            $stalledApplications = JobApplication::query()
                ->whereIn('status', ['pending', 'under_review', 'calling_in_progress', 'shortlisted'])
                ->where('created_at', '<', now()->subHours(48))
                ->latest('updated_at')
                ->limit(20)
                ->get();

            foreach ($stalledApplications as $app) {
                $incomplete[] = [
                    'id'             => 'app-' . $app->id,
                    'type'           => 'application_stalled',
                    'category'       => 'Job Application',
                    'severity'       => 'warning',
                    'title'          => ($app->candidate_name ?: 'Applicant') . ' - Application Stalled (' . ucwords(str_replace('_', ' ', $app->status)) . ')',
                    'description'    => 'Application has been in "' . $app->status . '" status for more than 48 hours without recruiter movement.',
                    'stalled_reason' => 'Pending admin/calling team review or next round interview schedule.',
                    'actor_name'     => $app->candidate_name ?: 'Applicant #' . $app->id,
                    'actor_email'    => $app->candidate_email,
                    'actor_phone'    => $app->candidate_phone,
                    'platform'       => 'web',
                    'created_at'     => $app->created_at ? $app->created_at->format('d M Y, h:i A') : 'N/A',
                    'time_ago'       => $app->updated_at ? $app->updated_at->diffForHumans() : 'N/A',
                    'action_url'     => url('/admin/applications'),
                ];
            }
        } catch (Throwable $e) {}

        // 3. Past Interviews that still have status 'scheduled' without outcome / remarks
        try {
            $stalledInterviews = Interview::query()
                ->where('status', 'scheduled')
                ->where('interview_date', '<', now()->startOfDay())
                ->latest('interview_date')
                ->limit(15)
                ->get();

            foreach ($stalledInterviews as $interview) {
                $incomplete[] = [
                    'id'             => 'interview-' . $interview->id,
                    'type'           => 'interview_pending_outcome',
                    'category'       => 'Interview',
                    'severity'       => 'danger',
                    'title'          => ($interview->candidate_name ?: 'Candidate') . ' - Interview Date Passed Without Result',
                    'description'    => 'Interview was scheduled on ' . ($interview->interview_date ? $interview->interview_date->format('d M Y') : 'past date') . ' but status has not been marked as Conducted/Selected/Rejected/No-Show.',
                    'stalled_reason' => 'Interviewer remarks or outcome missing.',
                    'actor_name'     => $interview->interviewer ?: 'Recruiter',
                    'actor_email'    => null,
                    'actor_phone'    => $interview->candidate_phone,
                    'platform'       => 'web',
                    'created_at'     => $interview->created_at ? $interview->created_at->format('d M Y, h:i A') : 'N/A',
                    'time_ago'       => $interview->interview_date ? $interview->interview_date->diffForHumans() : 'Past date',
                    'action_url'     => url('/admin/interviews'),
                ];
            }
        } catch (Throwable $e) {}

        // 4. Job Posts in 'draft' or 'pending' approval
        try {
            $pendingJobs = JobPost::query()
                ->whereIn('status', ['pending', 'draft', 'hold'])
                ->latest()
                ->limit(10)
                ->get();

            foreach ($pendingJobs as $job) {
                $incomplete[] = [
                    'id'             => 'job-' . $job->id,
                    'type'           => 'job_pending_approval',
                    'category'       => 'Job Post',
                    'severity'       => 'info',
                    'title'          => $job->title . ' (' . ($job->company ?? 'ATS') . ') - Pending Moderation',
                    'description'    => 'Job was drafted/submitted but is currently on ' . $job->status . ' and not visible to candidates.',
                    'stalled_reason' => 'Awaiting admin verification / activation.',
                    'actor_name'     => $job->creator?->name ?? 'Admin',
                    'actor_email'    => null,
                    'actor_phone'    => null,
                    'platform'       => 'web',
                    'created_at'     => $job->created_at ? $job->created_at->format('d M Y, h:i A') : 'N/A',
                    'time_ago'       => $job->created_at ? $job->created_at->diffForHumans() : 'Recently',
                    'action_url'     => url('/admin/jobs'),
                ];
            }
        } catch (Throwable $e) {}

        return array_slice($incomplete, 0, $limit);
    }

    /**
     * Translate a raw SystemErrorLog record into human-understandable plain-language details.
     */
    public static function explainSystemError(SystemErrorLog $err): array
    {
        $msg = (string) ($err->message ?? '');
        $cls = (string) ($err->exception_class ?? '');
        $file = (string) ($err->file ?? '');
        $line = $err->line ? ':' . $err->line : '';
        $shortLoc = $file
            ? preg_replace('#^.*?/(app|routes|resources|config|database|vendor)/#', '$1/', str_replace('\\', '/', $file)) . $line
            : 'Unknown location';

        $code = (int) ($err->status_code ?? 500);
        $title = 'Application / Server Error';
        $explanation = 'System request run karte waqt ek unexpected error aaya.';
        $fix = 'Affected URL aur code file check karein; agar bar-bar aaye to developer ko stack trace share karein.';
        $severity = $code >= 500 ? 'critical' : 'warning';

        if (stripos($msg, 'SMTP') !== false || stripos($msg, 'Connection could not be established') !== false || stripos($msg, 'Authentication failed') !== false || stripos($cls, 'Mailer') !== false || stripos($cls, 'TransportException') !== false) {
            $title = 'Email Server (SMTP) Failure';
            $explanation = 'Email bhejte waqt mail server connect ya authenticate nahi ho paya.';
            $fix = '.env me MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD verify karein.';
            $severity = 'critical';
        } elseif ($cls === 'ClientJavaScriptError' || stripos($msg, '[Frontend JS Error]') !== false) {
            $title = 'Browser / Frontend JavaScript Crash';
            $explanation = 'User ke browser (React/UI) me script run karte waqt runtime error aaya.';
            $fix = 'Affected page URL aur browser console error check karein.';
            $severity = 'warning';
        } elseif (stripos($cls, 'ReflectionException') !== false || stripos($msg, 'Class "') !== false && stripos($msg, 'does not exist') !== false || stripos($msg, 'not found') !== false) {
            $title = 'Missing Class / Controller Reference';
            $explanation = 'Code ne ek aisi class ya controller import/call ki jo us path par exist nahi karti.';
            $fix = 'Route ya file ka namespace/use import check karein.';
            $severity = 'critical';
        } elseif (stripos($cls, 'QueryException') !== false || stripos($cls, 'PDOException') !== false || stripos($msg, 'SQLSTATE') !== false) {
            $title = 'Database Query Error (SQL)';
            $explanation = 'Database read/write karte waqt table, column ya SQL syntax issue aaya.';
            $fix = 'Pending migrations run hui hain ya nahi (`php artisan migrate`) aur column names check karein.';
            $severity = 'critical';
        } elseif (stripos($cls, 'NotFoundHttpException') !== false || $code === 404) {
            $title = 'Page / API Endpoint Not Found (404)';
            $explanation = 'Kisi ne aisa URL ya API path open kiya jo system me registered nahi hai.';
            $fix = 'Link ya route spelling verify karein.';
            $severity = 'info';
        } elseif (stripos($cls, 'MethodNotAllowedHttpException') !== false || $code === 405) {
            $title = 'Wrong Request Method (405)';
            $explanation = 'Endpoint par galat HTTP method (jaise POST ki jagah GET) bheja gaya.';
            $fix = 'Frontend form/button request method check karein.';
            $severity = 'warning';
        } elseif (stripos($cls, 'TokenMismatchException') !== false || $code === 419) {
            $title = 'Session / Page Expired (419 CSRF)';
            $explanation = 'User ka form page kaafi der khula raha jisse security token expire ho gaya.';
            $fix = 'User ko page refresh karke dubara submit karna hoga.';
            $severity = 'info';
        } elseif (stripos($cls, 'AuthenticationException') !== false || stripos($cls, 'AuthorizationException') !== false || $code === 401 || $code === 403) {
            $title = 'Login / Permission Denied (' . ($code ?: 403) . ')';
            $explanation = 'Bina login ya bina required role permission ke protected page/action access hua.';
            $fix = 'Admin Permissions matrix me user ke rights check karein.';
            $severity = 'warning';
        } elseif (stripos($msg, 'Attempt to read property') !== false || stripos($msg, 'on null') !== false || stripos($msg, 'Undefined array key') !== false || stripos($msg, 'Undefined variable') !== false) {
            $title = 'Missing Data / Null Field Error';
            $explanation = 'Code kisi empty/null record ya missing field ko read karne ki koshish kar raha tha.';
            $fix = 'Referenced data delete hua hoga ya null check missing hai.';
            $severity = 'critical';
        } elseif (stripos($cls, 'Console') !== false || stripos($msg, 'option does not exist') !== false) {
            $title = 'Backend Command / Artisan Error';
            $explanation = 'Server terminal / scheduler command galat flag ya argument ke saath run hui.';
            $fix = 'Artisan command syntax verify karein.';
            $severity = 'warning';
        }

        return [
            'friendly_title'    => $title,
            'plain_explanation' => $explanation,
            'suggested_fix'     => $fix,
            'short_location'    => $shortLoc,
            'severity'          => $severity,
        ];
    }

    /**
     * Build unified real-time Email Delivery Report (Sent, In-Process/Queued, Failed/Skipped)
     * combining `email_logs`, queue `jobs`, `failed_jobs`, and historical `MailService:` lines in `laravel.log`.
     */
    public static function getEmailDeliveryReport(int $limit = 150): array
    {
        $items = [];
        $dedupeKeys = [];

        // 1. Primary DB Table: email_logs
        try {
            if (Schema::hasTable('email_logs')) {
                $dbRows = EmailLog::with('user:id,uuid,full_name,phone')
                    ->latest('id')
                    ->limit($limit)
                    ->get();

                foreach ($dbRows as $row) {
                    $status = strtolower((string) ($row->status ?: 'sent'));
                    if (in_array($status, ['queued', 'pending', 'sending', 'processing', 'in_process'], true)) {
                        $status = 'in_process';
                    } elseif (in_array($status, ['failed', 'error', 'bounced'], true)) {
                        $status = 'failed';
                    } else {
                        $status = 'sent';
                    }

                    $ts = $row->sent_at ?: $row->created_at;
                    $key = strtolower(trim((string) $row->to)) . '|' . substr(strtolower(trim((string) $row->subject)), 0, 50) . '|' . ($ts ? $ts->format('Y-m-d H:i') : '');
                    $dedupeKeys[$key] = true;

                    $items[] = [
                        'id'              => 'db_' . $row->id,
                        'source'          => 'Database',
                        'recipient_email' => $row->to ?: 'N/A',
                        'recipient_name'  => $row->user?->full_name,
                        'from_email'      => $row->from ?: MailService::MAIN_EMAIL,
                        'subject'         => $row->subject ?: 'Email Notification',
                        'template'        => $row->body_html && str_starts_with($row->body_html, 'Template:') ? trim(substr($row->body_html, 9)) : null,
                        'status'          => $status,
                        'error_reason'    => $row->error_message,
                        'timestamp'       => $ts ? $ts->toIso8601String() : now()->toIso8601String(),
                        'time_display'    => $ts ? $ts->timezone(config('app.timezone', 'Asia/Kolkata'))->format('d M Y, h:i:s A') : 'N/A',
                    ];
                }
            }
        } catch (Throwable $e) {}

        // 2. Active Queue Jobs (In-Process / Pending Mail or Notification Jobs)
        try {
            if (Schema::hasTable('jobs')) {
                $queued = DB::table('jobs')->orderByDesc('id')->limit(50)->get();
                foreach ($queued as $job) {
                    $payload = json_decode((string) $job->payload, true) ?: [];
                    $displayName = (string) ($payload['displayName'] ?? 'QueuedJob');
                    if (stripos($displayName, 'Mail') === false && stripos($displayName, 'Email') === false && stripos($displayName, 'Notification') === false) {
                        continue;
                    }
                    $ts = Carbon::createFromTimestamp((int) $job->created_at, config('app.timezone', 'Asia/Kolkata'));
                    $items[] = [
                        'id'              => 'job_' . $job->id,
                        'source'          => 'Queue Job #' . $job->id,
                        'recipient_email' => 'Queued (' . class_basename($displayName) . ')',
                        'recipient_name'  => null,
                        'from_email'      => MailService::MAIN_EMAIL,
                        'subject'         => class_basename($displayName) . ' (Attempts: ' . ($job->attempts ?? 0) . ')',
                        'template'        => null,
                        'status'          => 'in_process',
                        'error_reason'    => null,
                        'timestamp'       => $ts->toIso8601String(),
                        'time_display'    => $ts->format('d M Y, h:i:s A'),
                    ];
                }
            }
        } catch (Throwable $e) {}

        // 3. Failed Queue Jobs
        try {
            if (Schema::hasTable('failed_jobs')) {
                $failed = DB::table('failed_jobs')->orderByDesc('id')->limit(50)->get();
                foreach ($failed as $fj) {
                    $payload = json_decode((string) $fj->payload, true) ?: [];
                    $displayName = (string) ($payload['displayName'] ?? 'FailedJob');
                    if (stripos($displayName, 'Mail') === false && stripos($displayName, 'Email') === false && stripos($displayName, 'Notification') === false) {
                        continue;
                    }
                    $ts = $fj->failed_at ? Carbon::parse($fj->failed_at, config('app.timezone', 'Asia/Kolkata')) : now();
                    $items[] = [
                        'id'              => 'fjob_' . $fj->id,
                        'source'          => 'Failed Queue #' . $fj->id,
                        'recipient_email' => 'Queue Recipient',
                        'recipient_name'  => null,
                        'from_email'      => MailService::MAIN_EMAIL,
                        'subject'         => class_basename($displayName),
                        'template'        => null,
                        'status'          => 'failed',
                        'error_reason'    => substr(trim(strtok((string) $fj->exception, "\n") ?: 'Queue failure'), 0, 260),
                        'timestamp'       => $ts->toIso8601String(),
                        'time_display'    => $ts->format('d M Y, h:i:s A'),
                    ];
                }
            }
        } catch (Throwable $e) {}

        // 4. Parse Historical MailService Lines from storage/logs/laravel.log
        try {
            $logPath = storage_path('logs/laravel.log');
            if (File::exists($logPath)) {
                $lines = [];
                $file = new \SplFileObject($logPath, 'r');
                $file->seek(PHP_INT_MAX);
                $totalLines = $file->key();
                $file->seek(max(0, $totalLines - 1500));
                while (!$file->eof()) {
                    $l = $file->fgets();
                    if ($l !== false && stripos($l, 'MailService:') !== false) {
                        $lines[] = $l;
                    }
                }

                $lines = array_reverse($lines);
                foreach ($lines as $idx => $line) {
                    if (count($items) >= $limit * 2) {
                        break;
                    }
                    if (!preg_match('/^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]\s+\w+\.([A-Z]+):\s+(.*)$/', trim($line), $m)) {
                        continue;
                    }
                    $rawTs = $m[1];
                    $msg = trim($m[3]);
                    $tz = config('app.timezone', 'Asia/Kolkata');
                    $ts = Carbon::parse($rawTs, $tz);

                    $status = 'sent';
                    $recipient = 'Unknown';
                    $from = MailService::MAIN_EMAIL;
                    $subject = 'System Email';
                    $template = null;
                    $errorReason = null;

                    if (preg_match('/MailService:\s+View email \[([^\]]+)\] sent to (.+?) from ([^\s|]+) \| Subject:\s*(.+)$/i', $msg, $pm)) {
                        $status = 'sent';
                        $template = trim($pm[1]);
                        $recipient = trim($pm[2], " \"[]");
                        $from = trim($pm[3]);
                        $subject = trim($pm[4]);
                    } elseif (preg_match('/MailService:\s+Raw HTML email sent to (.+?) from ([^\s|]+) \| Subject:\s*(.+)$/i', $msg, $pm)) {
                        $status = 'sent';
                        $recipient = trim($pm[1], " \"[]");
                        $from = trim($pm[2]);
                        $subject = trim($pm[3]);
                    } elseif (preg_match('/MailService:\s+Failed sending (?:view|raw HTML) email (?:\[([^\]]+)\] )?to (.+?) \| Error:\s*(.+)$/i', $msg, $pm)) {
                        $status = 'failed';
                        $template = !empty($pm[1]) ? trim($pm[1]) : null;
                        $recipient = trim($pm[2], " \"[]");
                        $errorReason = trim($pm[3]);
                        $subject = $template ? "Email ({$template})" : 'Email Send Failed';
                    } elseif (preg_match('/MailService:\s+Skipping email \[([^\]]+)\] because (.+)$/i', $msg, $pm)) {
                        $status = 'failed';
                        $template = trim($pm[1]);
                        $recipient = 'Skipped (SMTP Unavailable)';
                        $errorReason = trim($pm[2]);
                        $subject = "Skipped ({$template})";
                    } else {
                        continue;
                    }

                    $dedupeKey = strtolower($recipient) . '|' . substr(strtolower($subject), 0, 50) . '|' . $ts->format('Y-m-d H:i');
                    if (isset($dedupeKeys[$dedupeKey])) {
                        continue;
                    }
                    $dedupeKeys[$dedupeKey] = true;

                    $items[] = [
                        'id'              => 'srv_' . $idx . '_' . $ts->timestamp,
                        'source'          => 'Server Log',
                        'recipient_email' => $recipient,
                        'recipient_name'  => null,
                        'from_email'      => $from,
                        'subject'         => $subject,
                        'template'        => $template,
                        'status'          => $status,
                        'error_reason'    => $errorReason,
                        'timestamp'       => $ts->toIso8601String(),
                        'time_display'    => $ts->format('d M Y, h:i:s A'),
                    ];
                }
            }
        } catch (Throwable $e) {}

        usort($items, fn($a, $b) => strcmp($b['timestamp'], $a['timestamp']));
        $items = array_slice($items, 0, $limit);

        $sentCount = count(array_filter($items, fn($x) => $x['status'] === 'sent'));
        $inProcessCount = count(array_filter($items, fn($x) => $x['status'] === 'in_process'));
        $failedCount = count(array_filter($items, fn($x) => $x['status'] === 'failed'));

        return [
            'stats' => [
                'total'      => count($items),
                'sent'       => $sentCount,
                'in_process' => $inProcessCount,
                'failed'     => $failedCount,
            ],
            'emails' => $items,
        ];
    }

    /**
     * Read and parse the server `laravel.log` file with clear summaries.
     */
    public static function getServerLogDetails(int $maxLines = 500): array
    {
        $logPath = storage_path('logs/laravel.log');

        if (!File::exists($logPath)) {
            return [
                'exists'       => false,
                'file_path'    => $logPath,
                'file_size'    => '0 KB',
                'size_bytes'   => 0,
                'updated_at'   => 'N/A',
                'total_lines'  => 0,
                'counts'       => ['total' => 0, 'error' => 0, 'warning' => 0, 'info' => 0, 'mail_sent' => 0, 'mail_failed' => 0],
                'recent_logs'  => [],
                'raw_content'  => 'Log file does not exist yet.',
            ];
        }

        $size = File::size($logPath);
        $sizeFormatted = self::formatBytes($size);
        $lastModTs = File::lastModified($logPath);
        $tz = config('app.timezone', 'Asia/Kolkata');
        $updatedAt = Carbon::createFromTimestamp($lastModTs, $tz)->format('d M Y, h:i:s A')
            . ' (' . Carbon::createFromTimestamp($lastModTs, $tz)->diffForHumans() . ')';

        $lines = [];
        $file = new \SplFileObject($logPath, 'r');
        $file->seek(PHP_INT_MAX);
        $totalLines = $file->key();

        $startLine = max(0, $totalLines - $maxLines);
        $file->seek($startLine);

        while (!$file->eof()) {
            $line = $file->fgets();
            if ($line !== false && trim($line) !== '') {
                $lines[] = $line;
            }
        }

        $parsedLogs = [];
        $currentLog = null;

        foreach ($lines as $line) {
            if (preg_match('/^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]\s+\w+\.([A-Z]+):\s+(.*)$/', $line, $matches)) {
                if ($currentLog) {
                    $parsedLogs[] = $currentLog;
                }
                $msg = trim($matches[3]);
                $lvl = $matches[2];
                $cat = 'system';
                $summary = $msg;

                if (stripos($msg, 'MailService:') !== false) {
                    $cat = 'mail';
                    if (stripos($msg, 'sent to') !== false) {
                        $summary = preg_replace('/^MailService:\s*/i', 'Email Sent ✅ — ', $msg);
                    } elseif (stripos($msg, 'Failed') !== false || stripos($msg, 'Skipping') !== false) {
                        $summary = preg_replace('/^MailService:\s*/i', 'Email Failed ❌ — ', $msg);
                    }
                } elseif ($lvl === 'ERROR' || $lvl === 'CRITICAL' || $lvl === 'EMERGENCY') {
                    $cat = 'error';
                    $cleanMsg = preg_replace('/\s*\{"exception":.*$/s', '', $msg);
                    $summary = 'Server Error ❌ — ' . trim($cleanMsg);
                } elseif (stripos($msg, 'Log file cleared') !== false) {
                    $cat = 'system';
                    $summary = 'Log Maintenance — ' . $msg;
                }

                $currentLog = [
                    'timestamp'        => $matches[1],
                    'level'            => $lvl,
                    'category'         => $cat,
                    'friendly_summary' => $summary,
                    'message'          => $msg,
                    'stack'            => '',
                ];
            } elseif ($currentLog) {
                $currentLog['stack'] .= $line;
            }
        }

        if ($currentLog) {
            $parsedLogs[] = $currentLog;
        }

        $parsedLogs = array_reverse($parsedLogs);
        $counts = [
            'total'       => count($parsedLogs),
            'error'       => count(array_filter($parsedLogs, fn($e) => in_array($e['level'], ['ERROR', 'CRITICAL', 'EMERGENCY'], true))),
            'warning'     => count(array_filter($parsedLogs, fn($e) => $e['level'] === 'WARNING')),
            'info'        => count(array_filter($parsedLogs, fn($e) => $e['level'] === 'INFO')),
            'mail_sent'   => count(array_filter($parsedLogs, fn($e) => $e['category'] === 'mail' && str_contains($e['friendly_summary'], 'Sent'))),
            'mail_failed' => count(array_filter($parsedLogs, fn($e) => $e['category'] === 'mail' && str_contains($e['friendly_summary'], 'Failed'))),
        ];

        return [
            'exists'       => true,
            'file_path'    => $logPath,
            'file_size'    => $sizeFormatted,
            'size_bytes'   => $size,
            'updated_at'   => $updatedAt,
            'total_lines'  => $totalLines,
            'counts'       => $counts,
            'recent_logs'  => array_slice($parsedLogs, 0, 150),
            'raw_content'  => implode('', array_slice($lines, -100)),
        ];
    }

    /**
     * Format bytes to human readable format.
     */
    protected static function formatBytes($bytes, $precision = 2): string
    {
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];
        $bytes = max($bytes, 0);
        $pow = floor(($bytes ? log($bytes) : 0) / log(1024));
        $pow = min($pow, count($units) - 1);
        $bytes /= pow(1024, $pow);
        return round($bytes, $precision) . ' ' . $units[$pow];
    }

    /**
     * Resolve human-readable Device Name from Request headers, payload, or User-Agent.
     */
    public static function resolveDeviceName(?Request $req, array $details = [], ?string $platform = 'web'): string
    {
        // 1. Direct explicit detail (ignore legacy "Flutter App" placeholder)
        if (!empty($details['device_name']) && $details['device_name'] !== 'Flutter App') {
            return (string) $details['device_name'];
        }
        if (!empty($details['device_model'])) {
            return (string) $details['device_model'];
        }

        // 2. Request headers
        if ($req) {
            $headerBrand = trim((string) ($req->header('X-Device-Brand') ?: $req->header('X-Device-Manufacturer') ?: ''));
            $headerModel = trim((string) ($req->header('X-Device-Model') ?: $req->header('Device-Model') ?: $req->header('Sec-CH-UA-Model') ?: ''));
            $headerName  = trim((string) ($req->header('X-Device-Name') ?: $req->header('Device-Name') ?: $req->header('X-Device-Info') ?: ''));

            if ($headerName !== '' && $headerName !== 'Flutter App') {
                return $headerName;
            }
            if ($headerBrand !== '' && $headerModel !== '') {
                return stripos($headerModel, $headerBrand) !== false ? $headerModel : "{$headerBrand} {$headerModel}";
            }
            if ($headerModel !== '') {
                return $headerModel;
            }

            // 3. Request inputs / parameters
            $inputBrand = trim((string) ($req->input('device_brand') ?? $req->input('brand') ?? ''));
            $inputModel = trim((string) ($req->input('device_model') ?? $req->input('deviceModel') ?? $req->input('model') ?? ''));
            $inputName  = trim((string) ($req->input('device_name') ?? $req->input('deviceName') ?? ''));

            if ($inputName !== '' && $inputName !== 'Flutter App') {
                return $inputName;
            }
            if ($inputBrand !== '' && $inputModel !== '') {
                return stripos($inputModel, $inputBrand) !== false ? $inputModel : "{$inputBrand} {$inputModel}";
            }
            if ($inputModel !== '') {
                return $inputModel;
            }

            // Check device_id if it contains a human-readable name
            $deviceId = trim((string) ($req->input('device_id') ?? $req->input('deviceId') ?? ''));
            if ($deviceId !== '' && !preg_match('/^[a-f0-9-]{16,}$/i', $deviceId) && $deviceId !== 'app_device') {
                return $deviceId;
            }
        }

        // 4. Parse from User-Agent
        $ua = $req ? $req->userAgent() : null;
        return self::parseDeviceName($ua, $details, $platform);
    }

    /**
     * Resolve candidate or visitor location (City / State / Region).
     */
    public static function resolveLocation(?Request $req, array $actorData = [], array $details = []): ?string
    {
        // 1. Details payload (prefer area + city combination)
        if (!empty($details['location']) && $details['location'] !== 'Localhost / Dev') {
            return (string) $details['location'];
        }
        $detArea = $details['area'] ?? null;
        $detCity = $details['city'] ?? null;
        if ($detArea || $detCity) {
            return collect([$detArea, $detCity])->filter()->implode(', ');
        }

        // 2. Request headers
        if ($req) {
            $headerLoc = $req->header('X-User-Location') ?: $req->header('X-App-Location');
            if ($headerLoc) return $headerLoc;

            $headerCity = $req->header('X-User-City') ?: $req->header('X-App-City') ?: $req->header('CF-IPCity');
            if ($headerCity) {
                $country = $req->header('CF-IPCountry');
                return $country ? "{$headerCity}, {$country}" : $headerCity;
            }

            // 3. Request inputs / parameters
            $inputLoc = $req->input('location') ?? $req->input('user_location');
            if ($inputLoc) return (string) $inputLoc;

            $inputArea = $req->input('area');
            $inputCity = $req->input('city');
            if ($inputArea || $inputCity) {
                $state = $req->input('state');
                return collect([$inputArea, $inputCity, $state])->filter()->implode(', ');
            }
        }

        // 4. Candidate user profile
        if (!empty($actorData['id']) && ($actorData['type'] ?? '') === 'candidate') {
            try {
                $user = User::find($actorData['id']);
                if ($user && (!empty($user->area) || !empty($user->city) || !empty($user->state))) {
                    return collect([$user->area, $user->city, $user->state])->filter()->implode(', ');
                }
            } catch (\Throwable $e) {}
        }
        if (!empty($actorData['city'])) {
            return !empty($actorData['state']) ? "{$actorData['city']}, {$actorData['state']}" : $actorData['city'];
        }

        // 5. Localhost / Private IP fallback
        if ($req) {
            $ip = $req->ip();
            if ($ip === '127.0.0.1' || $ip === '::1' || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.')) {
                return 'Localhost / Dev';
            }
        }

        return null;
    }

    /**
     * Parse human-friendly Device Name from user-agent, request headers, or details payload.
     */
    public static function parseDeviceName(?string $userAgent, $details = [], ?string $platform = 'web'): string
    {
        // 1. Check details array first (ignore legacy "Flutter App" placeholder)
        if (is_array($details)) {
            if (!empty($details['device_name']) && $details['device_name'] !== 'Flutter App') return (string) $details['device_name'];
            if (!empty($details['device'])) return (string) $details['device'];
            if (!empty($details['device_model'])) return (string) $details['device_model'];
        }

        $ua = $userAgent ?? '';
        if (empty($ua)) {
            return $platform === 'app' ? 'Mobile App Device' : 'Web Browser';
        }

        // 2. Apple iOS / iPadOS
        if (preg_match('/iPhone(?:\s*OS\s*([0-9_]+))?/i', $ua, $m)) {
            $ver = isset($m[1]) ? ' (iOS ' . str_replace('_', '.', $m[1]) . ')' : ' (iOS)';
            return 'iPhone' . $ver;
        }

        if (preg_match('/iPad/i', $ua)) {
            return 'Apple iPad';
        }

        // 3. Android Hardware Brands & Generic
        if (stripos($ua, 'Android') !== false) {
            $ver = '';
            if (preg_match('/Android\s*([0-9.]+)/i', $ua, $m)) {
                $ver = ' ' . $m[1];
            }

            if (preg_match('/(SM-[A-Z0-9]+|GT-[A-Z0-9]+)/i', $ua, $m)) {
                return 'Samsung ' . strtoupper($m[1]);
            }
            if (stripos($ua, 'Samsung') !== false) {
                return 'Samsung Galaxy' . ($ver ? " (v{$ver})" : '');
            }
            if (preg_match('/Pixel\s*[0-9a-zA-Z\s]+/i', $ua, $m)) {
                return 'Google ' . trim($m[0]);
            }
            if (preg_match('/(OnePlus[A-Z0-9\s_-]*|IN20[0-9]{2}|GM19[0-9]{2})/i', $ua)) {
                return 'OnePlus Phone';
            }
            if (preg_match('/(Redmi[A-Za-z0-9\s_-]*|POCO[A-Za-z0-9\s_-]*|Xiaomi)/i', $ua)) {
                return 'Xiaomi / Redmi';
            }
            if (preg_match('/(vivo[A-Za-z0-9\s_-]*|V2[0-9]{3}|iQOO)/i', $ua)) {
                return 'Vivo / iQOO';
            }
            if (preg_match('/(Realme[A-Za-z0-9\s_-]*|RMX[0-9]+)/i', $ua)) {
                return 'Realme Phone';
            }
            if (preg_match('/(OPPO[A-Za-z0-9\s_-]*|CPH[0-9]+)/i', $ua)) {
                return 'OPPO Phone';
            }

            return 'Android Mobile' . ($ver ? " (v{$ver})" : '');
        }

        // 4. Desktop OS
        if (stripos($ua, 'Macintosh') !== false || stripos($ua, 'Mac OS X') !== false) {
            if (stripos($ua, 'Chrome') !== false) return 'MacBook (Chrome)';
            if (stripos($ua, 'Safari') !== false) return 'MacBook (Safari)';
            if (stripos($ua, 'Firefox') !== false) return 'MacBook (Firefox)';
            return 'MacBook / macOS';
        }

        if (stripos($ua, 'Windows NT') !== false) {
            $win = 'PC';
            if (stripos($ua, 'Windows NT 10.0') !== false) $win = 'Win 10/11';
            elseif (stripos($ua, 'Windows NT 6.3') !== false) $win = 'Win 8.1';
            elseif (stripos($ua, 'Windows NT 6.1') !== false) $win = 'Win 7';

            if (stripos($ua, 'Edg') !== false) return "Windows {$win} (Edge)";
            if (stripos($ua, 'Chrome') !== false) return "Windows {$win} (Chrome)";
            if (stripos($ua, 'Firefox') !== false) return "Windows {$win} (Firefox)";
            return "Windows {$win}";
        }

        if (stripos($ua, 'Linux') !== false && stripos($ua, 'Android') === false) {
            return 'Linux Desktop';
        }

        if (stripos($ua, 'curl') !== false) {
            return 'API Client (cURL)';
        }

        // 5. Mobile App / Dart User-Agent (Flutter / Dart Client)
        if (stripos($ua, 'Dart') !== false || stripos($ua, 'Flutter') !== false || $platform === 'app') {
            if (stripos($ua, 'darwin') !== false || stripos($ua, 'ios') !== false) {
                return 'iPhone (Mobile App)';
            }
            return 'Android Mobile (Mobile App)';
        }

        return 'Web Browser';
    }
}

