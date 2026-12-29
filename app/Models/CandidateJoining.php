<?php

namespace App\Models;

use App\Traits\ResolvesUuidOrIdRouteBinding;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class CandidateJoining extends Model
{
    use HasFactory, ResolvesUuidOrIdRouteBinding;

    protected $table = 'candidate_joinings';

    protected $fillable = [
        'uuid',
        'interview_id',
        'interview_uuid',
        'lineup_id',
        'lineup_uuid',
        'application_id',
        'application_uuid',
        'candidate_id',
        'candidate_uuid',
        'candidate_name',
        'candidate_phone',
        'candidate_email',
        'recruiter_id',
        'recruiter_name',
        'company_id',
        'company_uuid',
        'company_name',
        'job_id',
        'job_uuid',
        'job_title',
        'designation',
        'employee_code',
        'salary_package',
        'joining_date',
        'work_location',
        'joining_status',
        'remarks',
        'recorded_by',
    ];

    protected $hidden = ['id'];

    protected $casts = [
        'joining_date' => 'date',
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

    public function interview()
    {
        return $this->belongsTo(Interview::class, 'interview_id');
    }

    public function lineup()
    {
        return $this->belongsTo(CandidateLineup::class, 'lineup_id');
    }

    public function application()
    {
        return $this->belongsTo(JobApplication::class, 'application_id');
    }

    public function candidate()
    {
        return $this->belongsTo(User::class, 'candidate_id');
    }

    public function recruiter()
    {
        return $this->belongsTo(Admin::class, 'recruiter_id');
    }

    public function companyRelation()
    {
        return $this->belongsTo(Company::class, 'company_id');
    }
}
