<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class ContactMessage extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'uuid',
        'name',
        'email',
        'subject',
        'message',
        'is_read',
        'status',
        'replied_at',
        'replied_by_uuid',
        'ip',
        'user_agent',
    ];

    protected $casts = [
        'is_read'    => 'boolean',
        'replied_at' => 'datetime',
    ];

    public function replies()
    {
        return $this->hasMany(ContactMessageReply::class, 'contact_message_uuid', 'uuid')->latest();
    }

    public function repliedBy()
    {
        return $this->belongsTo(Admin::class, 'replied_by_uuid', 'uuid');
    }

    public function uniqueIds()
    {
        return ['uuid'];
    }

    public function getRouteKeyName()
    {
        return 'uuid';
    }
}

