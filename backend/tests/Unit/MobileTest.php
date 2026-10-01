<?php

use App\Support\Mobile;

it('normalizes Bangladeshi mobile numbers to 01XXXXXXXXX', function (mixed $input, ?string $expected) {
    expect(Mobile::normalize($input))->toBe($expected);
})->with([
    'local format' => ['01712345678', '01712345678'],
    'with +880' => ['+8801712345678', '01712345678'],
    'with 880' => ['8801712345678', '01712345678'],
    'spaces and dashes' => ['017 1234-5678', '01712345678'],
    'Bangla digits' => ['০১৭১২৩৪৫৬৭৮', '01712345678'],
    'invalid operator prefix' => ['01212345678', null],
    'too short' => ['0171234567', null],
    'too long' => ['017123456789', null],
    'letters' => ['not a number', null],
    'null' => [null, null],
]);
