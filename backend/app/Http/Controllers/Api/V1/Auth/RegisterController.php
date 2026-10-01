<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Enums\OtpPurpose;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\OtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class RegisterController extends Controller
{
    public function __invoke(RegisterRequest $request, OtpService $otp): JsonResponse
    {
        $otpRequest = $otp->consumeToken(
            (string) $request->input('verification_token'),
            OtpPurpose::Signup,
        );

        $user = DB::transaction(function () use ($request, $otpRequest) {
            $user = new User([
                'name' => (string) $request->input('name'),
                'mobile' => $otpRequest->mobile,
                'password' => (string) $request->input('password'),
                'age' => $request->input('age'),
                'facebook_url' => $request->input('facebook_url'),
            ]);

            $user->role = UserRole::Student;
            $user->status = UserStatus::Active;
            $user->mobile_verified_at = now();
            $user->last_login_at = now();
            $user->save();

            if ($request->has('preparing_for')) {
                $user->preparations()->sync($request->input('preparing_for'));
            }

            return $user;
        });

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return response()->json([
            'user' => new UserResource($user->load('preparations')),
        ], 201);
    }
}
