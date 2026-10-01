<?php

namespace App\Services\Sms;

interface SmsGateway
{
    /**
     * Send an SMS message to a normalized Bangladeshi mobile number.
     */
    public function send(string $mobile, string $message): void;
}
