<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (!Schema::hasColumn('users', 'is_lineup')) {
                    $table->boolean('is_lineup')->default(false)->after('created_by')->index();
                }
                if (!Schema::hasColumn('users', 'lineup_created_by_uuid')) {
                    $table->char('lineup_created_by_uuid', 36)->nullable()->after('is_lineup')->index();
                }
                if (!Schema::hasColumn('users', 'lineup_owner_admin_uuid')) {
                    $table->char('lineup_owner_admin_uuid', 36)->nullable()->after('lineup_created_by_uuid')->index();
                }
                if (!Schema::hasColumn('users', 'lineup_company_name')) {
                    $table->string('lineup_company_name')->nullable()->after('lineup_owner_admin_uuid');
                }
                if (!Schema::hasColumn('users', 'lineup_category')) {
                    $table->string('lineup_category')->nullable()->after('lineup_company_name');
                }
                if (!Schema::hasColumn('users', 'lineup_date')) {
                    $table->date('lineup_date')->nullable()->after('lineup_category');
                }
                if (!Schema::hasColumn('users', 'lineup_status')) {
                    $table->string('lineup_status', 40)->nullable()->after('lineup_date');
                }
                if (!Schema::hasColumn('users', 'lineup_remarks')) {
                    $table->text('lineup_remarks')->nullable()->after('lineup_status');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                foreach ([
                    'lineup_remarks',
                    'lineup_status',
                    'lineup_date',
                    'lineup_category',
                    'lineup_company_name',
                    'lineup_owner_admin_uuid',
                    'lineup_created_by_uuid',
                    'is_lineup',
                ] as $col) {
                    if (Schema::hasColumn('users', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
