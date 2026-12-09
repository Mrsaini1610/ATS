<?php

namespace App\Models;

use App\Traits\ResolvesUuidOrIdRouteBinding;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ExperienceLetter extends Model
{
    use HasFactory, ResolvesUuidOrIdRouteBinding;

    protected $table = 'experience_letters';

    protected $fillable = [
        'uuid',
        'letter_number',
        'candidate_id',
        'candidate_uuid',
        'candidate_name',
        'candidate_email',
        'candidate_phone',
        'employee_code',
        'designation',
        'department',
        'company_id',
        'company_uuid',
        'company_name',
        'company_address',
        'company_logo',
        'joining_date',
        'relieving_date',
        'issue_date',
        'performance_remarks',
        'responsibilities_summary',
        'signatory_name',
        'signatory_designation',
        'pdf_path',
        'email_sent_at',
        'generated_by',
    ];

    protected $hidden = ['id'];

    protected $casts = [
        'joining_date'   => 'date',
        'relieving_date' => 'date',
        'issue_date'     => 'date',
        'email_sent_at'  => 'datetime',
    ];

    protected static function booted()
    {
        static::creating(function ($model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
            if (empty($model->letter_number)) {
                $model->letter_number = 'EXP-' . now()->format('Ym') . '-' . strtoupper(Str::random(5));
            }
        });
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    public function candidate()
    {
        return $this->belongsTo(User::class, 'candidate_id');
    }

    public function companyRelation()
    {
        return $this->belongsTo(Company::class, 'company_id');
    }

    public function generator()
    {
        return $this->belongsTo(Admin::class, 'generated_by');
    }
}
