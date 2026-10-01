<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\SendOtpRequest;
use App\Services\OtpService;
use Illuminate\Http\JsonResponse;

class SendOtpController extends Controller
{
    public function __invoke(SendOtpRequest $request, OtpService $otp): JsonResponse
    {
        $otp->send(
            rawMobile: (string) $request->input('mobile'),
            purpose: (string) $request->input('purpose'),
            ip: $request->ip(),
        );

        return response()->json([
            'message' => __('auth.otp_sent'),
            'cooldown_seconds' => (int) config('sms.resend_cooldown_seconds', 60),
        ]);
    }
}
