<?php

namespace App\Services\Sms;

/**
 * Bypass driver for local development and temporary demo (architecture §7.4).
 * Does not send SMS; any 6-digit OTP code is accepted during verification.
 */
class BypassGateway implements SmsGateway
{
    public function send(string $mobile, string $message): void
    {
        // No-op in bypass mode
    }
}
