<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Keep existing `companies` table pure for job employer companies
        if (Schema::hasTable('company_hrs')) {
            Schema::dropIfExists('company_hrs');
        }
        if (Schema::hasTable('companies')) {
            Schema::table('companies', function (Blueprint $table) {
                $cols = array_filter(['state', 'city', 'area'], fn($c) => Schema::hasColumn('companies', $c));
                if (!empty($cols)) {
                    $table->dropColumn(array_values($cols));
                }
            });
        }

        // Dedicated `client_companies` table
        if (!Schema::hasTable('client_companies')) {
            Schema::create('client_companies', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->string('name');
                $table->string('slug')->unique();
                $table->string('state')->nullable()->index();
                $table->string('city')->nullable()->index();
                $table->string('area')->nullable()->index();
                $table->text('address')->nullable();
                $table->string('website')->nullable();
                $table->string('industry')->nullable();
                $table->text('notes')->nullable();
                $table->enum('status', ['active', 'inactive'])->default('active');
                $table->unsignedBigInteger('created_by')->nullable();
                $table->timestamps();
            });
        }

        // Dedicated `client_company_hrs` table (Multiple HRs per client company)
        if (!Schema::hasTable('client_company_hrs')) {
            Schema::create('client_company_hrs', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->unsignedBigInteger('client_company_id')->index();
                $table->string('client_company_uuid')->index();
                $table->string('name');
                $table->string('phone', 50)->nullable();
                $table->string('email')->nullable();
                $table->string('designation')->nullable();
                $table->string('state')->nullable()->index();
                $table->string('city')->nullable()->index();
                $table->string('area')->nullable()->index();
                $table->boolean('is_primary')->default(false);
                $table->text('notes')->nullable();
                $table->enum('status', ['active', 'inactive'])->default('active');
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('client_company_hrs');
        Schema::dropIfExists('client_companies');
    }
};
