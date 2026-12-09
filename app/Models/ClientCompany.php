<?php

namespace App\Models;

use App\Traits\ResolvesUuidOrIdRouteBinding;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ClientCompany extends Model
{
    use HasFactory, ResolvesUuidOrIdRouteBinding;

    protected $table = 'client_companies';

    protected $fillable = [
        'uuid',
        'name',
        'slug',
        'state',
        'city',
        'area',
        'address',
        'website',
        'industry',
        'notes',
        'status',
        'created_by',
    ];

    protected $hidden = ['id'];

    protected static function booted()
    {
        static::creating(function ($model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
            if (empty($model->slug)) {
                $model->slug = Str::slug($model->name) . '-' . Str::lower(Str::random(4));
            }
        });
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    public function hrs()
    {
        return $this->hasMany(ClientCompanyHr::class, 'client_company_id');
    }
}
