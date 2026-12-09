<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('job_candidate_contacts')) {
            Schema::create('job_candidate_contacts', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->foreignId('job_post_id')->constrained('job_posts')->cascadeOnDelete();
                $table->uuid('job_uuid')->nullable()->index();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->uuid('candidate_uuid')->nullable()->index();
                $table->string('candidate_name')->nullable();
                $table->string('candidate_phone', 40)->nullable();
                $table->foreignId('unlocked_by')->nullable()->constrained('admins')->nullOnDelete();
                $table->string('unlocked_by_name')->nullable();
                $table->timestamp('unlocked_at')->nullable();
                $table->timestamp('whatsapp_clicked_at')->nullable();
                $table->timestamp('call_clicked_at')->nullable();
                $table->string('last_channel', 30)->default('unlock'); // unlock, whatsapp, call, both
                $table->unsignedInteger('contact_count')->default(1);
                $table->string('response_status', 40)->default('pending'); // pending, interested, call_back, not_picked, not_interested, switched_off, wrong_number, scheduled
                $table->text('response_remark')->nullable();
                $table->unsignedBigInteger('response_updated_by')->nullable();
                $table->string('response_updated_by_name')->nullable();
                $table->timestamp('response_updated_at')->nullable();
                $table->timestamps();

                $table->unique(['job_post_id', 'user_id'], 'job_candidate_contact_unique');
                $table->index(['job_post_id', 'response_status'], 'job_contact_post_status_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('job_candidate_contacts');
    }
};
