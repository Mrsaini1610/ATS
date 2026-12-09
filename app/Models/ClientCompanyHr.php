<?php

namespace App\Models;

use App\Traits\ResolvesUuidOrIdRouteBinding;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ClientCompanyHr extends Model
{
    use HasFactory, ResolvesUuidOrIdRouteBinding;

    protected $table = 'client_company_hrs';

    protected $fillable = [
        'uuid',
        'client_company_id',
        'client_company_uuid',
        'name',
        'phone',
        'email',
        'designation',
        'state',
        'city',
        'area',
        'is_primary',
        'notes',
        'status',
    ];

    protected $hidden = ['id'];

    protected $casts = [
        'is_primary' => 'boolean',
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

    public function clientCompany()
    {
        return $this->belongsTo(ClientCompany::class, 'client_company_id');
    }
}
