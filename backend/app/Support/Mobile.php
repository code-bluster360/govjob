<?php

namespace App\Support;

/**
 * Bangladeshi mobile numbers are stored as 01XXXXXXXXX. Always normalize before
 * validating, storing or querying.
 */
final class Mobile
{
    public const BANGLA_DIGITS = [
        '০' => '0', '১' => '1', '২' => '2', '৩' => '3', '৪' => '4',
        '৫' => '5', '৬' => '6', '৭' => '7', '৮' => '8', '৯' => '9',
    ];

    /**
     * Converts any Bangla digits (০-৯) to Latin digits (0-9).
     */
    public static function toLatinDigits(mixed $input): string
    {
        return strtr((string) $input, self::BANGLA_DIGITS);
    }

    /**
     * Accepts 01XXXXXXXXX, +8801XXXXXXXXX or 8801XXXXXXXXX (Bangla digits, spaces and dashes allowed).
     * Returns null when the input is not a valid Bangladeshi mobile number.
     */
    public static function normalize(mixed $input): ?string
    {
        if (! is_string($input) && ! is_int($input)) {
            return null;
        }

        $digits = preg_replace('/\D+/u', '', self::toLatinDigits($input));

        if (strlen($digits) === 13 && str_starts_with($digits, '880')) {
            $digits = substr($digits, 2);
        }

        return preg_match('/^01[3-9]\d{8}$/', $digits) === 1 ? $digits : null;
    }
}
