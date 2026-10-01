<?php

return [

    /*
    | First admin account, created by AdminSeeder from the environment
    | (architecture §7.5). Leave empty to skip.
    */
    'admin' => [
        'mobile' => env('ADMIN_MOBILE'),
        'password' => env('ADMIN_PASSWORD'),
        'name' => env('ADMIN_NAME', 'GovJob Admin'),
    ],

    /*
    | Per-file upload limits in kilobytes (architecture §4.3).
    */
    'uploads' => [
        'screenshot_kb' => 2048,
        'banner_kb' => 5120,
        'syllabus_kb' => 10240,
        'photo_kb' => 2048,
        'logo_kb' => 2048,
    ],

    /*
    | Plain-text character limit of a course's payment-form header (architecture §6.8).
    */
    'form_header_max_chars' => 5000,

];
