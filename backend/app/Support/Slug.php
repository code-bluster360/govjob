<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * URL slugs for records whose names may be Bangla: Str::slug() returns '' for
 * Bangla text, so fall back to "{prefix}-{id}".
 */
final class Slug
{
    /** Unique placeholder for inserts, replaced by unique() once the id is known. */
    public static function placeholder(): string
    {
        return 'tmp-'.Str::uuid();
    }

    public static function isPlaceholder(?string $slug): bool
    {
        return $slug !== null && str_starts_with($slug, 'tmp-');
    }

    /**
     * @param  class-string<Model>  $modelClass
     */
    public static function unique(string $modelClass, string $source, string $prefix, int $id): string
    {
        $base = Str::slug($source);

        if ($base === '') {
            return "{$prefix}-{$id}";
        }

        // withoutGlobalScopes() includes soft-deleted rows, which still hold their slug
        $taken = $modelClass::query()->withoutGlobalScopes()
            ->where('slug', $base)->whereKeyNot($id)->exists();

        return $taken ? "{$base}-{$id}" : $base;
    }
}
