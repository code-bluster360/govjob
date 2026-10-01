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
    'otp_length' => (int) env('SMS_CODE_LENGTH', env('OTP_LENGTH', 6)),

    /*
    | Lifetime of an unverified OTP code in minutes.
    */
    'otp_ttl_minutes' => (int) env('SMS_OTP_TTL_MINUTES', 5),

    /*
    | Lifetime of an issued verification token in minutes.
    */
    'token_ttl_minutes' => (int) env('SMS_TOKEN_TTL_MINUTES', 30),

    /*
    | Cooldown between OTP send requests for the same mobile in seconds.
    */
    'resend_cooldown_seconds' => (int) env('SMS_COOLDOWN_SECONDS', 60),

    /*
    | Maximum allowed failed verification attempts before an OTP is invalidated.
    */
    'max_verify_attempts' => 5,

    /*
    | BulkSMSBD gateway configuration.
    */
    'bulksmsbd' => [
        'url' => env('BULKSMSBD_URL', 'https://bulksmsbd.net/api/smsapi'),
        'api_key' => env('BULKSMSBD_API_KEY', 'wDEzOwe0mO6P4GyRY0cE'),
        'sender_id' => env('BULKSMSBD_SENDER_ID', '8809617618840'),
        'type' => env('BULKSMSBD_TYPE', 'text'),
    ],

];
