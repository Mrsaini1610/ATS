<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('interviews') && !Schema::hasColumn('interviews', 'result')) {
            Schema::table('interviews', function (Blueprint $table) {
                $table->string('result', 30)->default('pending')->after('status');
                $table->timestamp('result_updated_at')->nullable()->after('result');
                $table->unsignedBigInteger('result_updated_by')->nullable()->after('result_updated_at');
            });
        }

        if (Schema::hasTable('job_posts')) {
            Schema::table('job_posts', function (Blueprint $table) {
                if (!Schema::hasColumn('job_posts', 'required_documents')) {
                    $table->text('required_documents')->nullable()->after('perks');
                }
                if (!Schema::hasColumn('job_posts', 'offer_letter_terms')) {
                    $table->text('offer_letter_terms')->nullable()->after('required_documents');
                }
            });
        }

        if (Schema::hasTable('job_applications')) {
            Schema::table('job_applications', function (Blueprint $table) {
                if (!Schema::hasColumn('job_applications', 'document_upload_token')) {
                    $table->string('document_upload_token', 100)->nullable()->unique()->after('interview_confirmed_at');
                }
                if (!Schema::hasColumn('job_applications', 'document_link_generated_at')) {
                    $table->timestamp('document_link_generated_at')->nullable()->after('document_upload_token');
                }
                if (!Schema::hasColumn('job_applications', 'document_link_expires_at')) {
                    $table->timestamp('document_link_expires_at')->nullable()->after('document_link_generated_at');
                }
                if (!Schema::hasColumn('job_applications', 'documents_status')) {
                    $table->string('documents_status', 40)->default('not_requested')->after('document_link_expires_at');
                }
                if (!Schema::hasColumn('job_applications', 'documents_reviewed_by')) {
                    $table->unsignedBigInteger('documents_reviewed_by')->nullable()->after('documents_status');
                }
                if (!Schema::hasColumn('job_applications', 'documents_reviewed_at')) {
                    $table->timestamp('documents_reviewed_at')->nullable()->after('documents_reviewed_by');
                }
                if (!Schema::hasColumn('job_applications', 'documents_review_notes')) {
                    $table->text('documents_review_notes')->nullable()->after('documents_reviewed_at');
                }
            });
        }

        if (!Schema::hasTable('candidate_documents')) {
            Schema::create('candidate_documents', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->foreignId('application_id')->constrained('job_applications')->cascadeOnDelete();
                $table->string('application_uuid', 100)->nullable()->index();
                $table->unsignedBigInteger('candidate_id')->nullable()->index();
                $table->string('document_type', 120);
                $table->string('file_name', 255);
                $table->string('file_path', 500);
                $table->string('mime_type', 120)->nullable();
                $table->unsignedBigInteger('file_size')->nullable();
                $table->string('status', 40)->default('pending'); // pending, approved, rejected
                $table->text('rejection_reason')->nullable();
                $table->unsignedBigInteger('reviewed_by')->nullable();
                $table->timestamp('reviewed_at')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('candidate_documents');

        if (Schema::hasTable('job_applications')) {
            Schema::table('job_applications', function (Blueprint $table) {
                $cols = [
                    'document_upload_token',
                    'document_link_generated_at',
                    'document_link_expires_at',
                    'documents_status',
                    'documents_reviewed_by',
                    'documents_reviewed_at',
                    'documents_review_notes',
                ];
                foreach ($cols as $col) {
                    if (Schema::hasColumn('job_applications', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('job_posts')) {
            Schema::table('job_posts', function (Blueprint $table) {
                foreach (['required_documents', 'offer_letter_terms'] as $col) {
                    if (Schema::hasColumn('job_posts', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('interviews')) {
            Schema::table('interviews', function (Blueprint $table) {
                foreach (['result', 'result_updated_at', 'result_updated_by'] as $col) {
                    if (Schema::hasColumn('interviews', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
