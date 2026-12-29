<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('contact_messages')) {
            Schema::table('contact_messages', function (Blueprint $table) {
                if (!Schema::hasColumn('contact_messages', 'status')) {
                    $table->string('status', 30)->default('pending')->after('is_read');
                }
                if (!Schema::hasColumn('contact_messages', 'replied_at')) {
                    $table->timestamp('replied_at')->nullable()->after('status');
                }
                if (!Schema::hasColumn('contact_messages', 'replied_by')) {
                    $table->unsignedBigInteger('replied_by')->nullable()->after('replied_at');
                }
            });
        }

        if (!Schema::hasTable('contact_message_replies')) {
            Schema::create('contact_message_replies', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->foreignId('contact_message_id')->constrained('contact_messages')->cascadeOnDelete();
                $table->unsignedBigInteger('admin_id')->nullable();
                $table->string('to_email');
                $table->string('subject');
                $table->text('body');
                $table->string('status', 30)->default('sent');
                $table->text('error_message')->nullable();
                $table->timestamps();

                $table->index(['contact_message_id', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_message_replies');
        if (Schema::hasTable('contact_messages')) {
            Schema::table('contact_messages', function (Blueprint $table) {
                foreach (['replied_by', 'replied_at', 'status'] as $col) {
                    if (Schema::hasColumn('contact_messages', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
