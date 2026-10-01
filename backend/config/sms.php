<?php

return [

    /*
    | Default SMS driver (architecture §7.4).
    | Supported: "bypass" (local / demo mode), "log" (storage/logs/sms.log), or provider.
    */
    'driver' => env('SMS_DRIVER', 'bypass'),

    /*
    | Number of digits for the OTP code.
    */
    'otp_length' => (int) env('OTP_LENGTH', 6),

    /*
    | Lifetime of an unverified OTP code in minutes.
    */
    'otp_ttl_minutes' => 5,

    /*
    | Lifetime of an issued verification token in minutes.
    */
    'token_ttl_minutes' => 30,

    /*
    | Cooldown between OTP send requests for the same mobile in seconds.
    */
    'resend_cooldown_seconds' => 60,

    /*
    | Maximum allowed failed verification attempts before an OTP is invalidated.
    */
    'max_verify_attempts' => 5,

];
