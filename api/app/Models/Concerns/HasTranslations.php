<?php

declare(strict_types=1);

namespace App\Models\Concerns;

trait HasTranslations
{
    /**
     * Translate a JSON {en, ar} attribute to the target locale with English fallback.
     */
    public function translate(string $field, ?string $locale = null): ?string
    {
        $locale ??= app()->getLocale();
        $value = $this->getAttribute($field);

        if ($value === null) {
            return null;
        }

        if (is_string($value)) {
            return $value;
        }

        if (! is_array($value)) {
            return null;
        }

        $translated = $value[$locale] ?? null;

        if (is_string($translated) && $translated !== '') {
            return $translated;
        }

        $fallback = $value['en'] ?? null;

        if (is_string($fallback) && $fallback !== '') {
            return $fallback;
        }

        foreach ($value as $candidate) {
            if (is_string($candidate) && $candidate !== '') {
                return $candidate;
            }
        }

        return null;
    }

    /**
     * @return list<string>
     */
    public function getTranslatableAttributes(): array
    {
        return property_exists($this, 'translatable') ? $this->translatable : [];
    }
}
