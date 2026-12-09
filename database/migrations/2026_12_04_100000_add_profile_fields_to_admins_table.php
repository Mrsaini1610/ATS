<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admins', function (Blueprint $table) {
            if (!Schema::hasColumn('admins', 'city')) {
                $table->string('city', 120)->nullable()->after('phone');
            }
            if (!Schema::hasColumn('admins', 'designation')) {
                $table->string('designation', 120)->nullable()->after('city');
            }
            if (!Schema::hasColumn('admins', 'address')) {
                $table->string('address', 255)->nullable()->after('designation');
            }
            if (!Schema::hasColumn('admins', 'bio')) {
                $table->text('bio')->nullable()->after('address');
            }
            if (!Schema::hasColumn('admins', 'is_profile_complete')) {
                $table->boolean('is_profile_complete')->default(false)->after('status');
            }
            if (!Schema::hasColumn('admins', 'password_changed_at')) {
                $table->timestamp('password_changed_at')->nullable()->after('must_change_password');
            }
        });
    }

    public function down(): void
    {
        Schema::table('admins', function (Blueprint $table) {
            $cols = array_values(array_filter([
                Schema::hasColumn('admins', 'city') ? 'city' : null,
                Schema::hasColumn('admins', 'designation') ? 'designation' : null,
                Schema::hasColumn('admins', 'address') ? 'address' : null,
                Schema::hasColumn('admins', 'bio') ? 'bio' : null,
                Schema::hasColumn('admins', 'is_profile_complete') ? 'is_profile_complete' : null,
                Schema::hasColumn('admins', 'password_changed_at') ? 'password_changed_at' : null,
            ]));
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
