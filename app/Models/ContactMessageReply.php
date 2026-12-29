<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ContactMessageReply extends Model
{
    use HasFactory;

    protected $fillable = [
        'uuid',
        'contact_message_uuid',
        'admin_uuid',
        'to_email',
        'subject',
        'body',
        'status',
        'error_message',
    ];

    protected $hidden = ['id'];

    protected static function booted(): void
    {
        static::creating(function (self $model) {
            $model->uuid ??= (string) Str::uuid();
        });
    }

    public function contactMessage()
    {
        return $this->belongsTo(ContactMessage::class, 'contact_message_uuid', 'uuid');
    }

    public function admin()
    {
        return $this->belongsTo(Admin::class, 'admin_uuid', 'uuid');
    }
}
