<?php

namespace App\Models;

use App\Traits\ResolvesUuidOrIdRouteBinding;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class SalarySlip extends Model
{
    use HasFactory, ResolvesUuidOrIdRouteBinding;

    protected $table = 'salary_slips';

    protected $fillable = [
        'uuid',
        'slip_number',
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
        'month',
        'year',
        'pay_period',
        'working_days',
        'paid_days',
        'basic_salary',
        'hra',
        'conveyance',
        'special_allowance',
        'bonus',
        'gross_salary',
        'pf_deduction',
        'esi_deduction',
        'tds_deduction',
        'other_deductions',
        'total_deductions',
        'net_salary',
        'bank_name',
        'account_number',
        'pan_number',
        'uan_number',
        'remarks',
        'pdf_path',
        'email_sent_at',
        'generated_by',
    ];

    protected $hidden = ['id'];

    protected $casts = [
        'email_sent_at'     => 'datetime',
        'working_days'      => 'float',
        'paid_days'         => 'float',
        'basic_salary'      => 'float',
        'hra'               => 'float',
        'conveyance'        => 'float',
        'special_allowance' => 'float',
        'bonus'             => 'float',
        'gross_salary'      => 'float',
        'pf_deduction'      => 'float',
        'esi_deduction'     => 'float',
        'tds_deduction'     => 'float',
        'other_deductions'  => 'float',
        'total_deductions'  => 'float',
        'net_salary'        => 'float',
    ];

    protected static function booted()
    {
        static::creating(function ($model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
            if (empty($model->slip_number)) {
                $model->slip_number = 'SAL-' . now()->format('Ym') . '-' . strtoupper(Str::random(5));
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
