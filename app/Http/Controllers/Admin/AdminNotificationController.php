<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\AdminNotification;
use App\Models\BulkMessage;
use App\Models\EmailLog;
use App\Models\NotificationLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class AdminNotificationController extends Controller
{
    public function index()
    {
        $admin = Auth::guard('admin')->user();
        $adminId = $admin->id;
        $tz = config('app.timezone', 'Asia/Kolkata');

        // 1. Admin In-App Notifications
        $notifications = AdminNotification::query()
            ->where('admin_id', $adminId)
            ->latest()
            ->take(100)
            ->get()
            ->map(fn (AdminNotification $notification) => $this->format($notification));

        // 2. Candidate Notification Delivery Tracker (Push / In-App / Email NotificationLogs)
        $deliveryLogs = collect();
        try {
            if (Schema::hasTable('notification_logs')) {
                $deliveryLogs = NotificationLog::with(['receiver:id,uuid,full_name,email,phone'])
                    ->latest('id')
                    ->take(150)
                    ->get()
                    ->map(function (NotificationLog $log) use ($tz) {
                        $rawStatus = strtolower((string) ($log->status ?: 'sent'));
                        if (in_array($rawStatus, ['pending', 'queued', 'in_process', 'processing', 'sending'], true)) {
                            $deliveryStatus = 'in_process';
                        } elseif (in_array($rawStatus, ['failed', 'error', 'undelivered'], true)) {
                            $deliveryStatus = 'failed';
                        } else {
                            $deliveryStatus = 'sent';
                        }

                        $ts = $log->sent_at ?: $log->created_at;
                        return [
                            'id'              => $log->uuid ?: (string) $log->id,
                            'receiver_name'   => $log->receiver?->full_name ?: ('User #' . $log->receiver_id),
                            'receiver_email'  => $log->receiver?->email,
                            'receiver_phone'  => $log->receiver?->phone,
                            'type'            => $log->type ?: 'general',
                            'channel'         => strtolower((string) ($log->channel ?: 'in_app')),
                            'title'           => $log->title,
                            'message'         => $log->message,
                            'delivery_status' => $deliveryStatus,
                            'raw_status'      => $rawStatus,
                            'is_read'         => $log->read_at !== null || $rawStatus === 'read',
                            'error'           => $log->error,
                            'redirect_url'    => $log->redirect_url,
                            'time'            => $ts ? $ts->diffForHumans() : 'Just now',
                            'time_display'    => $ts ? $ts->timezone($tz)->format('d M Y, h:i:s A') : 'N/A',
                        ];
                    });
            }
        } catch (\Throwable $e) {}

        // 3. Bulk Broadcast Campaigns
        $bulkCampaigns = collect();
        try {
            if (Schema::hasTable('bulk_messages')) {
                $bulkCampaigns = BulkMessage::with('sender:id,name')
                    ->latest('id')
                    ->take(50)
                    ->get()
                    ->map(function (BulkMessage $msg) use ($tz) {
                        $raw = strtolower((string) ($msg->status ?: 'sent'));
                        $normStatus = $raw === 'queued' ? 'in_process' : ($raw === 'failed' ? 'failed' : 'sent');
                        return [
                            'id'              => $msg->uuid ?: (string) $msg->id,
                            'channel'         => $msg->channel,
                            'target_audience' => $msg->target_audience,
                            'recipient_count' => (int) $msg->recipient_count,
                            'message'         => $msg->message,
                            'sent_by'         => $msg->sender?->name ?? 'Admin',
                            'status'          => $normStatus,
                            'raw_status'      => $raw,
                            'time'            => $msg->created_at ? $msg->created_at->diffForHumans() : 'Recent',
                            'time_display'    => $msg->created_at ? $msg->created_at->timezone($tz)->format('d M Y, h:i:s A') : 'N/A',
                        ];
                    });
            }
        } catch (\Throwable $e) {}

        // Queue jobs waiting in background for notifications/mails
        $queuedJobsCount = 0;
        $failedJobsCount = 0;
        try {
            if (Schema::hasTable('jobs')) {
                $queuedJobsCount = DB::table('jobs')->count();
            }
            if (Schema::hasTable('failed_jobs')) {
                $failedJobsCount = DB::table('failed_jobs')->count();
            }
        } catch (\Throwable $e) {}

        // Email summary snapshot
        $emailSent = 0;
        $emailInProcess = 0;
        $emailFailed = 0;
        try {
            if (Schema::hasTable('email_logs')) {
                $emailSent = EmailLog::where('status', 'sent')->count();
                $emailInProcess = EmailLog::whereIn('status', ['in_process', 'queued', 'pending', 'sending'])->count();
                $emailFailed = EmailLog::where('status', 'failed')->count();
            }
        } catch (\Throwable $e) {}

        $summary = [
            'admin_total'         => $notifications->count(),
            'admin_unread'        => $notifications->where('read', false)->count(),
            'delivery_total'      => $deliveryLogs->count(),
            'delivery_sent'       => $deliveryLogs->where('delivery_status', 'sent')->count(),
            'delivery_in_process' => $deliveryLogs->where('delivery_status', 'in_process')->count() + $queuedJobsCount,
            'delivery_failed'     => $deliveryLogs->where('delivery_status', 'failed')->count() + $failedJobsCount,
            'bulk_total'          => $bulkCampaigns->count(),
            'bulk_sent'           => $bulkCampaigns->where('status', 'sent')->count(),
            'bulk_in_process'     => $bulkCampaigns->where('status', 'in_process')->count(),
            'bulk_failed'         => $bulkCampaigns->where('status', 'failed')->count(),
            'email_sent'          => $emailSent,
            'email_in_process'    => $emailInProcess,
            'email_failed'        => $emailFailed,
        ];

        if (request()->expectsJson()) {
            return response()->json([
                'data'          => $notifications,
                'deliveryLogs'  => $deliveryLogs->values(),
                'bulkCampaigns' => $bulkCampaigns->values(),
                'summary'       => $summary,
                'unread_count'  => $summary['admin_unread'],
            ]);
        }

        return Inertia::render('Admin/AdminNotifications', [
            'notifications' => $notifications,
            'deliveryLogs'  => $deliveryLogs->values(),
            'bulkCampaigns' => $bulkCampaigns->values(),
            'summary'       => $summary,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'admin_id' => ['nullable', 'exists:admins,id'],
            'type' => ['required', Rule::in(['job', 'application', 'task', 'interview', 'user', 'alert'])],
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:2000'],
            'data' => ['nullable', 'array'],
        ]);

        $admin = Auth::guard('admin')->user();
        if (!$admin->isSuperAdmin()) {
            $validated['admin_id'] = $admin->id;
        } elseif (!$validated['admin_id']) {
            $validated['admin_id'] = $admin->id;
        }

        $notification = AdminNotification::create($validated);

        return $this->respond($request, $this->format($notification), 'Notification created.');
    }

    public function markRead(Request $request, AdminNotification $notification)
    {
        $this->ensureOwner($notification);
        $notification->update(['read_at' => now()]);

        return $this->respond($request, $this->format($notification), 'Notification marked as read.');
    }

    public function markAllRead(Request $request)
    {
        AdminNotification::where('admin_id', Auth::guard('admin')->id())
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return $this->respond($request, null, 'All notifications marked as read.');
    }

    public function destroy(Request $request, AdminNotification $notification)
    {
        $this->ensureOwner($notification);
        $notification->delete();

        return $this->respond($request, null, 'Notification deleted.');
    }

    private function ensureOwner(AdminNotification $notification): void
    {
        abort_unless((int) $notification->admin_id === (int) Auth::guard('admin')->id(), Response::HTTP_NOT_FOUND);
    }

    private function format(AdminNotification $notification): array
    {
        return [
            'id'         => $notification->uuid,
            'type'       => $notification->type,
            'title'      => $notification->title,
            'body'       => $notification->body,
            'data'       => $notification->data ?? [],
            'action_url' => $notification->resolveActionUrl(),
            'read'       => $notification->read_at !== null,
            'time'       => $notification->created_at ? $notification->created_at->diffForHumans() : 'Just now',
            'created_at' => optional($notification->created_at)->toIso8601String(),
        ];
    }

    private function respond(Request $request, mixed $data, string $message)
    {
        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'data' => $data,
            ]);
        }

        return back()->with('success', $message);
    }
}
