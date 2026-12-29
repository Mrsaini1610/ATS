<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Models\ContactMessageReply;
use App\Services\AuditLogService;
use App\Services\MailService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class InquiryController extends Controller
{
    protected function ensureAuthorized(): \App\Models\Admin
    {
        $admin = Auth::guard('admin')->user();
        if (!$admin) {
            abort(403, 'Unauthorized');
        }
        if ($admin->isSuperAdmin()) {
            return $admin;
        }
        $perms = $admin->permissionList();
        if (in_array('view_inquiries', $perms, true) || in_array('manage_inquiries', $perms, true)) {
            return $admin;
        }
        abort(403, 'Only Super Admin can access Web Inquiries.');
    }

    public function index(Request $request): Response
    {
        $this->ensureAuthorized();

        $search = trim((string) $request->input('search', ''));
        $statusFilter = trim((string) $request->input('status', 'all'));
        $selectedUuid = trim((string) $request->input('inquiry', ''));

        if ($selectedUuid !== '') {
            $viewed = ContactMessage::where('uuid', $selectedUuid)->first();
            if ($viewed && !$viewed->is_read) {
                $viewed->update(['is_read' => true]);
            }
        }

        $query = ContactMessage::with([
            'repliedBy:id,name,email,role',
            'replies.admin:id,name,email,role',
        ])->latest();

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('subject', 'like', "%{$search}%")
                  ->orWhere('message', 'like', "%{$search}%");
            });
        }

        if ($statusFilter !== '' && $statusFilter !== 'all') {
            if ($statusFilter === 'unread') {
                $query->where('is_read', false);
            } else {
                $query->where('status', $statusFilter);
            }
        }

        $inquiries = $query->get()->map(function (ContactMessage $m) {
            return [
                'id'           => $m->id,
                'uuid'         => $m->uuid,
                'name'         => $m->name,
                'email'        => $m->email,
                'subject'      => $m->subject ?: 'General Support Inquiry',
                'message'      => $m->message,
                'is_read'      => (bool) $m->is_read,
                'status'       => $m->status ?: 'pending',
                'ip'           => $m->ip,
                'created_at'   => $m->created_at ? $m->created_at->format('d M Y, h:i A') : null,
                'replied_at'   => $m->replied_at ? $m->replied_at->format('d M Y, h:i A') : null,
                'replied_by'   => $m->repliedBy ? $m->repliedBy->name : null,
                'replies'      => $m->replies->map(fn ($r) => [
                    'id'            => $r->id,
                    'uuid'          => $r->uuid,
                    'to_email'      => $r->to_email,
                    'subject'       => $r->subject,
                    'body'          => $r->body,
                    'status'        => $r->status,
                    'error_message' => $r->error_message,
                    'sender_name'   => $r->admin?->name ?? 'Super Admin',
                    'sender_role'   => $r->admin?->role ?? 'super_admin',
                    'created_at'    => $r->created_at ? $r->created_at->format('d M Y, h:i A') : null,
                ])->values()->all(),
            ];
        })->values();

        $counts = [
            'all'      => ContactMessage::count(),
            'pending'  => ContactMessage::where('status', 'pending')->count(),
            'replied'  => ContactMessage::where('status', 'replied')->count(),
            'resolved' => ContactMessage::where('status', 'resolved')->count(),
            'unread'   => ContactMessage::where('is_read', false)->count(),
        ];

        return Inertia::render('Admin/Inquiries', [
            'inquiries'    => $inquiries,
            'counts'       => $counts,
            'selectedUuid' => $selectedUuid ?: ($inquiries->first()['uuid'] ?? null),
            'filters'      => [
                'search' => $search,
                'status' => $statusFilter ?: 'all',
            ],
        ]);
    }

    public function reply(Request $request, ContactMessage $inquiry)
    {
        $admin = $this->ensureAuthorized();

        $validated = $request->validate([
            'subject'       => 'required|string|max:255',
            'body'          => 'required|string|min:2|max:5000',
            'mark_resolved' => 'nullable|boolean',
        ]);

        if (empty($inquiry->email)) {
            return redirect()->back()->with('error', 'This inquiry does not have a valid email address.');
        }

        $sendStatus = 'sent';
        $errorMessage = null;

        try {
            $sent = MailService::sendContactMessageReply(
                $inquiry,
                $validated['subject'],
                $validated['body']
            );
            if (!$sent) {
                $sendStatus = 'failed';
                $errorMessage = 'Mail server did not confirm delivery.';
            }
        } catch (\Throwable $e) {
            $sendStatus = 'failed';
            $errorMessage = $e->getMessage();
            Log::error('Contact inquiry reply mail error: ' . $e->getMessage());
        }

        ContactMessageReply::create([
            'contact_message_id' => $inquiry->id,
            'admin_id'           => $admin->id,
            'to_email'           => $inquiry->email,
            'subject'            => $validated['subject'],
            'body'               => $validated['body'],
            'status'             => $sendStatus,
            'error_message'      => $errorMessage,
        ]);

        $newStatus = $request->boolean('mark_resolved') ? 'resolved' : ($sendStatus === 'sent' ? 'replied' : ($inquiry->status ?: 'pending'));
        $inquiry->update([
            'is_read'    => true,
            'status'     => $newStatus,
            'replied_at' => now(),
            'replied_by' => $admin->id,
        ]);

        AuditLogService::log(
            action: 'inquiry_replied',
            description: "Super Admin {$admin->name} replied to web inquiry #{$inquiry->id} ({$inquiry->email}).",
            details: [
                'inquiry_id' => $inquiry->id,
                'to_email'   => $inquiry->email,
                'status'     => $sendStatus,
            ],
            module: 'inquiries',
            entity: $inquiry,
            status: $sendStatus === 'sent' ? 'success' : 'error'
        );

        if ($sendStatus !== 'sent') {
            return redirect()->back()->with('error', 'Reply saved in history, but email sending failed: ' . ($errorMessage ?: 'Check SMTP settings.'));
        }

        return redirect()->back()->with('success', 'Reply email sent to ' . $inquiry->email . ' and saved in history!');
    }

    public function updateStatus(Request $request, ContactMessage $inquiry)
    {
        $this->ensureAuthorized();

        $validated = $request->validate([
            'status'  => 'required|in:pending,replied,resolved',
            'is_read' => 'nullable|boolean',
        ]);

        $inquiry->update([
            'status'  => $validated['status'],
            'is_read' => $request->has('is_read') ? $request->boolean('is_read') : true,
        ]);

        return redirect()->back()->with('success', 'Inquiry status updated.');
    }
}
