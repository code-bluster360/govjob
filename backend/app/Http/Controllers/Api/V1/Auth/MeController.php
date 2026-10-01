<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Current user, or {"user": null} for guests (a 200, so the SPA's start-up
 * check never produces a failed request).
 */
class MeController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user('sanctum');

        if ($user !== null && ! $user->isActive()) {
            $user = null;
        }

        return response()->json(['user' => $user ? new UserResource($user->load('preparations')) : null]);
    }
}
