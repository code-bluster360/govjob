<?php

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\FormResponse;
use App\Models\PaymentMethod;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;

/*
| Database-level guarantees from architecture §5.1, enforced by unique indexes on
| generated columns (MariaDB has no partial unique indexes).
*/

it('rejects reusing a transaction ID that is pending or approved for the same method', function (string $existingState) {
    $method = PaymentMethod::factory()->create();
    FormResponse::factory()->{$existingState}()->create(['payment_method_id' => $method->id, 'transaction_id' => 'TRX12345']);

    expect(fn () => FormResponse::factory()->create(['payment_method_id' => $method->id, 'transaction_id' => 'TRX12345']))
        ->toThrow(UniqueConstraintViolationException::class);
})->with(['pending' => 'pending', 'approved' => 'approved']);

it('releases a transaction ID once its submission is rejected', function () {
    $method = PaymentMethod::factory()->create();
    FormResponse::factory()->rejected()->create(['payment_method_id' => $method->id, 'transaction_id' => 'TRX12345']);

    $retry = FormResponse::factory()->create(['payment_method_id' => $method->id, 'transaction_id' => 'TRX12345']);

    expect($retry->exists)->toBeTrue();
});

it('allows the same transaction ID on different payment methods', function () {
    FormResponse::factory()->create(['transaction_id' => 'TRX12345']);
    $other = FormResponse::factory()->create(['transaction_id' => 'TRX12345']);

    expect($other->exists)->toBeTrue();
});

it('allows only one pending submission per student and course', function () {
    $student = User::factory()->create();
    $course = Course::factory()->create();
    $pending = FormResponse::factory()->create(['user_id' => $student->id, 'course_id' => $course->id]);

    expect(fn () => FormResponse::factory()->create(['user_id' => $student->id, 'course_id' => $course->id]))
        ->toThrow(UniqueConstraintViolationException::class);

    // A rejected submission no longer blocks a new one
    $pending->forceFill(['status' => 'rejected'])->save();
    $retry = FormResponse::factory()->create(['user_id' => $student->id, 'course_id' => $course->id]);

    expect($retry->exists)->toBeTrue();
});

it('enrolls a student in a course only once', function () {
    $enrollment = Enrollment::factory()->create();

    expect(fn () => Enrollment::factory()->create([
        'user_id' => $enrollment->user_id,
        'course_id' => $enrollment->course_id,
    ]))->toThrow(UniqueConstraintViolationException::class);
});
