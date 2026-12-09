<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('admins', function (Blueprint $table) {
            if (!Schema::hasColumn('admins', 'referral_code')) {
                $table->string('referral_code', 32)->nullable()->unique()->after('role');
            }
        });

        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'referral_code_used')) {
                $table->string('referral_code_used', 32)->nullable()->index()->after('created_by');
            }
            if (!Schema::hasColumn('users', 'referred_by_admin_id')) {
                $table->unsignedBigInteger('referred_by_admin_id')->nullable()->index()->after('referral_code_used');
            }
            if (!Schema::hasColumn('users', 'referral_filled_by_admin_id')) {
                $table->unsignedBigInteger('referral_filled_by_admin_id')->nullable()->after('referred_by_admin_id');
            }
            if (!Schema::hasColumn('users', 'referred_at')) {
                $table->timestamp('referred_at')->nullable()->after('referral_filled_by_admin_id');
            }
        });

        // Backfill unique referral codes for all existing admins / team members
        $existingAdmins = DB::table('admins')->whereNull('referral_code')->get(['id', 'name']);
        foreach ($existingAdmins as $adm) {
            $prefix = strtoupper(preg_replace('/[^A-Za-z]/', '', (string) $adm->name));
            $prefix = substr($prefix !== '' ? $prefix : 'AT', 0, 2);
            if (strlen($prefix) < 2) {
                $prefix = str_pad($prefix, 2, 'X');
            }

            do {
                $code = 'ATS-' . $prefix . strtoupper(Str::random(4));
            } while (DB::table('admins')->where('referral_code', $code)->exists());

            DB::table('admins')->where('id', $adm->id)->update(['referral_code' => $code]);
        }
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $cols = array_filter([
                Schema::hasColumn('users', 'referred_at') ? 'referred_at' : null,
                Schema::hasColumn('users', 'referral_filled_by_admin_id') ? 'referral_filled_by_admin_id' : null,
                Schema::hasColumn('users', 'referred_by_admin_id') ? 'referred_by_admin_id' : null,
                Schema::hasColumn('users', 'referral_code_used') ? 'referral_code_used' : null,
            ]);
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('admins', function (Blueprint $table) {
            if (Schema::hasColumn('admins', 'referral_code')) {
                $table->dropUnique(['referral_code']);
                $table->dropColumn('referral_code');
            }
        });
    }
};
