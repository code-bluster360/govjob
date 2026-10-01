<?php

namespace App\Services;

use App\Enums\EnrollmentWindow;
use App\Models\Course;
use Carbon\CarbonInterface;

/**
 * The single place for course price and enrollment-window rules (architecture §6.1, §6.2).
 */
class CoursePricing
{
    public function __construct(private readonly Course $course) {}

    public function isFree(): bool
    {
        return $this->course->price === 0;
    }

    public function offerActive(?CarbonInterface $now = null): bool
    {
        if ($this->course->offer_price === null || $this->isFree()) {
            return false;
        }

        $expiresAt = $this->course->offer_expires_at;

        return $expiresAt === null || ($now ?? now())->lte($expiresAt);
    }

    public function effectivePrice(?CarbonInterface $now = null): int
    {
        return $this->offerActive($now) ? $this->course->offer_price : $this->course->price;
    }

    public function discountPercent(?CarbonInterface $now = null): ?int
    {
        if (! $this->offerActive($now)) {
            return null;
        }

        return (int) round(($this->course->price - $this->course->offer_price) / $this->course->price * 100);
    }

    public function window(?CarbonInterface $now = null): EnrollmentWindow
    {
        $now ??= now();
        $closesAt = $this->course->enrollment_ends_at ?? $this->course->class_ends_at;

        if ($now->lt($this->course->enrollment_starts_at)) {
            return EnrollmentWindow::NotOpen;
        }

        if ($now->gt($closesAt)) {
            return EnrollmentWindow::Closed;
        }

        return EnrollmentWindow::Open;
    }
}
