<?php

use App\Http\Controllers\Api\V1\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\V1\Admin\CourseController as AdminCourseController;
use App\Http\Controllers\Api\V1\Admin\PaymentMethodController;
use App\Http\Controllers\Api\V1\Admin\SettingController;
use App\Http\Controllers\Api\V1\Admin\TeacherController;
use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\MeController;
use App\Http\Controllers\Api\V1\Public\CategoryController;
use App\Http\Controllers\Api\V1\Public\CourseController;
use Illuminate\Support\Facades\Route;

// All endpoints live under /api/v1 (architecture §8)
Route::prefix('v1')->group(function () {

    // Auth (signup, OTP and password reset arrive in Phase 2)
    Route::post('auth/login', LoginController::class)->middleware('throttle:login');
    Route::post('auth/logout', LogoutController::class)->middleware('auth:sanctum');
    Route::get('auth/me', MeController::class);

    // Public catalog
    Route::get('categories', [CategoryController::class, 'index']);
    Route::get('courses', [CourseController::class, 'index']);
    Route::get('courses/{slug}', [CourseController::class, 'show']);

    // Admin catalog management (admin only; staff routes arrive in Phase 3)
    Route::prefix('admin')->name('admin.')->middleware(['auth:sanctum', 'active', 'role:admin'])->group(function () {
        Route::apiResource('categories', AdminCategoryController::class);
        Route::apiResource('teachers', TeacherController::class);
        Route::apiResource('courses', AdminCourseController::class);
        Route::apiResource('payment-methods', PaymentMethodController::class);
        Route::get('settings', [SettingController::class, 'show']);
        Route::put('settings', [SettingController::class, 'update']);
    });
});
