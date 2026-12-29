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
                if (!Schema::hasColumn('contact_messages', 'replied_by_uuid')) {
                    $table->char('replied_by_uuid', 36)->nullable()->after('replied_at')->index();
                }
            });
        }

        if (!Schema::hasTable('contact_message_replies')) {
            Schema::create('contact_message_replies', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->char('contact_message_uuid', 36)->index();
                $table->char('admin_uuid', 36)->nullable()->index();
                $table->string('to_email');
                $table->string('subject');
                $table->text('body');
                $table->string('status', 30)->default('sent');
                $table->text('error_message')->nullable();
                $table->timestamps();

                $table->index(['contact_message_uuid', 'created_at'], 'cmr_msg_uuid_created_idx');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_message_replies');
        if (Schema::hasTable('contact_messages')) {
            Schema::table('contact_messages', function (Blueprint $table) {
                foreach (['replied_by_uuid', 'replied_at', 'status'] as $col) {
                    if (Schema::hasColumn('contact_messages', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
