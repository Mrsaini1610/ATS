<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobApplication;
use App\Models\JobPost;
use App\Models\UserNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class NotificationController extends Controller
{
    /**
     * Get candidate notifications list with counts and metadata.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json([
                'status'  => false,
                'message' => 'Unauthenticated',
            ], 401);
        }

        // Auto-sync dynamic notifications for candidate
        $this->syncCandidateNotifications($user);

        $notifications = UserNotification::where(function ($q) use ($user) {
                $q->where('user_uuid', $user->uuid)->orWhere('user_id', $user->id);
            })
            ->latest()
            ->take(50)
            ->get()
            ->map(function ($n) {
                return [
                    'id'          => $n->uuid,
                    'uuid'        => $n->uuid,
                    'numeric_id'  => $n->id,
                    'type'        => $n->type,
                    'title'       => $n->title,
                    'body'        => $n->body,
                    'time'        => $n->created_at ? $n->created_at->diffForHumans() : 'Just now',
                    'created_at'  => $n->created_at ? $n->created_at->toISOString() : null,
                    'read'        => !is_null($n->read_at),
                    'read_at'     => $n->read_at ? $n->read_at->toISOString() : null,
                    'action_url'  => $n->action_url ?: '/my-applications',
                    'data'        => $n->data,
                ];
            });

        $unreadCount = $notifications->where('read', false)->count();

        $counts = [
            'all'          => $notifications->count(),
            'unread'       => $unreadCount,
            'jobs'         => $notifications->filter(fn($n) => in_array($n['type'], ['job_match', 'saved_alert']))->count(),
            'applications' => $notifications->filter(fn($n) => in_array($n['type'], ['application', 'shortlisted', 'interview', 'message']))->count(),
            'tips'         => $notifications->filter(fn($n) => in_array($n['type'], ['tip', 'system']))->count(),
        ];

        return response()->json([
            'status'        => true,
            'message'       => 'Notifications fetched successfully',
            'unread_count'  => $unreadCount,
            'counts'        => $counts,
            'notifications' => $notifications,
            'data'          => $notifications,
        ], 200);
    }

    /**
     * Mark a single notification as read.
     */
    public function markRead(Request $request, $id = null)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['status' => false, 'message' => 'Unauthenticated'], 401);
        }

        $targetId = $id ?: $request->input('id') ?: $request->input('uuid');
        if (!$targetId) {
            return response()->json(['status' => false, 'message' => 'Notification ID is required'], 422);
        }

        $notification = UserNotification::where(function ($q) use ($user) {
                $q->where('user_uuid', $user->uuid)->orWhere('user_id', $user->id);
            })
            ->where(function ($q) use ($targetId) {
                if (ctype_digit((string) $targetId)) {
                    $q->where('uuid', $targetId)->orWhere('id', (int) $targetId);
                } else {
                    $q->where('uuid', $targetId);
                }
            })
            ->first();

        if (!$notification) {
            return response()->json(['status' => false, 'message' => 'Notification not found'], 404);
        }

        if (is_null($notification->read_at)) {
            $notification->update(['read_at' => now()]);
        }

        return response()->json([
            'status'  => true,
            'message' => 'Notification marked as read',
            'data'    => [
                'id'      => $notification->uuid,
                'read'    => true,
                'read_at' => $notification->read_at,
            ],
        ], 200);
    }

    /**
     * Mark all notifications as read.
     */
    public function markAllRead(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['status' => false, 'message' => 'Unauthenticated'], 401);
        }

        $affected = UserNotification::where(function ($q) use ($user) {
                $q->where('user_uuid', $user->uuid)->orWhere('user_id', $user->id);
            })
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json([
            'status'   => true,
            'message'  => 'All notifications marked as read',
            'affected' => $affected,
        ], 200);
    }

    /**
     * Delete a single notification.
     */
    public function destroy(Request $request, $id = null)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['status' => false, 'message' => 'Unauthenticated'], 401);
        }

        $targetId = $id ?: $request->input('id') ?: $request->input('uuid');
        if (!$targetId) {
            return response()->json(['status' => false, 'message' => 'Notification ID is required'], 422);
        }

        $notification = UserNotification::where(function ($q) use ($user) {
                $q->where('user_uuid', $user->uuid)->orWhere('user_id', $user->id);
            })
            ->where(function ($q) use ($targetId) {
                if (ctype_digit((string) $targetId)) {
                    $q->where('uuid', $targetId)->orWhere('id', (int) $targetId);
                } else {
                    $q->where('uuid', $targetId);
                }
            })
            ->first();

        if ($notification) {
            $notification->delete();
        }

        return response()->json([
            'status'  => true,
            'message' => 'Notification deleted successfully',
        ], 200);
    }

    /**
     * Clear all notifications for current user.
     */
    public function clearAll(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['status' => false, 'message' => 'Unauthenticated'], 401);
        }

        $deleted = UserNotification::where(function ($q) use ($user) {
                $q->where('user_uuid', $user->uuid)->orWhere('user_id', $user->id);
            })->delete();

        return response()->json([
            'status'  => true,
            'message' => 'All notifications cleared successfully',
            'deleted' => $deleted,
        ], 200);
    }

    /**
     * Dynamic candidate notifications generator.
     */
    protected function syncCandidateNotifications($user): void
    {
        try {
            // 1. Applications updates
            $applications = JobApplication::with(['jobPost'])
                ->where(function ($q) use ($user) {
                    $q->where('candidate_uuid', $user->uuid)->orWhere('candidate_id', $user->id);
                })
                ->latest()
                ->take(10)
                ->get();

            foreach ($applications as $app) {
                $jobTitle = $app->jobPost?->title ?: 'your applied position';
                $companyName = $app->jobPost?->company ?: 'the employer';
                $refKey = "app_{$app->uuid}_{$app->status}";

                $exists = UserNotification::where(function ($q) use ($user) {
                        $q->where('user_uuid', $user->uuid)->orWhere('user_id', $user->id);
                    })
                    ->where('data->ref', $refKey)
                    ->exists();

                if (!$exists) {
                    $type = 'application';
                    $title = "Application Submitted Successfully";
                    $body = "Your application for '{$jobTitle}' at {$companyName} has been submitted.";

                    if (in_array($app->status, ['shortlisted', 'calling_approved', 'offer_letter_generated'])) {
                        $type = 'shortlisted';
                        $title = "You've been Shortlisted! 🎉";
                        $body = "{$companyName} has shortlisted you for the {$jobTitle} role. Check your applications for next steps.";
                    } elseif (in_array($app->status, ['interview_scheduled', 'interview'])) {
                        $type = 'interview';
                        $title = "Interview Scheduled 📅";
                        $body = "An interview has been scheduled with {$companyName} for {$jobTitle}.";
                    } elseif (in_array($app->status, ['viewed', 'reviewed'])) {
                        $type = 'application';
                        $title = "Application Viewed 👀";
                        $body = "{$companyName} viewed your application for {$jobTitle}.";
                    } elseif (in_array($app->status, ['hired'])) {
                        $type = 'shortlisted';
                        $title = "Congratulations! Hired 🏆";
                        $body = "Congratulations! You have been marked as hired by {$companyName} for {$jobTitle}.";
                    } elseif (in_array($app->status, ['rejected', 'calling_rejected', 'not_selected'])) {
                        $type = 'application';
                        $title = "Application Status Update";
                        $body = "{$companyName} reviewed your application for {$jobTitle} and decided to move forward with other candidates.";
                    }

                    UserNotification::create([
                        'user_id'    => $user->id,
                        'user_uuid'  => $user->uuid,
                        'type'       => $type,
                        'title'      => $title,
                        'body'       => $body,
                        'action_url' => '/my-applications',
                        'data'       => ['ref' => $refKey, 'application_uuid' => $app->uuid, 'job_uuid' => $app->job_uuid],
                        'created_at' => $app->updated_at ?: now(),
                    ]);
                }
            }

            // 2. Profile completion tip / incomplete notice
            $profileRef = "profile_tip_" . ($user->uuid ?: $user->id);
            if (method_exists($user, 'isProfileComplete') && !$user->isProfileComplete()) {
                $exists = UserNotification::where(function ($q) use ($user) {
                        $q->where('user_uuid', $user->uuid)->orWhere('user_id', $user->id);
                    })
                    ->where('data->ref', $profileRef)
                    ->exists();

                if (!$exists) {
                    UserNotification::create([
                        'user_id'    => $user->id,
                        'type'       => 'tip',
                        'title'      => 'Profile Incomplete: Complete Your Profile',
                        'body'       => 'Your profile is incomplete. Fill in your details now to unlock personalized job recommendations and apply faster.',
                        'action_url' => '/complete-profile',
                        'data'       => ['ref' => $profileRef, 'route' => '/complete-profile'],
                    ]);
                }
            } else {
                // If profile is complete, remove obsolete incomplete profile notification
                UserNotification::where('user_id', $user->id)
                    ->where(function ($q) use ($profileRef) {
                        $q->where('data->ref', $profileRef)
                          ->orWhere('action_url', '/complete-profile');
                    })
                    ->delete();
            }

            // 3. Matched jobs in user city or category
            $query = JobPost::query();
            if (method_exists(JobPost::class, 'scopeActiveForCandidate')) {
                $query->activeForCandidate();
            } else {
                $query->whereIn('status', ['active', 'approved'])->where(function ($q) {
                    $q->whereNull('is_deleted')->orWhere('is_deleted', 0);
                });
            }

            if (!empty($user->city)) {
                $query->where('location', 'like', "%{$user->city}%");
            }

            $matchedJobs = $query->latest()->take(2)->get();
            if ($matchedJobs->isEmpty()) {
                $baseQ = JobPost::query();
                if (method_exists(JobPost::class, 'scopeActiveForCandidate')) {
                    $baseQ->activeForCandidate();
                } else {
                    $baseQ->whereIn('status', ['active', 'approved'])->where(function ($q) {
                        $q->whereNull('is_deleted')->orWhere('is_deleted', 0);
                    });
                }
                $matchedJobs = $baseQ->latest()->take(2)->get();
            }

            foreach ($matchedJobs as $job) {
                $jobRef = "job_match_{$job->id}";
                $exists = UserNotification::where('user_id', $user->id)
                    ->where('data->ref', $jobRef)
                    ->exists();

                if (!$exists) {
                    $salary = $job->min_salary ? " (₹" . number_format($job->min_salary) . "+)" : "";
                    UserNotification::create([
                        'user_id'    => $user->id,
                        'type'       => 'job_match',
                        'title'      => "New Job Match: {$job->title}",
                        'body'       => "{$job->company} is hiring in {$job->location}{$salary}. Apply before applications close!",
                        'action_url' => "/job-search?city=" . urlencode($job->location ?: ''),
                        'data'       => ['ref' => $jobRef, 'job_id' => $job->id],
                    ]);
                }
            }

            // 4. Welcome notification if candidate has no notifications yet
            if (UserNotification::where('user_id', $user->id)->count() === 0) {
                UserNotification::create([
                    'user_id'    => $user->id,
                    'type'       => 'system',
                    'title'      => 'Welcome to ATS TECHNOLOGY PVT LTD! 🚀',
                    'body'       => 'Discover verified employers across India with 100% direct hiring and zero consultancy fees. Start exploring matching jobs today.',
                    'action_url' => '/job-search',
                    'data'       => ['ref' => "welcome_{$user->id}"],
                ]);
            }
        } catch (\Throwable $e) {
            Log::warning('Error syncing candidate notifications: ' . $e->getMessage());
        }
    }
}
