<?php

namespace App\Models;

use App\Traits\ResolvesUuidOrIdRouteBinding;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserNotification extends Model
{
    use HasFactory, HasUuids, SoftDeletes, ResolvesUuidOrIdRouteBinding {
        ResolvesUuidOrIdRouteBinding::resolveRouteBindingQuery insteadof HasUuids;
    }

    protected $table = 'user_notifications';

    protected $fillable = [
        'uuid',
        'user_id',
        'user_uuid',
        'type',
        'title',
        'body',
        'action_url',
        'data',
        'read_at',
    ];

    protected $casts = [
        'data' => 'array',
        'read_at' => 'datetime',
    ];

    public function uniqueIds(): array
    {
        return ['uuid'];
    }

    protected static function booted()
    {
        static::creating(function ($model) {
            if (!empty($model->user_id) && empty($model->user_uuid)) {
                $model->user_uuid = User::where('id', $model->user_id)->value('uuid');
            }
            if (!empty($model->user_uuid) && empty($model->user_id)) {
                $model->user_id = User::where('uuid', $model->user_uuid)->value('id');
            }
        });
    }

    /**
     * Resolve exact deep-link URL for candidate notifications.
     */
    public function resolveActionUrl(): string
    {
        $data = is_array($this->data) ? $this->data : [];
        $explicit = $this->action_url ?: ($data['action_url'] ?? null);

        if (!empty($explicit) && (str_contains($explicit, '?') || str_contains($explicit, '/documents/upload/') || str_contains($explicit, '/profile') || str_contains($explicit, '/job-search'))) {
            return $explicit;
        }

        $appUuid = $data['application_uuid'] ?? null;
        if (empty($appUuid) && !empty($data['application_id'])) {
            $appUuid = JobApplication::where('id', $data['application_id'])->value('uuid');
        }
        if (!empty($appUuid)) {
            return url('/my-applications?application=' . urlencode($appUuid));
        }

        return !empty($explicit) ? $explicit : url('/my-applications');
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_uuid', 'uuid');
    }

    public function isRead(): bool
    {
        return !is_null($this->read_at);
    }

    public function markAsRead(): bool
    {
        if (is_null($this->read_at)) {
            return $this->update(['read_at' => now()]);
        }
        return true;
    }

    public function scopeUnread($query)
    {
        return $query->whereNull('read_at');
    }

    public function scopeRead($query)
    {
        return $query->whereNotNull('read_at');
    }
}
