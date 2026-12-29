<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('candidate_lineups')) {
            Schema::table('candidate_lineups', function (Blueprint $table) {
                if (!Schema::hasColumn('candidate_lineups', 'referred_by_admin_id')) {
                    $table->unsignedBigInteger('referred_by_admin_id')->nullable()->after('owner_admin_id')->index();
                }
                if (!Schema::hasColumn('candidate_lineups', 'referral_code')) {
                    $table->string('referral_code', 32)->nullable()->after('referred_by_admin_id');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('candidate_lineups')) {
            Schema::table('candidate_lineups', function (Blueprint $table) {
                foreach (['referral_code', 'referred_by_admin_id'] as $col) {
                    if (Schema::hasColumn('candidate_lineups', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
