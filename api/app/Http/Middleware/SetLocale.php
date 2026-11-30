<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    /** @var list<string> */
    private const SUPPORTED_LOCALES = ['en', 'ar'];

    public function handle(Request $request, Closure $next): Response
    {
        $locale = $this->resolveLocale($request);

        app()->setLocale($locale);

        $response = $next($request);
        $response->headers->set('Content-Language', $locale);

        return $response;
    }

    private function resolveLocale(Request $request): string
    {
        $queryLocale = $request->query('locale');

        if (is_string($queryLocale)) {
            $normalizedQueryLocale = strtolower(trim($queryLocale));

            if (in_array($normalizedQueryLocale, self::SUPPORTED_LOCALES, true)) {
                return $normalizedQueryLocale;
            }
        }

        $header = $request->header('Accept-Language');

        if (is_string($header) && $header !== '') {
            $preferred = $this->parseAcceptLanguage($header);

            if ($preferred !== null) {
                return $preferred;
            }
        }

        return 'en';
    }

    private function parseAcceptLanguage(string $header): ?string
    {
        $candidates = [];

        foreach (explode(',', $header) as $index => $segment) {
            $parts = explode(';', trim($segment));
            $tag = strtolower(trim($parts[0]));

            if ($tag === '' || $tag === '*') {
                continue;
            }

            $quality = 1.0;

            foreach (array_slice($parts, 1) as $param) {
                $param = strtolower(trim($param));

                if (str_starts_with($param, 'q=')) {
                    $quality = (float) substr($param, 2);
                }
            }

            if ($quality <= 0.0) {
                continue;
            }

            $primary = explode('-', str_replace('_', '-', $tag))[0];

            if (in_array($primary, self::SUPPORTED_LOCALES, true)) {
                $candidates[] = [
                    'locale' => $primary,
                    'quality' => $quality,
                    'index' => $index,
                ];
            }
        }

        if ($candidates === []) {
            return null;
        }

        usort($candidates, static function (array $a, array $b): int {
            $qualityCompare = $b['quality'] <=> $a['quality'];

            return $qualityCompare !== 0 ? $qualityCompare : ($a['index'] <=> $b['index']);
        });

        return $candidates[0]['locale'];
    }
}
