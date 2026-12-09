<?php

namespace App\Models;

use App\Traits\ResolvesUuidOrIdRouteBinding;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class AtsPartner extends Model
{
    use HasFactory, ResolvesUuidOrIdRouteBinding;

    protected $table = 'ats_partners';

    protected $fillable = [
        'uuid',
        'name',
        'logo',
        'website_url',
        'sort_order',
        'status',
        'created_by',
    ];

    protected $hidden = ['id'];

    protected $casts = [
        'sort_order' => 'integer',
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
}
