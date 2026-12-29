<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('candidate_lineups')) {
            Schema::create('candidate_lineups', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->unsignedBigInteger('user_id')->nullable()->index();
                $table->unsignedBigInteger('created_by')->index();
                $table->unsignedBigInteger('owner_admin_id')->nullable()->index();
                $table->string('name');
                $table->string('phone', 20)->index();
                $table->string('email')->nullable()->index();
                $table->date('dob')->nullable();
                $table->string('gender', 30)->nullable();
                $table->string('qualification')->nullable();
                $table->string('job_title')->nullable();
                $table->string('experience')->nullable();
                $table->string('category')->nullable();
                $table->json('skills')->nullable();
                $table->string('state')->nullable();
                $table->string('city')->nullable();
                $table->string('area')->nullable();
                $table->string('company_name')->nullable();
                $table->date('lineup_date')->nullable();
                $table->string('status', 40)->default('lined_up');
                $table->text('remarks')->nullable();
                $table->timestamps();
            });
        }

        if (Schema::hasTable('candidate_joinings')) {
            Schema::table('candidate_joinings', function (Blueprint $table) {
                if (!Schema::hasColumn('candidate_joinings', 'lineup_id')) {
                    $table->unsignedBigInteger('lineup_id')->nullable()->after('interview_uuid')->index();
                }
                if (!Schema::hasColumn('candidate_joinings', 'lineup_uuid')) {
                    $table->string('lineup_uuid')->nullable()->after('lineup_id');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('candidate_joinings')) {
            Schema::table('candidate_joinings', function (Blueprint $table) {
                foreach (['lineup_uuid', 'lineup_id'] as $col) {
                    if (Schema::hasColumn('candidate_joinings', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
        Schema::dropIfExists('candidate_lineups');
    }
};
