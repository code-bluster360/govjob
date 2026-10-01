<?php

namespace App\Services;

use Mews\Purifier\Facades\Purifier;

/**
 * Purifies admin-written HTML on save (never on read). Empty results become null
 * so fallbacks such as the default payment-form header apply.
 */
class HtmlSanitizer
{
    /** Course description, teacher bio, policy pages. */
    public function rich(?string $html): ?string
    {
        return $this->clean($html, 'rich');
    }

    /** Per-course payment-form header (architecture §6.8). */
    public function formHeader(?string $html): ?string
    {
        return $this->clean($html, 'form_header');
    }

    /** Visible character count of HTML, as shown by the admin editor's counter. */
    public static function textLength(?string $html): int
    {
        $text = html_entity_decode(strip_tags((string) $html), ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return mb_strlen(trim($text));
    }

    private function clean(?string $html, string $profile): ?string
    {
        if ($html === null || trim($html) === '') {
            return null;
        }

        $clean = trim(Purifier::clean($html, $profile));

        return self::textLength($clean) === 0 ? null : $clean;
    }
}
