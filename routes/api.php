<?php

use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Admin\AdminNotificationController;
use App\Http\Controllers\Api\ActivityTrackingController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\UserProfileController;
use App\Http\Controllers\Api\ResumeController;
use App\Http\Controllers\Api\EducationController;
use App\Http\Controllers\Api\ExperienceController;
use App\Http\Controllers\Api\CertificateController;
use App\Http\Controllers\Api\JobController;
use App\Http\Controllers\Api\CompanyController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CityController;
use App\Http\Controllers\Api\NotificationController;
// use App\Http\Controllers\Api\TownController;

// Route::get('/sync-towns', [TownController::class, 'syncTownsFromOverpass']);

Route::get('/import-cities', [CityController::class, 'importCities']);
Route::get('/sync-states', [CityController::class, 'fetchAndSyncStates']);
Route::get('/sync-cities', [CityController::class, 'fetchAndSyncCities']);

Route::post('/find-state', [CityController::class, 'getState']);
Route::post('/find-cityby-state', [CityController::class, 'getCitybyState']);
Route::post('/find-towns-by-city', [CityController::class, 'getTownsByCity']);
Route::post('/profile/city-areas', [CityController::class, 'getCityAreas']);


// ==========================================
// Public Endpoints (IP Rate-limited)
// ==========================================
Route::controller(AuthController::class)->middleware('throttle:10,1')->group(function () {
    Route::post('/send-otp', 'sendOtp');
    Route::post('/verify-otp', 'verifyOtp');
    Route::post('/check-referral-code', 'checkReferralCode');
});

// Mobile & App Activity / Page-View / Abandoned-Apply Tracking (supports guest + Sanctum Bearer)
Route::post('/activity/track', [ActivityTrackingController::class, 'track'])->middleware('throttle:120,1');

// ==========================================
// Protected Endpoints (Requires valid Bearer Token)
// ==========================================
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/user/heartbeat', [AuthController::class, 'heartbeat']);
    Route::post('/get-home-data', [JobController::class, 'getHomeData']);
    Route::post('/user/update-location', [CityController::class, 'updateLocation']);
    Route::post('/user/update-fcm-token', [AuthController::class, 'updateFcmToken']);

    // ==========================================
    // Candidate / User Notifications
    // ==========================================
    Route::prefix('notifications')->group(function () {
        Route::match(['get', 'post'], '/', [NotificationController::class, 'index']);
        Route::post('/read-all', [NotificationController::class, 'markAllRead']);
        Route::post('/clear-all', [NotificationController::class, 'clearAll']);
        Route::match(['post', 'put'], '/{uuid}/read', [NotificationController::class, 'markRead']);
        Route::match(['delete', 'post'], '/{uuid}', [NotificationController::class, 'destroy']);
    });

Route::middleware(['admin.auth'])->prefix('admin/notifications')->name('api.admin.notifications.')->group(function () {
    Route::get('/', [AdminNotificationController::class, 'index'])->name('index');
    Route::post('/', [AdminNotificationController::class, 'store'])->name('store');
    Route::post('/read-all', [AdminNotificationController::class, 'markAllRead'])->name('read-all');
    Route::post('/{notification}/read', [AdminNotificationController::class, 'markRead'])->name('read');
    Route::delete('/{notification}', [AdminNotificationController::class, 'destroy'])->name('destroy');
});
    // --------------------------------------
    // Profile Section Group (/profile/...)
    // --------------------------------------
    Route::prefix('profile')->group(function () {

        // User Profile
        Route::controller(UserProfileController::class)->group(function () {
            Route::post('/', 'getProfile');
            Route::post('/update', 'updateProfile');
            Route::post('/snooze-prompt', 'snoozeProfilePrompt');
        });

        // Resume Section (All POST with body payloads)
        Route::controller(ResumeController::class)->group(function () {
            Route::post('/resume', 'getResumes');
            Route::post('/resume-upload', 'uploadResume');
            Route::post('/resume-set-default', 'setDefaultResume'); // Body: { "uuid": "..." }
            Route::post('/resume-delete', 'deleteResume');          // Body: { "uuid": "..." }
        });

        // Education
        Route::controller(EducationController::class)->group(function () {
            Route::post('/education', 'getEducations');
            Route::post('/education-add', 'addEducation');
            Route::post('/education-update/{uuid}', 'updateEducation');
            Route::post('/education-delete/{uuid}', 'deleteEducation');
        });

        // Experience
        Route::controller(ExperienceController::class)->group(function () {
            Route::post('/experience', 'getExperiences');
            Route::post('/experience-add', 'addExperience');
            Route::post('/experience-update/{uuid}', 'updateExperience');
            Route::post('/experience-delete/{uuid}', 'deleteExperience');
        });

        // Certificate
        Route::controller(CertificateController::class)->group(function () {
            Route::post('/certificate', 'getCertificates');
            Route::post('/certificate-add', 'addCertificate');
            Route::post('/certificate-update/{uuid}', 'updateCertificate');
            Route::post('/certificate-delete/{uuid}', 'deleteCertificate');
        });
    });

    // --------------------------------------
    // Job Section Group (/find-job/...)
    // --------------------------------------
    Route::controller(JobController::class)->prefix('find-job')->group(function () {
        Route::post('/', 'getJobs');
        Route::post('/filter', 'filterJobs');
        Route::post('/saved', 'getSavedJobs');
        Route::post('/save-toggle', 'toggleSaveJob');
        Route::post('/detail/{uuid}', 'getJobDetail');
        Route::post('/apply', 'applyJob');
        Route::post('/applied-jobs', 'getAppliedJobs');
    });

    // --------------------------------------
    // Company Section Group
    // --------------------------------------
    Route::controller(CompanyController::class)->group(function () {
        Route::post('/getcompanies', 'getCompanyDetail');
    });

    // --------------------------------------
    // Category Section Group
    // --------------------------------------
    Route::controller(CategoryController::class)->group(function () {
        Route::post('/categories', 'getCategories');
        Route::post('/category-filter', 'getCategoryByUuid');
    });

});