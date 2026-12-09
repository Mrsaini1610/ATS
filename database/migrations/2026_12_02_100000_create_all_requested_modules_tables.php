<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Custom sort order for Categories
        if (Schema::hasTable('categories') && !Schema::hasColumn('categories', 'sort_order')) {
            Schema::table('categories', function (Blueprint $table) {
                $table->integer('sort_order')->default(0)->after('status')->index();
            });

            $cats = DB::table('categories')->orderBy('id', 'asc')->pluck('id');
            $order = 1;
            foreach ($cats as $id) {
                DB::table('categories')->where('id', $id)->update(['sort_order' => $order++]);
            }
        }

        // 2. Client / Company State, City, Area
        if (Schema::hasTable('companies')) {
            Schema::table('companies', function (Blueprint $table) {
                if (!Schema::hasColumn('companies', 'state')) {
                    $table->string('state')->nullable()->after('location');
                }
                if (!Schema::hasColumn('companies', 'city')) {
                    $table->string('city')->nullable()->after('state');
                }
                if (!Schema::hasColumn('companies', 'area')) {
                    $table->string('area')->nullable()->after('city');
                }
            });
        }

        // 3. Multiple HRs per Company (with optional location override per HR/branch)
        if (!Schema::hasTable('company_hrs')) {
            Schema::create('company_hrs', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->unsignedBigInteger('company_id')->nullable()->index();
                $table->string('company_uuid')->nullable()->index();
                $table->string('name');
                $table->string('phone', 50)->nullable();
                $table->string('email')->nullable();
                $table->string('designation')->nullable();
                $table->string('state')->nullable();
                $table->string('city')->nullable();
                $table->string('area')->nullable();
                $table->boolean('is_primary')->default(false);
                $table->text('notes')->nullable();
                $table->enum('status', ['active', 'inactive'])->default('active');
                $table->timestamps();
            });
        }

        // 4. Interview Recruiter Tracking fields
        if (Schema::hasTable('interviews')) {
            Schema::table('interviews', function (Blueprint $table) {
                if (!Schema::hasColumn('interviews', 'recruiter_id')) {
                    $table->unsignedBigInteger('recruiter_id')->nullable()->after('scheduled_by')->index();
                }
                if (!Schema::hasColumn('interviews', 'recruiter_name')) {
                    $table->string('recruiter_name')->nullable()->after('recruiter_id');
                }
                if (!Schema::hasColumn('interviews', 'company_uuid')) {
                    $table->string('company_uuid')->nullable()->after('company')->index();
                }
                if (!Schema::hasColumn('interviews', 'lineup_date')) {
                    $table->date('lineup_date')->nullable()->after('scheduled_at')->index();
                }
            });
        }

        // 5. Joining Form Records (Recruiter -> Lineup -> Pass -> Joining)
        if (!Schema::hasTable('candidate_joinings')) {
            Schema::create('candidate_joinings', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->unsignedBigInteger('interview_id')->nullable()->index();
                $table->string('interview_uuid')->nullable()->index();
                $table->unsignedBigInteger('application_id')->nullable()->index();
                $table->string('application_uuid')->nullable()->index();
                $table->unsignedBigInteger('candidate_id')->nullable()->index();
                $table->string('candidate_uuid')->nullable()->index();
                $table->string('candidate_name');
                $table->string('candidate_phone', 50)->nullable();
                $table->string('candidate_email')->nullable();
                $table->unsignedBigInteger('recruiter_id')->nullable()->index();
                $table->string('recruiter_name')->nullable();
                $table->unsignedBigInteger('company_id')->nullable()->index();
                $table->string('company_uuid')->nullable()->index();
                $table->string('company_name');
                $table->unsignedBigInteger('job_id')->nullable()->index();
                $table->string('job_uuid')->nullable()->index();
                $table->string('job_title')->nullable();
                $table->string('designation')->nullable();
                $table->string('employee_code', 100)->nullable();
                $table->string('salary_package')->nullable();
                $table->date('joining_date')->nullable()->index();
                $table->string('work_location')->nullable();
                $table->enum('joining_status', ['pending_joining', 'offer_accepted', 'joined', 'backed_out'])
                    ->default('joined')
                    ->index();
                $table->text('remarks')->nullable();
                $table->unsignedBigInteger('recorded_by')->nullable();
                $table->timestamps();
            });
        }

        // 6. Salary Slips (Candidate-wise & Company-wise + PDF + Mail)
        if (!Schema::hasTable('salary_slips')) {
            Schema::create('salary_slips', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->string('slip_number', 100)->unique();
                $table->unsignedBigInteger('candidate_id')->nullable()->index();
                $table->string('candidate_uuid')->nullable()->index();
                $table->string('candidate_name');
                $table->string('candidate_email')->nullable();
                $table->string('candidate_phone', 50)->nullable();
                $table->string('employee_code', 100)->nullable();
                $table->string('designation')->nullable();
                $table->string('department')->nullable();
                $table->unsignedBigInteger('company_id')->nullable()->index();
                $table->string('company_uuid')->nullable()->index();
                $table->string('company_name');
                $table->text('company_address')->nullable();
                $table->string('company_logo')->nullable();
                $table->unsignedTinyInteger('month');
                $table->unsignedSmallInteger('year');
                $table->string('pay_period')->nullable();
                $table->decimal('working_days', 5, 1)->default(30);
                $table->decimal('paid_days', 5, 1)->default(30);
                $table->decimal('basic_salary', 12, 2)->default(0);
                $table->decimal('hra', 12, 2)->default(0);
                $table->decimal('conveyance', 12, 2)->default(0);
                $table->decimal('special_allowance', 12, 2)->default(0);
                $table->decimal('bonus', 12, 2)->default(0);
                $table->decimal('gross_salary', 12, 2)->default(0);
                $table->decimal('pf_deduction', 12, 2)->default(0);
                $table->decimal('esi_deduction', 12, 2)->default(0);
                $table->decimal('tds_deduction', 12, 2)->default(0);
                $table->decimal('other_deductions', 12, 2)->default(0);
                $table->decimal('total_deductions', 12, 2)->default(0);
                $table->decimal('net_salary', 12, 2)->default(0);
                $table->string('bank_name')->nullable();
                $table->string('account_number', 100)->nullable();
                $table->string('pan_number', 50)->nullable();
                $table->string('uan_number', 50)->nullable();
                $table->text('remarks')->nullable();
                $table->string('pdf_path')->nullable();
                $table->timestamp('email_sent_at')->nullable();
                $table->unsignedBigInteger('generated_by')->nullable();
                $table->timestamps();
            });
        }

        // 7. Experience Letters (Candidate-wise & Company-wise + PDF + Mail)
        if (!Schema::hasTable('experience_letters')) {
            Schema::create('experience_letters', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->string('letter_number', 100)->unique();
                $table->unsignedBigInteger('candidate_id')->nullable()->index();
                $table->string('candidate_uuid')->nullable()->index();
                $table->string('candidate_name');
                $table->string('candidate_email')->nullable();
                $table->string('candidate_phone', 50)->nullable();
                $table->string('employee_code', 100)->nullable();
                $table->string('designation');
                $table->string('department')->nullable();
                $table->unsignedBigInteger('company_id')->nullable()->index();
                $table->string('company_uuid')->nullable()->index();
                $table->string('company_name');
                $table->text('company_address')->nullable();
                $table->string('company_logo')->nullable();
                $table->date('joining_date');
                $table->date('relieving_date');
                $table->date('issue_date')->nullable();
                $table->text('performance_remarks')->nullable();
                $table->text('responsibilities_summary')->nullable();
                $table->string('signatory_name')->nullable();
                $table->string('signatory_designation')->nullable();
                $table->string('pdf_path')->nullable();
                $table->timestamp('email_sent_at')->nullable();
                $table->unsignedBigInteger('generated_by')->nullable();
                $table->timestamps();
            });
        }

        // 8. ATS Partners (Homepage "ATS Partners" Showcase)
        if (!Schema::hasTable('ats_partners')) {
            Schema::create('ats_partners', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->string('name');
                $table->string('logo')->nullable();
                $table->string('website_url')->nullable();
                $table->integer('sort_order')->default(0)->index();
                $table->enum('status', ['active', 'inactive'])->default('active');
                $table->unsignedBigInteger('created_by')->nullable();
                $table->timestamps();
            });
        }

        // 9. Ensure baseline site_settings key-value defaults exist
        if (Schema::hasTable('site_settings')) {
            $defaults = [
                'whatsapp_channel_url'    => 'https://whatsapp.com/channel/',
                'enable_whatsapp_channel' => '1',
                'facebook_url'            => '#',
                'instagram_url'           => '#',
                'twitter_url'             => '#',
                'linkedin_url'            => '#',
                'site_email'              => 'support@atstechnologyhiring.com',
                'site_phone'              => '+91 98765 43210',
                'site_address'            => 'Jaipur, Rajasthan, India',
            ];
            $now = now();
            foreach ($defaults as $key => $val) {
                if (!DB::table('site_settings')->where('key', $key)->exists()) {
                    DB::table('site_settings')->insert([
                        'key'        => $key,
                        'value'      => $val,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('ats_partners');
        Schema::dropIfExists('experience_letters');
        Schema::dropIfExists('salary_slips');
        Schema::dropIfExists('candidate_joinings');
        Schema::dropIfExists('company_hrs');
    }
};
