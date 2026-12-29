<?php

namespace App\Models;

use App\Traits\ResolvesUuidOrIdRouteBinding;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class AdminNotification extends Model
{
    use ResolvesUuidOrIdRouteBinding;

    protected $table = 'admin_notifications';

    protected $fillable = [
        'uuid',
        'admin_id',
        'type',
        'title',
        'body',
        'data',
        'read_at',
    ];

    protected $casts = [
        'data' => 'array',
        'read_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $notification) {
            $notification->uuid ??= (string) Str::uuid();
        });
    }

    public function admin()
    {
        return $this->belongsTo(Admin::class);
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    /**
     * Resolve exact deep-link URL so clicking a notification opens that exact entity.
     */
    public function resolveActionUrl(): string
    {
        $data = is_array($this->data) ? $this->data : [];
        $explicit = $data['action_url'] ?? null;

        if (!empty($explicit) && (str_contains($explicit, '?') || str_contains($explicit, '/documents/upload/'))) {
            return $explicit;
        }

        $type = strtolower((string) ($this->type ?? ''));

        $inquiryUuid = $data['contact_message_uuid'] ?? null;
        if (empty($inquiryUuid) && !empty($data['contact_message_id'])) {
            $inquiryUuid = ContactMessage::where('id', $data['contact_message_id'])->value('uuid');
        }
        if (str_contains($type, 'inquiry') || str_contains($type, 'contact') || !empty($inquiryUuid) || str_contains(strtolower((string) $this->title), 'contact inquiry')) {
            return !empty($inquiryUuid)
                ? url('/admin/inquiries?inquiry=' . urlencode($inquiryUuid))
                : url('/admin/inquiries');
        }

        $appUuid = $data['application_uuid'] ?? null;
        if (empty($appUuid) && !empty($data['application_id'])) {
            $appUuid = JobApplication::where('id', $data['application_id'])->value('uuid');
        }
        if (!empty($appUuid)) {
            if (str_contains($type, 'document') || str_contains($type, 'offer')) {
                return url('/admin/offer-letters?application=' . urlencode($appUuid));
            }
            return url('/admin/applications?application=' . urlencode($appUuid));
        }

        $ivUuid = $data['interview_uuid'] ?? null;
        if (empty($ivUuid) && !empty($data['interview_id'])) {
            $ivUuid = Interview::where('id', $data['interview_id'])->value('uuid');
        }
        if (!empty($ivUuid)) {
            return url('/admin/interviews?interview=' . urlencode($ivUuid));
        }

        $jobUuid = $data['job_uuid'] ?? $data['uuid'] ?? null;
        if (empty($jobUuid) && !empty($data['job_id'])) {
            $jobUuid = JobPost::where('id', $data['job_id'])->value('uuid');
        }
        if (!empty($jobUuid) && str_contains($type, 'job')) {
            return url('/admin/jobs?job=' . urlencode($jobUuid));
        }

        if (!empty($data['staff_id'])) {
            return url('/admin/team');
        }

        return !empty($explicit) ? $explicit : url('/admin/notifications');
    }
}
