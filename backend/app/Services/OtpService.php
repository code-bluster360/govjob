<?php

namespace App\Services;

use App\Enums\OtpPurpose;
use App\Models\OtpRequest;
use App\Models\User;
use App\Services\Sms\SmsGateway;
use App\Support\Mobile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Handles OTP issuance, rate limiting, verification, and single-use
 * verification token generation (architecture §7.2, §7.4).
 */
class OtpService
{
    public function __construct(
        private readonly SmsGateway $sms,
    ) {}

    /**
     * Send an OTP code to a mobile number for signup or password reset.
     *
     * @throws ValidationException
     */
    public function send(string $rawMobile, string $purpose, ?string $ip = null): OtpRequest
    {
        $mobile = Mobile::normalize($rawMobile);
        if ($mobile === null) {
            throw ValidationException::withMessages(['mobile' => [__('validation.bd_mobile')]]);
        }

        $otpPurpose = OtpPurpose::tryFrom($purpose);
        if ($otpPurpose === null) {
            throw ValidationException::withMessages(['purpose' => [__('validation.in', ['attribute' => __('validation.attributes.purpose')])]]);
        }

        // Check user existence based on purpose
        $userExists = User::query()->where('mobile', $mobile)->exists();
        if ($otpPurpose === OtpPurpose::Signup && $userExists) {
            throw ValidationException::withMessages(['mobile' => [__('auth.mobile_already_registered')]]);
        }

        if ($otpPurpose === OtpPurpose::PasswordReset && ! $userExists) {
            throw ValidationException::withMessages(['mobile' => [__('auth.mobile_not_registered')]]);
        }

        // Resend cooldown per mobile number
        $cooldownSeconds = (int) config('sms.resend_cooldown_seconds', 60);
        $recent = OtpRequest::query()
            ->where('mobile', $mobile)
            ->where('purpose', $otpPurpose)
            ->latest('id')
            ->first();

        if ($recent && $recent->created_at->diffInSeconds(now()) < $cooldownSeconds) {
            $remaining = $cooldownSeconds - $recent->created_at->diffInSeconds(now());
            throw ValidationException::withMessages([
                'mobile' => [__('auth.otp_cooldown', ['seconds' => $remaining])],
            ]);
        }

        // Invalidate any prior unverified codes for this mobile & purpose
        OtpRequest::query()
            ->where('mobile', $mobile)
            ->where('purpose', $otpPurpose)
            ->whereNull('verified_at')
            ->where('expires_at', '>', now())
            ->update(['expires_at' => now()]);

        $otpLength = (int) config('sms.otp_length', 6);
        $maxNum = (10 ** $otpLength) - 1;
        $code = str_pad((string) random_int(0, $maxNum), $otpLength, '0', STR_PAD_LEFT);

        $driver = config('sms.driver', 'bypass');
        $codeHash = $driver === 'bypass' ? null : Hash::make($code);

        $otp = OtpRequest::query()->create([
            'mobile' => $mobile,
            'purpose' => $otpPurpose,
            'code_hash' => $codeHash,
            'attempts' => 0,
            'expires_at' => now()->addMinutes((int) config('sms.otp_ttl_minutes', 5)),
            'ip' => $ip,
        ]);

        $this->sms->send($mobile, "আপনার GovJob ভেরিফিকেশন কোড হলো {$code}");

        return $otp;
    }

    /**
     * Verify an OTP code and return a single-use verification token (valid for 30 minutes).
     *
     * @throws ValidationException
     */
    public function verify(string $rawMobile, string $code, string $purpose): string
    {
        $mobile = Mobile::normalize($rawMobile);
        if ($mobile === null) {
            throw ValidationException::withMessages(['mobile' => [__('validation.bd_mobile')]]);
        }

        $otpPurpose = OtpPurpose::tryFrom($purpose);
        if ($otpPurpose === null) {
            throw ValidationException::withMessages(['purpose' => [__('validation.in', ['attribute' => __('validation.attributes.purpose')])]]);
        }

        $otp = OtpRequest::query()
            ->where('mobile', $mobile)
            ->where('purpose', $otpPurpose)
            ->whereNull('verified_at')
            ->where('expires_at', '>', now())
            ->latest('id')
            ->first();

        if (! $otp) {
            throw ValidationException::withMessages(['code' => [__('auth.otp_expired')]]);
        }

        $maxAttempts = (int) config('sms.max_verify_attempts', 5);
        if ($otp->attempts >= $maxAttempts) {
            throw ValidationException::withMessages(['code' => [__('auth.otp_too_many_attempts')]]);
        }

        $driver = config('sms.driver', 'bypass');
        $otpLength = (int) config('sms.otp_length', 6);
        $normalizedCode = trim(Mobile::toLatinDigits($code));

        $isValid = false;
        if ($driver === 'bypass') {
            // In bypass mode, any numeric code matching the required length is accepted
            $isValid = (bool) preg_match('/^\d{'.$otpLength.'}$/', $normalizedCode);
        } else {
            $isValid = $otp->code_hash !== null && Hash::check($normalizedCode, $otp->code_hash);
        }

        if (! $isValid) {
            $otp->increment('attempts');
            throw ValidationException::withMessages(['code' => [__('auth.otp_invalid')]]);
        }

        $plainToken = Str::random(64);

        $otp->update([
            'verified_at' => now(),
            'token_hash' => hash('sha256', $plainToken),
            'token_expires_at' => now()->addMinutes((int) config('sms.token_ttl_minutes', 30)),
        ]);

        return $plainToken;
    }

    /**
     * Consume a single-use verification token. Returns the matching OtpRequest.
     *
     * @throws ValidationException
     */
    public function consumeToken(string $plainToken, OtpPurpose $purpose): OtpRequest
    {
        $tokenHash = hash('sha256', $plainToken);

        $otp = OtpRequest::query()
            ->where('token_hash', $tokenHash)
            ->where('purpose', $purpose)
            ->whereNull('consumed_at')
            ->where('token_expires_at', '>', now())
            ->first();

        if (! $otp) {
            throw ValidationException::withMessages([
                'verification_token' => [__('auth.token_invalid')],
            ]);
        }

        $otp->update(['consumed_at' => now()]);

        return $otp;
    }
}
