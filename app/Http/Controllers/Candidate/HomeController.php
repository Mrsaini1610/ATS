<?php

namespace App\Http\Controllers\Candidate;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\JobPost;
use App\Models\Member;
use App\Models\Company;
use App\Models\Category;
use App\Models\Skill;
use App\Models\JobApplication;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Carbon\Carbon;
use App\Services\AuditLogService;

class HomeController extends Controller
{
    public function index(Request $request)
    {
        JobPost::autoDeactivateExpiredPosts();

        // Track page visit in audit logs (candidate or guest)
        AuditLogService::logPageView('Home Page', '/');

        $user = Auth::guard('web')->user();

        // 1. Stats Data (Dynamic)
        $stats = [
            'activeJobs'  => JobPost::activeForCandidate()->count(),
            'companies'   => Company::where('status', 'active')->count() ?: (JobPost::activeForCandidate()->distinct('company')->whereNotNull('company')->count('company') ?: 0),
            'jobSeekers'  => \App\Models\User::count() ?: 1250,
            'successRate' => '95%',
        ];

        // 2. Recent Jobs (Latest active jobs in descending order)
        $recentJobsQuery = JobPost::with(['category'])
            ->activeForCandidate()
            ->orderByDesc('id')
            ->take(6);

        $recentJobs = $this->attachApplicationStatus($recentJobsQuery->get());
        $recentJobs = $this->formatJobsData($recentJobs);

        // 3. Recommended Jobs for Logged-in Candidate (Profile Matching)
        $recommendedJobs = [];
        $isLoggedIn = !empty($user);

        if ($user) {
            $candidateTitle = strtolower(trim($user->latestExperience?->designation ?: ($user->category?->name ?: '')));
            $candidateSkills = is_array($user->skills) ? $user->skills : (json_decode($user->skills, true) ?: []);
            $candidateExp = (float) ($user->total_experience_years ?: 0);
            $candidateCity = strtolower(trim($user->city ?: ''));
            $candidateAddress = strtolower(trim($user->address ?: ''));

            // Candidate applied job IDs (exclude from recommendations)
            $appliedJobIds = \App\Models\JobApplication::where('candidate_id', $user->id)
                ->orWhere('candidate_uuid', $user->uuid)
                ->pluck('job_id')
                ->map(fn($id) => (string) $id)
                ->toArray();

            $candidateEdu = $user->getEducationLevel();
            $candidateLevel = (int) ($candidateEdu['level'] ?? 0);

            // Fetch active jobs, strictly filtering out already applied jobs and jobs where candidate is ineligible
            $allActiveJobs = JobPost::with(['category'])
                ->activeForCandidate()
                ->get()
                ->filter(function ($job) use ($appliedJobIds, $candidateLevel) {
                    // 1. Exclude already applied jobs
                    if (in_array((string) $job->id, $appliedJobIds) || in_array((string) $job->uuid, $appliedJobIds)) {
                        return false;
                    }

                    // 2. Exclude jobs where candidate's qualification is strictly below required minimum qualification
                    if ($candidateLevel > 0) {
                        $minQual = $job->getMinimumQualification();
                        $minLevel = (int) ($minQual['level'] ?? 0);
                        if ($minLevel > 0 && $candidateLevel < $minLevel) {
                            return false;
                        }
                    }

                    return true;
                });

            $scoredJobs = $allActiveJobs->map(function ($job) use ($user, $candidateTitle, $candidateSkills, $candidateExp, $candidateCity, $candidateAddress) {
                $score = 0;
                $matchReasons = [];

                // 3a. Skills Match (up to 35 points)
                $jobSkills = is_array($job->skills) ? $job->skills : (json_decode($job->skills, true) ?: []);
                if (!empty($candidateSkills) && !empty($jobSkills)) {
                    $matchingSkills = array_uintersect($candidateSkills, $jobSkills, 'strcasecmp');
                    $matchCount = count($matchingSkills);
                    if ($matchCount > 0) {
                        $ratio = min(1, $matchCount / max(1, count($jobSkills)));
                        $score += round($ratio * 35);
                        $matchReasons[] = $matchCount . ' Skill' . ($matchCount > 1 ? 's' : '') . ' Match';
                    }
                } else {
                    $score += 15;
                }

                // 3b. Title & Category Match (up to 30 points)
                if (!empty($candidateTitle)) {
                    if (stripos($job->title, $candidateTitle) !== false || stripos($candidateTitle, $job->title) !== false) {
                        $score += 30;
                        $matchReasons[] = 'Role Match';
                    } elseif ($user->category_id && $job->category_id == $user->category_id) {
                        $score += 25;
                        $matchReasons[] = 'Category Match';
                    }
                } elseif ($user->category_id && $job->category_id == $user->category_id) {
                    $score += 25;
                    $matchReasons[] = 'Category Match';
                } else {
                    $score += 15;
                }

                // 3c. Experience Match (up to 20 points)
                $expType = $job->experience;
                if ($expType === 'Fresher Only') {
                    if ($candidateExp <= 0.5) {
                        $score += 20;
                        $matchReasons[] = 'Fresher Suitable';
                    } else {
                        $score += 10;
                    }
                } elseif ($expType === 'Any') {
                    $score += 20;
                    $matchReasons[] = 'Any Experience';
                } else {
                    $minExp = (float) $job->min_experience;
                    $maxExp = (float) ($job->max_experience ?: 99);
                    if ($candidateExp >= $minExp && $candidateExp <= $maxExp) {
                        $score += 20;
                        $matchReasons[] = 'Exp: ' . $candidateExp . ' Yrs';
                    } elseif ($candidateExp >= max(0, $minExp - 1)) {
                        $score += 12;
                    } else {
                        $score += 5;
                    }
                }

                // 3d. Location / Area Match (up to 15 points)
                $jobLoc = strtolower(trim($job->location ?: ''));
                if (!empty($candidateCity) && (stripos($jobLoc, $candidateCity) !== false || stripos($candidateCity, $jobLoc) !== false)) {
                    $score += 15;
                    $matchReasons[] = ucfirst($candidateCity) . ' Location';
                } elseif (!empty($candidateAddress) && stripos($jobLoc, $candidateAddress) !== false) {
                    $score += 15;
                    $matchReasons[] = 'Area Match';
                } else {
                    $score += 5;
                }

                $finalPercent = min(98, max(55, $score));
                $job->match_percent = $finalPercent;
                $job->match_reasons = !empty($matchReasons) ? $matchReasons : ['Profile Suitable'];

                return $job;
            });

            $recommendedJobs = $scoredJobs->sortByDesc('match_percent')->take(6)->values();
            $recommendedJobs = $this->attachApplicationStatus($recommendedJobs);
            $recommendedJobs = $this->formatJobsData($recommendedJobs);
        }

        // 4. Dynamic Categories with Job Count and Subcategories (Only categories with active job posts)
        $categoryQuery = Category::query();
        if (Schema::hasColumn('categories', 'status')) {
            $categoryQuery->whereIn('categories.status', ['active', '1', 1]);
        }

        $categories = $categoryQuery
            ->whereHas('jobPosts', function ($q) {
                $q->whereIn('job_posts.status', ['active', 'approved']);
            })
            ->withCount(['jobPosts' => function ($q) {
                $q->whereIn('job_posts.status', ['active', 'approved']);
            }])
            ->with(['subcategories' => function ($q) {
                if (Schema::hasColumn('subcategories', 'status')) {
                    $q->whereIn('status', ['active', '1', 1]);
                }
                $q->take(6);
            }])
            ->orderByRaw('CASE WHEN COALESCE(categories.sort_order, 0) > 0 THEN 0 ELSE 1 END')
            ->orderBy('categories.sort_order', 'asc')
            ->orderByDesc('job_posts_count')
            ->orderBy('categories.name', 'asc')
            ->get()
            ->filter(function ($cat) {
                return ($cat->job_posts_count ?? 0) > 0;
            })
            ->map(function ($cat) {
                return [
                    'id'            => $cat->uuid,
                    'uuid'          => $cat->uuid,
                    'label'         => $cat->name,
                    'count'         => $cat->job_posts_count ?? 0,
                    'icon'          => $cat->icon ?: '💼',
                    'subcategories' => $cat->subcategories->pluck('name')->toArray(),
                ];
            })
            ->values();

        // 5. Dynamic Top Companies List (Only companies with active posts)
        $topCompanies = Company::where('status', 'active')
            ->get()
            ->map(function ($comp) {
                $jobsCount = JobPost::where(function ($q) use ($comp) {
                        $q->where('company_uuid', $comp->uuid)
                          ->orWhere('company', $comp->name);
                    })
                    ->activeForCandidate()
                    ->count();

                $logo = $comp->logo;
                if ($logo && str_contains($logo, 'photo-1509391365360-2e959784a276')) {
                    $logo = null;
                } elseif ($logo && str_contains($logo, 'images.unsplash.com')) {
                    $logo = preg_replace('/w=\d+/', 'w=96', $logo);
                    $logo = preg_replace('/h=\d+/', 'h=96', $logo);
                    if (!str_contains($logo, 'auto=format')) {
                        $logo .= '&auto=format&q=65';
                    }
                }

                return [
                    'uuid'     => $comp->uuid,
                    'name'     => $comp->name,
                    'slug'     => $comp->slug,
                    'logo'     => $logo,
                    'industry' => $comp->company_size ?: 'Corporate Services',
                    'location' => $comp->location ?: $comp->address ?: 'India',
                    'jobs'     => $jobsCount,
                ];
            })
            ->filter(function ($comp) {
                return $comp['jobs'] > 0;
            })
            ->take(8)
            ->values();

        // If companies table has few records, merge with distinct job companies
        if ($topCompanies->count() < 4) {
            $existingNames = $topCompanies->pluck('name')->toArray();
            $jobCompanies = JobPost::select('company', DB::raw('count(*) as jobs_count'))
                ->activeForCandidate()
                ->whereNotNull('company')
                ->where('company', '!=', '')
                ->whereNotIn('company', $existingNames)
                ->groupBy('company')
                ->havingRaw('count(*) > 0')
                ->orderByDesc('jobs_count')
                ->take(8 - $topCompanies->count())
                ->get()
                ->map(function ($jc) {
                    return [
                        'uuid'     => null,
                        'name'     => $jc->company,
                        'slug'     => strtolower(preg_replace('/[^a-zA-Z0-9]+/', '-', $jc->company)),
                        'logo'     => strtoupper(substr($jc->company, 0, 2)),
                        'industry' => 'Hiring Partner',
                        'location' => 'Multiple Locations',
                        'jobs'     => $jc->jobs_count,
                    ];
                });

            $topCompanies = $topCompanies->concat($jobCompanies)->values();
        }

        // 6. Top Trending Skills
        $trendingSkills = Skill::where('status', 1)
            ->orderByRaw("CASE WHEN demand = 'high' THEN 1 WHEN demand = 'medium' THEN 2 ELSE 3 END")
            ->take(12)
            ->get()
            ->map(function ($s) {
                return [
                    'id'       => $s->uuid,
                    'uuid'     => $s->uuid,
                    'name'     => $s->name,
                    'category' => $s->category,
                    'demand'   => $s->demand ?: 'high',
                ];
            });

        // 7. Testimonials
        $testimonials = [
            [
                'id'      => 1,
                'name'    => 'Pooja Sharma',
                'role'    => 'Telecalling Specialist at TeleConnect',
                'avatar'  => 'PS',
                'content' => 'Applied to 3 verified jobs in Jaipur and got placed within 4 days with a great salary hike!',
                'rating'  => 5,
            ],
            [
                'id'      => 2,
                'name'    => 'Aman Verma',
                'role'    => 'Frontend Developer at WebCraft',
                'avatar'  => 'AV',
                'content' => 'The direct company matching and interview scheduling made my job hunt seamless and transparent.',
                'rating'  => 5,
            ],
            [
                'id'      => 3,
                'name'    => 'Ritu Singhania',
                'role'    => 'HR Executive at ProStaff',
                'avatar'  => 'RS',
                'content' => 'ATS platform gives genuine job openings with direct recruiter contact numbers.',
                'rating'  => 5,
            ],
        ];

        // 7B. ATS Partners Showcase (Dynamic from Admin -> ATS Partners)
        $partners = \App\Models\AtsPartner::where('status', 'active')
            ->orderByRaw('CASE WHEN COALESCE(sort_order, 0) > 0 THEN 0 ELSE 1 END')
            ->orderBy('sort_order', 'asc')
            ->orderBy('name', 'asc')
            ->get()
            ->map(function ($p) {
                $logoUrl = $p->logo;
                if ($logoUrl && !str_starts_with($logoUrl, 'http') && !str_starts_with($logoUrl, '/')) {
                    $logoUrl = \Illuminate\Support\Facades\Storage::disk('public')->exists($logoUrl)
                        ? asset('storage/' . $logoUrl)
                        : null;
                }
                return [
                    'uuid'        => $p->uuid,
                    'name'        => $p->name,
                    'logo'        => $logoUrl,
                    'website_url' => $p->website_url,
                ];
            })
            ->values();

        return Inertia::render('Candidate/Home', [
            'stats'           => $stats,
            'recentJobs'      => $recentJobs,
            'recommendedJobs' => $recommendedJobs,
            'isLoggedIn'      => $isLoggedIn,
            'candidateProfile'=> $isLoggedIn ? [
                'name'        => $user->full_name ?: $user->username,
                'city'        => $user->city,
                'skills'      => is_array($user->skills) ? $user->skills : (json_decode($user->skills, true) ?: []),
                'experience'  => $user->total_experience_years,
            ] : null,
            'categories'      => $categories,
            'topCompanies'    => $topCompanies,
            'trendingSkills'  => $trendingSkills,
            'testimonials'    => $testimonials,
            'partners'        => $partners,
        ]);
    }

    private function formatJobsData($jobs)
    {
        return $jobs->map(function ($job) {
            $salaryType = $job->salary_type ?: 'monthly';
            $unitLabel = match (strtolower((string) $salaryType)) {
                'monthly'    => 'month',
                'weekly'     => 'week',
                'quarterly'  => 'quarter',
                'halfyearly' => 'half-year',
                'yearly'     => 'year',
                default      => strtolower((string) $salaryType),
            };

            $salaryText = 'Competitive';
            if ($job->min_salary && $job->max_salary) {
                $minFmt = number_format((float) $job->min_salary);
                $maxFmt = number_format((float) $job->max_salary);
                $salaryText = ($job->min_salary == $job->max_salary)
                    ? "₹{$minFmt} / {$unitLabel}"
                    : "₹{$minFmt} - ₹{$maxFmt} / {$unitLabel}";
            } elseif ($job->min_salary) {
                $salaryText = "₹" . number_format((float) $job->min_salary) . "+ / {$unitLabel}";
            } elseif ($job->max_salary) {
                $salaryText = "Up to ₹" . number_format((float) $job->max_salary) . " / {$unitLabel}";
            }

            $companyImage = $job->company_image;
            if ($companyImage && str_contains($companyImage, 'photo-1509391365360-2e959784a276')) {
                $companyImage = null;
            } elseif ($companyImage && str_contains($companyImage, 'images.unsplash.com')) {
                $companyImage = preg_replace('/w=\d+/', 'w=96', $companyImage);
                $companyImage = preg_replace('/h=\d+/', 'h=96', $companyImage);
                if (!str_contains($companyImage, 'auto=format')) {
                    $companyImage .= '&auto=format&q=65';
                }
            }

            $skills = is_array($job->skills) ? $job->skills : (json_decode($job->skills, true) ?: []);
            if (empty($skills) && is_string($job->skills)) {
                $skills = array_filter(array_map('trim', explode(',', $job->skills)));
            }

            $responsibilities = is_array($job->key_responsibilities)
                ? $job->key_responsibilities
                : (is_string($job->key_responsibilities)
                    ? array_filter(array_map('trim', explode("\n", $job->key_responsibilities)))
                    : (is_array($job->responsibilities) ? $job->responsibilities : []));

            $requirements = is_array($job->qualifications)
                ? $job->qualifications
                : (is_string($job->qualifications)
                    ? array_filter(array_map('trim', explode("\n", $job->qualifications)))
                    : (is_array($job->requirements) ? $job->requirements : []));

            return [
                'id'                   => $job->uuid,
                'uuid'                 => $job->uuid,
                'title'                => $job->title,
                'company'              => $job->company,
                'company_image'        => $companyImage,
                'location'             => $job->location ?: 'Remote / India',
                'latitude'             => $job->latitude,
                'longitude'            => $job->longitude,
                'min_qualification'    => $job->getMinimumQualification(),
                'salary'               => $salaryText,
                'salary_type'          => $job->salary_type ?: 'monthly',
                'job_type'             => $job->job_type ?: 'Full Time',
                'experience'           => $job->experience ?: 'Any',
                'skills'               => array_values($skills),
                'category_name'        => $job->category?->name ?: 'General',
                'category_icon'        => $job->category?->icon ?: '💼',
                'badge'                => $job->badge,
                'openings'             => $job->openings ?: 1,
                'description'          => $job->description,
                'key_responsibilities' => array_values($responsibilities),
                'qualifications'       => array_values($requirements),
                'working_days'         => $job->working_days,
                'shift_timing'         => $job->shift_timing,
                'interview_details'    => $job->interview_details,
                'contact_person'       => $job->contact_person,
                'contact_phone'        => $job->contact_phone,
                'contact_email'        => $job->contact_email,
                'perks'                => is_array($job->perks) ? $job->perks : (json_decode($job->perks, true) ?: []),
                'min_age'              => $job->min_age,
                'max_age'              => $job->max_age,
                'languages'            => is_array($job->languages) ? $job->languages : (json_decode($job->languages, true) ?: []),
                'created_at_human'     => $job->created_at ? $job->created_at->diffForHumans() : 'Recently',
                'match_percent'        => $job->match_percent ?? null,
                'match_reasons'        => $job->match_reasons ?? [],
                'is_applied'           => !empty($job->is_applied),
                'can_apply'            => $job->can_apply ?? true,
                'application_status'   => $job->application_status ?? null,
            ];
        });
    }

    private function attachApplicationStatus($jobs)
    {
        if (!Auth::guard('web')->check()) {
            return $jobs->transform(function ($job) {
                $job->is_applied = false;
                $job->application_status = null;
                $job->can_apply = true;
                $job->reapply_at = null;
                return $job;
            });
        }

        $applications = JobApplication::where('candidate_id', Auth::guard('web')->id())
            ->get()
            ->keyBy('job_id');

        return $jobs->transform(function ($job) use ($applications) {
            $application = $applications[$job->id] ?? null;

            $job->is_applied = false;
            $job->application_status = null;
            $job->can_apply = true;
            $job->reapply_at = null;

            if ($application) {
                $status = strtolower($application->status ?: 'applied');
                $job->application_status = $status;
                $job->is_applied = true;

                if (in_array($status, ['rejected', 'calling_rejected', 'not_selected'])) {
                    $reapplyAt = Carbon::parse($application->updated_at ?: now())->addDays(60);
                    if (now()->lt($reapplyAt)) {
                        $job->can_apply = false;
                        $job->reapply_at = $reapplyAt->toISOString();
                    } else {
                        $job->can_apply = true;
                    }
                } else {
                    // For applied, viewed, shortlisted, interview, hired etc.
                    $job->can_apply = false;
                }
            }

            return $job;
        });
    }
}