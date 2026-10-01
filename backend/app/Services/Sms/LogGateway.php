<?php

namespace App\Services\Sms;

use Illuminate\Support\Facades\Log;

/**
 * Log driver (architecture §7.4).
 * Writes SMS messages to storage/logs/sms.log for realistic testing.
 */
class LogGateway implements SmsGateway
{
    public function send(string $mobile, string $message): void
    {
        Log::channel('sms')->info(sprintf('SMS to %s: %s', $mobile, $message));
    }
}
