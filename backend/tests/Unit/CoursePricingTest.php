<?php

use App\Enums\EnrollmentWindow;
use App\Models\Course;
use Illuminate\Support\Carbon;

function pricedCourse(array $attributes = []): Course
{
    return new Course(array_merge([
        'price' => 4500,
        'offer_price' => null,
        'offer_expires_at' => null,
        'enrollment_starts_at' => '2026-11-01 09:00:00',
        'enrollment_ends_at' => null,
        'class_starts_at' => '2026-11-15 20:00:00',
        'class_ends_at' => '2027-02-15 22:00:00',
    ], $attributes));
}

it('charges the regular price when there is no offer', function () {
    $pricing = pricedCourse()->pricing();

    expect($pricing->offerActive())->toBeFalse()
        ->and($pricing->effectivePrice())->toBe(4500)
        ->and($pricing->discountPercent())->toBeNull()
        ->and($pricing->isFree())->toBeFalse();
});

it('applies an offer without expiry', function () {
    $pricing = pricedCourse(['offer_price' => 3600])->pricing();

    expect($pricing->offerActive())->toBeTrue()
        ->and($pricing->effectivePrice())->toBe(3600)
        ->and($pricing->discountPercent())->toBe(20);
});

it('applies an offer up to and including its expiry moment', function () {
    $pricing = pricedCourse(['offer_price' => 3600, 'offer_expires_at' => '2026-11-10 23:59:00'])->pricing();

    expect($pricing->effectivePrice(Carbon::parse('2026-11-10 23:59:00')))->toBe(3600)
        ->and($pricing->effectivePrice(Carbon::parse('2026-11-11 00:00:00')))->toBe(4500)
        ->and($pricing->discountPercent(Carbon::parse('2026-11-11 00:00:00')))->toBeNull();
});

it('treats a zero price as free and never applies an offer to it', function () {
    $pricing = pricedCourse(['price' => 0, 'offer_price' => 100])->pricing();

    expect($pricing->isFree())->toBeTrue()
        ->and($pricing->offerActive())->toBeFalse()
        ->and($pricing->effectivePrice())->toBe(0);
});

it('keeps enrollment open until class end when there is no enrollment end', function () {
    $pricing = pricedCourse()->pricing();

    expect($pricing->window(Carbon::parse('2026-11-01 08:59:59')))->toBe(EnrollmentWindow::NotOpen)
        ->and($pricing->window(Carbon::parse('2026-11-01 09:00:00')))->toBe(EnrollmentWindow::Open)
        ->and($pricing->window(Carbon::parse('2027-02-15 22:00:00')))->toBe(EnrollmentWindow::Open)
        ->and($pricing->window(Carbon::parse('2027-02-15 22:00:01')))->toBe(EnrollmentWindow::Closed);
});

it('closes enrollment at the enrollment end when one is set', function () {
    $pricing = pricedCourse(['enrollment_ends_at' => '2026-11-30 23:59:00'])->pricing();

    expect($pricing->window(Carbon::parse('2026-11-30 23:59:00')))->toBe(EnrollmentWindow::Open)
        ->and($pricing->window(Carbon::parse('2026-12-01 00:00:00')))->toBe(EnrollmentWindow::Closed);
});
