<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Enums\OtpPurpose;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\PasswordResetRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\OtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class PasswordResetController extends Controller
{
    public function __invoke(PasswordResetRequest $request, OtpService $otp): JsonResponse
    {
        $otpRequest = $otp->consumeToken(
            (string) $request->input('verification_token'),
            OtpPurpose::PasswordReset,
        );

        $user = User::query()->where('mobile', $otpRequest->mobile)->firstOrFail();

        $user->password = (string) $request->input('password');
        $user->last_login_at = now();
        $user->save();

        // Invalidate all other active sessions for this user (architecture §7.3)
        if (Schema::hasTable('sessions')) {
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return response()->json([
            'message' => __('auth.password_reset_success'),
            'user' => new UserResource($user->load('preparations')),
        ]);
    }
}
