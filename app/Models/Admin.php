<?php

namespace App\Models;

use App\Traits\ResolvesUuidOrIdRouteBinding;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;

class Admin extends Authenticatable
{
    use HasFactory, Notifiable, SoftDeletes, ResolvesUuidOrIdRouteBinding;

    protected $table = 'admins';

    protected $fillable = [
        'uuid',
        'name',
        'username',
        'email',
        'phone',
        'city',
        'designation',
        'address',
        'bio',
        'password',
        'role',
        'referral_code',
        'permissions',
        'profile_image',
        'status',
        'is_profile_complete',
        'is_online',
        'last_active',
        'web_is_online',
        'web_last_active',
        'current_web_session_id',
        'last_web_login_at',
        'must_change_password',
        'password_changed_at',
        'created_by',
        'remember_token',
        'reset_password_token',
        'reset_password_token_expires_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'reset_password_token',
    ];

    protected function casts(): array
    {
        return [
            'status' => 'boolean',
            'is_profile_complete' => 'boolean',
            'is_online' => 'boolean',
            'last_active' => 'datetime',
            'web_is_online' => 'boolean',
            'web_last_active' => 'datetime',
            'must_change_password' => 'boolean',
            'password_changed_at' => 'datetime',
            'permissions' => 'array',
            'reset_password_token_expires_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
            if (empty($model->referral_code)) {
                $model->referral_code = self::generateUniqueReferralCode($model->name);
            } else {
                $model->referral_code = strtoupper(trim((string) $model->referral_code));
            }
        });

        static::updating(function ($model) {
            $originalCode = $model->getOriginal('referral_code');
            if (!empty($originalCode)) {
                // Staff referral codes are immutable once generated
                $model->referral_code = $originalCode;
            } elseif (empty($model->referral_code)) {
                $model->referral_code = self::generateUniqueReferralCode($model->name);
            }
        });
    }

    public static function generateUniqueReferralCode(?string $name = null): string
    {
        $prefix = strtoupper(preg_replace('/[^A-Za-z]/', '', (string) $name));
        $prefix = substr($prefix !== '' ? $prefix : 'AT', 0, 2);
        if (strlen($prefix) < 2) {
            $prefix = str_pad($prefix, 2, 'X');
        }

        do {
            $code = 'ATS-' . $prefix . strtoupper(Str::random(4));
        } while (self::withTrashed()->where('referral_code', $code)->exists());

        return $code;
    }

    public static function findByReferralCode(?string $code): ?self
    {
        $normalized = strtoupper(trim((string) $code));
        if ($normalized === '') {
            return null;
        }

        return self::where('status', 1)
            ->whereRaw('UPPER(referral_code) = ?', [$normalized])
            ->first();
    }

    // Role helper methods (Ye missing the, isliye error aaya)
    public function isSuperAdmin(): bool
    {
        return $this->role === 'super_admin';
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isTeamMember(): bool
    {
        return $this->role === 'team_member';
    }

    /**
     * Generate a strong, readable temporary password for new staff or SuperAdmin reset.
     */
    public static function generateTemporaryPassword(): string
    {
        $upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        $lower = 'abcdefghjkmnpqrstuvwxyz';
        $digits = '23456789';
        $symbols = '@#$!';

        $chars = [
            $upper[random_int(0, strlen($upper) - 1)],
            $upper[random_int(0, strlen($upper) - 1)],
            $lower[random_int(0, strlen($lower) - 1)],
            $lower[random_int(0, strlen($lower) - 1)],
            $lower[random_int(0, strlen($lower) - 1)],
            $symbols[random_int(0, strlen($symbols) - 1)],
            $digits[random_int(0, strlen($digits) - 1)],
            $digits[random_int(0, strlen($digits) - 1)],
            $digits[random_int(0, strlen($digits) - 1)],
            $lower[random_int(0, strlen($lower) - 1)],
        ];
        shuffle($chars);

        return implode('', $chars);
    }

    /**
     * Missing required admin/team profile fields (single source of truth).
     */
    public function missingProfileFields(): array
    {
        $missing = [];
        if (trim((string) $this->name) === '') {
            $missing[] = 'name';
        }
        if (trim((string) $this->email) === '') {
            $missing[] = 'email';
        }
        $phoneDigits = preg_replace('/\D/', '', (string) $this->phone);
        if (strlen($phoneDigits) < 10) {
            $missing[] = 'phone';
        }
        if (trim((string) $this->city) === '') {
            $missing[] = 'city';
        }
        if (trim((string) $this->designation) === '') {
            $missing[] = 'designation';
        }

        return $missing;
    }

    public function isProfileComplete(): bool
    {
        return count($this->missingProfileFields()) === 0;
    }

    public function permissionList(): array
    {
        $permissions = $this->permissions;

        while (is_string($permissions)) {
            $decoded = json_decode($permissions, true);
            if (!is_array($decoded)) {
                return [];
            }
            $permissions = $decoded;
        }

        $list = is_array($permissions) ? array_values(array_filter($permissions, 'is_string')) : [];

        // 1. Admin role gets default view permissions
        if ($this->role === 'admin') {
            $defaultAdminPermissions = [
                'view_jobs',
                'view_applications',
                'view_users',
                'add_users',
                'view_companies',
                'view_client_companies',
                'view_categories',
                'view_subcategories',
                'view_skills',
                'view_interviews',
                'view_recruiter_pipeline',
                'view_lineups',
                'create_lineups',
                'manage_joining_forms',
                'view_hr_documents',
                'view_partners',
                'view_settings',
                'view_tasks',
                'view_team_member',
                'create_team_member',
                'edit_team_member',
                'status_team_member',
                'delete_team_member',
            ];
            $list = array_values(array_unique(array_merge($list, $defaultAdminPermissions)));
        }

        // 2. Team member role can NEVER have staff management or Client Company write permissions,
        //    but always gets Lineup & Joining Form access.
        if ($this->role === 'team_member') {
            $list = array_values(array_unique(array_merge($list, [
                'view_lineups',
                'create_lineups',
                'manage_joining_forms',
                'view_recruiter_pipeline',
            ])));
            $staffPerms = [
                'view_team_member',
                'create_team_member',
                'edit_team_member',
                'status_team_member',
                'delete_team_member',
                'create_client_companies',
                'edit_client_companies',
                'status_client_companies',
                'delete_client_companies',
            ];
            $list = array_values(array_diff($list, $staffPerms));
        }

        // 3. If a job post is assigned to this member, auto grant view, edit/status, and task assignment rights
        try {
            if (!empty($this->id) && \App\Models\JobPost::where('assigned_to', $this->id)->exists()) {
                $autoAssignedPerms = [
                    'view_jobs',
                    'view_tasks',
                    'assign_tasks',
                    'status_tasks',
                    'approve_jobs',
                    'reject_jobs',
                    'hold_jobs',
                    'deactivate_jobs',
                    'view_applications',
                    'view_all_applications',
                    'update_application_status',
                ];
                $list = array_values(array_unique(array_merge($list, $autoAssignedPerms)));
            }
        } catch (\Throwable $e) {
            // Ignore if table not yet migrated
        }

        return $list;
    }

    // Relationships
    public function creator()
    {
        return $this->belongsTo(Admin::class, 'created_by');
    }

    public function createdStaff()
    {
        return $this->hasMany(Admin::class, 'created_by');
    }

    public function assignedTasks()
    {
        return $this->hasMany(Task::class, 'member_id');
    }

    public function referredUsers()
    {
        return $this->hasMany(User::class, 'referred_by_admin_id');
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }
}
