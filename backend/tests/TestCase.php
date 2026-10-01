<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Safety net: tests may only ever touch a dedicated test database (name
     * ending in "_test"), so RefreshDatabase can never wipe development data.
     *
     * Checked in setUpTraits() because it runs before RefreshDatabase and, unlike
     * the trait's own hooks, cannot be shadowed by the trait.
     *
     * @return array<class-string, class-string>
     */
    protected function setUpTraits()
    {
        $database = (string) config('database.connections.'.config('database.default').'.database');

        if (! str_ends_with($database, '_test')) {
            throw new RuntimeException("Refusing to run tests against non-test database [{$database}]. Check DB_DATABASE in phpunit.xml.");
        }

        return parent::setUpTraits();
    }
}
