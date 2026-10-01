<?php

namespace App\Http\Resources\Concerns;

use Carbon\CarbonInterface;

trait FormatsDates
{
    /** ISO-8601 in the app time zone, e.g. 2026-11-15T20:00:00+06:00 */
    protected function iso(?CarbonInterface $date): ?string
    {
        return $date?->toIso8601String();
    }
}
