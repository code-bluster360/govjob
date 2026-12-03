<?php

use App\Http\Controllers\Api\V1\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\V1\Admin\CourseController as AdminCourseController;
use App\Http\Controllers\Api\V1\Admin\CourseTransferController;
use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\EnrollmentController as AdminEnrollmentController;
use App\Http\Controllers\Api\V1\Admin\FormResponseController;
use App\Http\Controllers\Api\V1\Admin\FreeVideoController as AdminFreeVideoController;
use App\Http\Controllers\Api\V1\Admin\PaymentFormController;
use App\Http\Controllers\Api\V1\Admin\PaymentMethodController;
use App\Http\Controllers\Api\V1\Admin\ReportController;
use App\Http\Controllers\Api\V1\Admin\SettingController;
use App\Http\Controllers\Api\V1\Admin\StaffManagementController;
use App\Http\Controllers\Api\V1\Admin\StudentManagementController;
use App\Http\Controllers\Api\V1\Admin\TeacherController;
use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\MeController;
use App\Http\Controllers\Api\V1\Auth\PasswordResetController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\Auth\SendOtpController;
use App\Http\Controllers\Api\V1\Auth\VerifyOtpController;
use App\Http\Controllers\Api\V1\CourseMaterialsController;
use App\Http\Controllers\Api\V1\Public\CategoryController;
use App\Http\Controllers\Api\V1\Public\CourseController;
use App\Http\Controllers\Api\V1\Public\FreeVideoController;
use App\Http\Controllers\Api\V1\Public\PageController;
use App\Http\Controllers\Api\V1\Public\SiteController;
use App\Http\Controllers\Api\V1\Student\CheckoutController;
use App\Http\Controllers\Api\V1\Student\FreeEnrollmentController;
use App\Http\Controllers\Api\V1\Student\MyCoursesController;
use App\Http\Controllers\Api\V1\Student\MyPaymentsController;
use App\Http\Controllers\Api\V1\Student\PaymentSubmissionController;
use App\Http\Controllers\Api\V1\Student\ProfileController;
use Illuminate\Support\Facades\Route;

// All endpoints live under /api/v1 (architecture §8)
Route::prefix('v1')->group(function () {

    // Auth endpoints (architecture §7.2, §7.3)
    Route::post('auth/otp/send', SendOtpController::class)->middleware('throttle:otp.send');
    Route::post('auth/otp/verify', VerifyOtpController::class)->middleware('throttle:otp.verify');
    Route::post('auth/register', RegisterController::class)->middleware('throttle:register');
    Route::post('auth/password/reset', PasswordResetController::class);
    Route::post('auth/login', LoginController::class)->middleware(['throttle:login', \App\Http\Middleware\LogAdminActivity::class]);
    Route::post('auth/logout', LogoutController::class)->middleware(['auth:sanctum', \App\Http\Middleware\LogAdminActivity::class]);
    Route::get('auth/me', MeController::class);

    // Public catalog & site info
    Route::get('site', SiteController::class);
    Route::get('categories', [CategoryController::class, 'index']);
    Route::get('courses', [CourseController::class, 'index']);
    Route::get('courses/{slug}', [CourseController::class, 'show']);
    Route::get('free-videos', FreeVideoController::class);
    Route::get('pages/{slug}', [PageController::class, 'show']);

    // Student & User Account endpoints (architecture §8)
    Route::middleware(['auth:sanctum', \App\Http\Middleware\LogAdminActivity::class, 'active'])->group(function () {
        Route::get('me/profile', [ProfileController::class, 'show']);
        Route::put('me/profile', [ProfileController::class, 'updateProfile']);
        Route::put('me/password', [ProfileController::class, 'updatePassword']);

        // Student-specific enrollment & payment endpoints
        Route::middleware('role:student')->group(function () {
            Route::get('me/courses/{course}/materials', [CourseMaterialsController::class, 'index']);
            Route::get('me/courses', MyCoursesController::class);
            Route::get('me/payments', MyPaymentsController::class);
            Route::get('courses/{slug}/checkout', CheckoutController::class);
            Route::post('courses/{slug}/payments', PaymentSubmissionController::class)->middleware('throttle:payments.submit');
            Route::post('courses/{slug}/enroll-free', FreeEnrollmentController::class);
        });
    });

    // Admin & Staff shared management endpoints (architecture §8)
    Route::prefix('admin')->name('admin.')->middleware(['english', 'auth:sanctum', \App\Http\Middleware\LogAdminActivity::class, 'active', 'role:admin,staff'])->group(function () {
        Route::get('material-courses', [CourseMaterialsController::class, 'courses']);
        Route::get('courses/{course}/materials', [CourseMaterialsController::class, 'index']);
        Route::post('courses/{course}/materials/{kind}/reorder', [CourseMaterialsController::class, 'reorder']);
        Route::post('courses/{course}/materials/{kind}', [CourseMaterialsController::class, 'store']);
        Route::post('courses/{course}/materials/{kind}/{id}', [CourseMaterialsController::class, 'update']);
        Route::delete('courses/{course}/materials/{kind}/{id}', [CourseMaterialsController::class, 'destroy']);
        Route::get('dashboard', DashboardController::class);
        Route::get('enrollments', [AdminEnrollmentController::class, 'index']);
        Route::patch('enrollments/{id}/fb-joined', [AdminEnrollmentController::class, 'updateFbJoined']);

        Route::get('form-responses', [FormResponseController::class, 'index']);
        Route::get('form-responses/{id}', [FormResponseController::class, 'show']);
        Route::get('form-responses/{id}/screenshot', [FormResponseController::class, 'screenshot']);
        Route::get('form-responses/{id}/review-events', [FormResponseController::class, 'reviewEvents']);
        Route::patch('form-responses/{id}/amount', [FormResponseController::class, 'updateAmount']);
        Route::post('form-responses/{id}/approve', [FormResponseController::class, 'approve']);
        Route::post('form-responses/{id}/reject', [FormResponseController::class, 'reject']);

        Route::get('payment-forms', PaymentFormController::class);
        Route::get('students', [StudentManagementController::class, 'index']);
        Route::get('students/{id}', [StudentManagementController::class, 'show']);

        // Free classes (public YouTube videos)
        Route::apiResource('free-videos', AdminFreeVideoController::class);
    });

    // Admin-only management endpoints (architecture §8 - marked with 🔒)
    Route::prefix('admin')->name('admin.')->middleware(['english', 'auth:sanctum', \App\Http\Middleware\LogAdminActivity::class, 'active', 'role:admin'])->group(function () {
        // Form response unapproval (strictly admin only)
        Route::post('form-responses/{id}/unapprove', [FormResponseController::class, 'unapprove']);

        Route::get('activity-logs', \App\Http\Controllers\Api\V1\Admin\ActivityLogController::class);

        // Reports (strictly admin only)
        Route::get('reports/enrollments', [ReportController::class, 'enrollments']);

        // Student administration (strictly admin only)
        Route::post('students/{id}/block', [StudentManagementController::class, 'toggleBlock']);
        Route::post('students/{id}/reset-password', [StudentManagementController::class, 'resetPassword']);
        Route::post('students/{id}/enrollments', [StudentManagementController::class, 'manualEnroll']);

        Route::get('transfer-courses', [CourseTransferController::class, 'courses']);
        Route::post('students/{id}/transfer', [CourseTransferController::class, 'store']);

        // Staff management CRUD
        Route::apiResource('staff', StaffManagementController::class)->except(['create', 'show', 'edit']);
        Route::post('staff/{id}/toggle-status', [StaffManagementController::class, 'toggleStatus']);

        // Catalog and configuration resources
        Route::apiResource('categories', AdminCategoryController::class);
        Route::apiResource('teachers', TeacherController::class);
        Route::apiResource('courses', AdminCourseController::class);
        Route::apiResource('payment-methods', PaymentMethodController::class);
        Route::get('settings', [SettingController::class, 'show']);
        Route::put('settings', [SettingController::class, 'update']);
    });
});
