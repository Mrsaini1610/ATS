<?php

namespace App\Models;

use App\Traits\ResolvesUuidOrIdRouteBinding;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class JobCandidateContact extends Model
{
    use HasFactory, ResolvesUuidOrIdRouteBinding;

    protected $table = 'job_candidate_contacts';

    public const RESPONSE_STATUSES = [
        'pending'        => 'Pending Response',
        'interested'     => 'Interested',
        'call_back'      => 'Call Back Later',
        'not_picked'     => 'Not Picked (RNR)',
        'not_interested' => 'Not Interested',
        'switched_off'   => 'Switched Off / Busy',
        'wrong_number'   => 'Wrong Number',
        'scheduled'      => 'Interview Scheduled',
    ];

    protected $fillable = [
        'uuid',
        'job_post_id',
        'job_uuid',
        'user_id',
        'candidate_uuid',
        'candidate_name',
        'candidate_phone',
        'unlocked_by',
        'unlocked_by_name',
        'unlocked_at',
        'whatsapp_clicked_at',
        'call_clicked_at',
        'last_channel',
        'contact_count',
        'response_status',
        'response_remark',
        'response_updated_by',
        'response_updated_by_name',
        'response_updated_at',
    ];

    protected $hidden = ['id'];

    protected $casts = [
        'unlocked_at'         => 'datetime',
        'whatsapp_clicked_at' => 'datetime',
        'call_clicked_at'     => 'datetime',
        'response_updated_at' => 'datetime',
        'contact_count'       => 'integer',
    ];

    protected static function booted()
    {
        static::creating(function ($model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
        });
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    public function jobPost()
    {
        return $this->belongsTo(JobPost::class, 'job_post_id');
    }

    public function candidate()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function unlockedByAdmin()
    {
        return $this->belongsTo(Admin::class, 'unlocked_by');
    }
}
