<?php

namespace App\Http\Controllers;

use App\Models\AdminNotification;
use App\Models\UserNotification;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class NotificationLiveSyncController extends Controller
{
    /**
     * Real-time notification synchronization for Web & App clients.
     * Polls new unread notifications without requiring page refresh.
     */
    public function sync(Request $request): JsonResponse
    {
        $since = $request->input('since');
        $requestedScope = $request->input('scope'); // 'admin' | 'candidate' | null
        $notifications = [];
        $recent = [];
        $unreadCount = 0;
        $userType = 'guest';

        $useAdmin = $requestedScope === 'admin'
            ? Auth::guard('admin')->check()
            : ($requestedScope === 'candidate' ? false : Auth::guard('admin')->check());
        $useCandidate = $requestedScope === 'candidate'
            ? Auth::guard('web')->check()
            : ($requestedScope === 'admin' ? false : (!$useAdmin && Auth::guard('web')->check()));

        if ($useAdmin) {
            $admin = Auth::guard('admin')->user();
            $userType = 'admin';

            $query = AdminNotification::where('admin_id', $admin->id)
                ->whereNull('read_at')
                ->latest();

            if (!empty($since)) {
                try {
                    $query->where('created_at', '>', Carbon::parse($since));
                } catch (\Throwable $e) {
                    $query->where('created_at', '>=', now()->subSeconds(60));
                }
            } else {
                $query->where('created_at', '>=', now()->subSeconds(60));
            }

            $items = $query->limit(5)->get();
            $unreadCount = AdminNotification::where('admin_id', $admin->id)->whereNull('read_at')->count();

            foreach ($items as $item) {
                $notifications[] = [
                    'id'         => $item->uuid ?: (string) $item->id,
                    'title'      => $item->title,
                    'body'       => $item->body,
                    'type'       => $item->type ?? 'info',
                    'action_url' => $item->resolveActionUrl(),
                    'created_at' => $item->created_at ? $item->created_at->toIso8601String() : now()->toIso8601String(),
                    'time_ago'   => $item->created_at ? $item->created_at->diffForHumans() : 'Just now',
                ];
            }

            $recent = AdminNotification::where('admin_id', $admin->id)
                ->latest()
                ->limit(10)
                ->get()
                ->map(fn (AdminNotification $item) => [
                    'id'         => $item->uuid ?: (string) $item->id,
                    'title'      => $item->title,
                    'body'       => $item->body,
                    'type'       => $item->type ?? 'info',
                    'read'       => $item->read_at !== null,
                    'action_url' => $item->resolveActionUrl(),
                    'time_ago'   => $item->created_at ? $item->created_at->diffForHumans() : 'Just now',
                ])->values()->all();
        } elseif ($useCandidate) {
            $user = Auth::guard('web')->user();
            $userType = 'candidate';

            $query = UserNotification::where('user_id', $user->id)
                ->whereNull('read_at')
                ->latest();

            if (!empty($since)) {
                try {
                    $query->where('created_at', '>', Carbon::parse($since));
                } catch (\Throwable $e) {
                    $query->where('created_at', '>=', now()->subSeconds(60));
                }
            } else {
                $query->where('created_at', '>=', now()->subSeconds(60));
            }

            $items = $query->limit(5)->get();
            $unreadCount = UserNotification::where('user_id', $user->id)->whereNull('read_at')->count();

            foreach ($items as $item) {
                $notifications[] = [
                    'id'         => $item->uuid ?: (string) $item->id,
                    'title'      => $item->title,
                    'body'       => $item->body,
                    'type'       => $item->type ?? 'info',
                    'action_url' => $item->resolveActionUrl(),
                    'created_at' => $item->created_at ? $item->created_at->toIso8601String() : now()->toIso8601String(),
                    'time_ago'   => $item->created_at ? $item->created_at->diffForHumans() : 'Just now',
                ];
            }

            $recent = UserNotification::where('user_id', $user->id)
                ->latest()
                ->limit(10)
                ->get()
                ->map(fn (UserNotification $item) => [
                    'id'         => $item->uuid ?: (string) $item->id,
                    'title'      => $item->title,
                    'body'       => $item->body,
                    'type'       => $item->type ?? 'info',
                    'read'       => $item->read_at !== null,
                    'action_url' => $item->resolveActionUrl(),
                    'time_ago'   => $item->created_at ? $item->created_at->diffForHumans() : 'Just now',
                ])->values()->all();
        }

        return response()->json([
            'success'       => true,
            'user_type'     => $userType,
            'server_time'   => now()->toIso8601String(),
            'unread_count'  => $unreadCount,
            'notifications' => $notifications,
            'recent'        => $recent,
        ]);
    }

    /**
     * Mark a notification as read.
     */
    public function markAsRead(Request $request, string $id): JsonResponse
    {
        $requestedScope = $request->input('scope');
        $useAdmin = $requestedScope === 'admin'
            ? Auth::guard('admin')->check()
            : ($requestedScope === 'candidate' ? false : Auth::guard('admin')->check());
        $useCandidate = $requestedScope === 'candidate'
            ? Auth::guard('web')->check()
            : ($requestedScope === 'admin' ? false : (!$useAdmin && Auth::guard('web')->check()));

        if ($useAdmin) {
            $admin = Auth::guard('admin')->user();
            AdminNotification::where('admin_id', $admin->id)
                ->where(function ($q) use ($id) {
                    if (ctype_digit($id)) {
                        $q->where('uuid', $id)->orWhere('id', (int) $id);
                    } else {
                        $q->where('uuid', $id);
                    }
                })
                ->update(['read_at' => now()]);
        } elseif ($useCandidate) {
            $user = Auth::guard('web')->user();
            UserNotification::where('user_id', $user->id)
                ->where(function ($q) use ($id) {
                    if (ctype_digit($id)) {
                        $q->where('uuid', $id)->orWhere('id', (int) $id);
                    } else {
                        $q->where('uuid', $id);
                    }
                })
                ->update(['read_at' => now()]);
        }

        return response()->json(['success' => true]);
    }
}

