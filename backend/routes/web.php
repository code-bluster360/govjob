<?php

use App\Http\Controllers\Api\V1\CourseMaterialsController;
use Illuminate\Support\Facades\Route;

// File links open in a new tab (and video players can make range requests without
// an Origin/Referer header). Use the web session middleware so authentication
// does not depend on Sanctum's SPA-origin detection for these GET requests.
Route::get('/api/v1/courses/{course}/materials/{id}/file', [CourseMaterialsController::class, 'file'])
    ->middleware(['auth:sanctum', \App\Http\Middleware\LogAdminActivity::class, 'active']);
