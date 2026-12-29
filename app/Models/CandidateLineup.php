<?php

namespace App\Models;

use App\Traits\ResolvesUuidOrIdRouteBinding;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class CandidateLineup extends Model
{
    use HasFactory, ResolvesUuidOrIdRouteBinding;

    protected $table = 'candidate_lineups';

    protected $fillable = [
        'uuid',
        'user_id',
        'created_by',
        'owner_admin_id',
        'referred_by_admin_id',
        'referral_code',
        'name',
        'phone',
        'email',
        'dob',
        'gender',
        'qualification',
        'job_title',
        'experience',
        'category',
        'skills',
        'state',
        'city',
        'area',
        'company_name',
        'lineup_date',
        'status',
        'remarks',
    ];

    protected $hidden = ['id'];

    protected $casts = [
        'dob' => 'date',
        'lineup_date' => 'date',
        'skills' => 'array',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
        });
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function creator()
    {
        return $this->belongsTo(Admin::class, 'created_by');
    }

    public function ownerAdmin()
    {
        return $this->belongsTo(Admin::class, 'owner_admin_id');
    }

    public function referredByAdmin()
    {
        return $this->belongsTo(Admin::class, 'referred_by_admin_id');
    }

    public function joining()
    {
        return $this->hasOne(CandidateJoining::class, 'lineup_id')->latestOfMany();
    }
}
