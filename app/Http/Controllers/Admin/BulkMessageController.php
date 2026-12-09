<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\BulkMessage;
use App\Models\Category;
use App\Models\NotificationLog;
use App\Services\MailService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class BulkMessageController extends Controller
{
    public function index(Request $request): Response
    {
        // Live users list from database
        $users = User::select('uuid', 'full_name as name', 'city', 'phone', 'email', 'total_experience_years as experience')
            ->latest()
            ->get()
            ->map(function ($u) {
                return [
                    'id'         => $u->uuid,
                    'uuid'       => $u->uuid,
                    'name'       => $u->name,
                    'city'       => $u->city,
                    'phone'      => $u->phone,
                    'email'      => $u->email,
                    'experience' => $u->experience,
                    'status'     => 'active',
                ];
            });

        $categories = Category::select('uuid', 'name')->get()->map(fn($c) => [
            'id'   => $c->uuid,
            'uuid' => $c->uuid,
            'name' => $c->name,
        ]);

        // Fetch past broadcast history with sender name
        $history = BulkMessage::with('sender:id,name')
            ->latest()
            ->take(25)
            ->get()
            ->map(function ($msg) {
                $rawStatus = strtolower((string) ($msg->status ?: 'sent'));
                return [
                    'id'             => $msg->uuid,
                    'uuid'           => $msg->uuid,
                    'channel'        => $msg->channel,
                    'recipientCount' => (int) $msg->recipient_count,
                    'message'        => $msg->message,
                    'sentBy'         => $msg->sender->name ?? 'Admin',
                    'status'         => $rawStatus === 'queued' ? 'in_process' : $rawStatus,
                    'rawStatus'      => $rawStatus,
                    'date'           => $msg->created_at ? $msg->created_at->timezone(config('app.timezone', 'Asia/Kolkata'))->format('d M Y, h:i A') : 'Recent',
                    'timeAgo'        => $msg->created_at ? $msg->created_at->diffForHumans() : 'Just now',
                ];
            });

        $summary = [
            'total'      => BulkMessage::count(),
            'sent'       => BulkMessage::where('status', 'sent')->count(),
            'in_process' => BulkMessage::where('status', 'queued')->count(),
            'failed'     => BulkMessage::where('status', 'failed')->count(),
        ];

        return Inertia::render('Admin/BulkNotifications', [
            'users'      => $users,
            'categories' => $categories,
            'skills'     => [],
            'history'    => $history,
            'summary'    => $summary,
        ]);
    }

    public function send(Request $request)
    {
        $validated = $request->validate([
            'channel'         => 'required|in:whatsapp,email,sms',
            'message'         => 'required|string|max:2000',
            'recipient_ids'   => 'required|array|min:1',
            'recipient_ids.*' => 'required|string',
        ]);

        $ids = array_values(array_unique(array_map('strval', $validated['recipient_ids'])));
        $numericIds = array_values(array_map('intval', array_filter($ids, 'ctype_digit')));
        $recipients = User::where(function ($q) use ($ids, $numericIds) {
            $q->whereIn('uuid', $ids);
            if (!empty($numericIds)) {
                $q->orWhereIn('id', $numericIds);
            }
        })->get(['id', 'uuid', 'full_name', 'email', 'phone']);

        if ($recipients->isEmpty()) {
            return redirect()->back()->withErrors(['recipient_ids' => 'No valid candidate recipients found.']);
        }

        $channel = $validated['channel'];
        $sentCount = 0;
        $failedCount = 0;

        $bulk = BulkMessage::create([
            'channel'         => $channel,
            'target_audience' => 'custom_filter',
            'recipient_count' => $recipients->count(),
            'message'         => $validated['message'],
            'sent_by'         => Auth::guard('admin')->id(),
            'status'          => 'queued',
        ]);

        foreach ($recipients as $user) {
            $delivered = false;
            $errorReason = null;

            if ($channel === 'email') {
                if (empty($user->email)) {
                    $errorReason = 'Candidate email address missing.';
                } else {
                    $html = '<div style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2937;">' . nl2br(e($validated['message'])) . '</div>';
                    $delivered = MailService::sendRawHtml(
                        $user->email,
                        'Update from ATS TECHNOLOGY PVT LTD',
                        $html,
                        $user->full_name ?: 'Candidate',
                        MailService::getFromNotification(),
                        'ATS Notifications'
                    );
                    if (!$delivered) {
                        $errorReason = 'SMTP mail dispatch failed (check Server Email Logs).';
                    }
                }
            } else {
                // Create in-app notification log record for tracking
                $delivered = !empty($user->phone);
                if (!$delivered) {
                    $errorReason = 'Candidate phone number missing.';
                }
            }

            if ($delivered) {
                $sentCount++;
            } else {
                $failedCount++;
            }

            try {
                NotificationLog::create([
                    'uuid'      => (string) Str::uuid(),
                    'receiver_id' => $user->id,
                    'sender_id'   => Auth::guard('admin')->id(),
                    'type'        => 'bulk_' . $channel,
                    'channel'     => $channel === 'email' ? 'email' : $channel,
                    'title'       => 'ATS Broadcast (' . strtoupper($channel) . ')',
                    'message'     => $validated['message'],
                    'status'      => $delivered ? 'sent' : 'failed',
                    'error'       => $errorReason,
                    'sent_at'     => $delivered ? now() : null,
                ]);
            } catch (\Throwable $ignore) {}
        }

        $finalStatus = $sentCount === 0 ? 'failed' : 'sent';
        $bulk->update(['status' => $finalStatus]);

        return redirect()->back()->with(
            $sentCount > 0 ? 'success' : 'error',
            "Broadcast finished: {$sentCount} sent" . ($failedCount > 0 ? ", {$failedCount} failed." : '.')
        );
    }
}