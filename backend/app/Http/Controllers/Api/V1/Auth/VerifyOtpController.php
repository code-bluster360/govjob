<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\VerifyOtpRequest;
use App\Services\OtpService;
use Illuminate\Http\JsonResponse;

class VerifyOtpController extends Controller
{
    public function __invoke(VerifyOtpRequest $request, OtpService $otp): JsonResponse
    {
        $token = $otp->verify(
            rawMobile: (string) $request->input('mobile'),
            code: (string) $request->input('code'),
            purpose: (string) $request->input('purpose'),
        );

        return response()->json([
            'verification_token' => $token,
        ]);
    }
}
