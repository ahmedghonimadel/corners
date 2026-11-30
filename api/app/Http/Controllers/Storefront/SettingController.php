<?php

declare(strict_types=1);

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Http\Resources\Storefront\StorefrontFormatter;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;

class SettingController extends Controller
{
    public function index(): JsonResponse
    {
        $locale = app()->getLocale();

        /** @var array<string, mixed> $payload */
        $payload = Cache::remember(
            "storefront:settings:{$locale}",
            now()->addMinutes(10),
            function () use ($locale): array {
                $settings = Setting::query()->pluck('value', 'key');

                $brandRaw = is_array($settings->get('brand')) ? $settings->get('brand') : [];
                $brand = StorefrontFormatter::localizeRecursive($brandRaw, $locale);
                $brand = is_array($brand) ? $brand : [];

                $announcementRaw = is_array($settings->get('announcement')) ? $settings->get('announcement') : [];
                $announcementMessagesRaw = $announcementRaw['messages'] ?? $announcementRaw;
                $announcementMessages = is_array($announcementMessagesRaw)
                    ? array_values(array_filter(
                        array_map(
                            static function (mixed $msg) use ($locale): string {
                                $localized = StorefrontFormatter::localizeRecursive($msg, $locale);

                                return is_string($localized) ? $localized : '';
                            },
                            $announcementMessagesRaw
                        ),
                        static fn (string $msg): bool => $msg !== '',
                    ))
                    : [];

                $contactRaw = is_array($settings->get('contact')) ? $settings->get('contact') : [];
                $contact = StorefrontFormatter::localizeRecursive($contactRaw, $locale);
                $contact = is_array($contact) ? $contact : [];

                $socialRaw = is_array($settings->get('social')) ? $settings->get('social') : [];
                $social = [];
                foreach ($socialRaw as $key => $url) {
                    if (is_string($key) && is_string($url) && $url !== '') {
                        $social[$key] = $url;
                    }
                }

                $iconsRaw = is_array($settings->get('text_with_icons')) ? $settings->get('text_with_icons') : [];
                $iconItemsRaw = is_array($iconsRaw['items'] ?? null) ? $iconsRaw['items'] : $iconsRaw;
                $textWithIcons = [];
                if (is_array($iconItemsRaw)) {
                    foreach ($iconItemsRaw as $item) {
                        if (! is_array($item)) {
                            continue;
                        }
                        $localized = StorefrontFormatter::localizeRecursive($item, $locale);
                        if (! is_array($localized)) {
                            continue;
                        }
                        $textWithIcons[] = [
                            'icon' => (string) ($localized['icon'] ?? ''),
                            'title' => (string) ($localized['title'] ?? ''),
                            'text' => (string) ($localized['text'] ?? ''),
                        ];
                    }
                }

                $newsletterRaw = is_array($settings->get('newsletter')) ? $settings->get('newsletter') : [];
                $newsletter = StorefrontFormatter::localizeRecursive($newsletterRaw, $locale);
                $newsletter = is_array($newsletter) ? $newsletter : [];

                return [
                    'brand' => [
                        'name' => (string) ($brand['name'] ?? 'SHAGHAF HOME'),
                        'logo' => StorefrontFormatter::imageUrl(is_string($brand['logo'] ?? null) ? $brand['logo'] : null) ?? '',
                        'logo_white' => StorefrontFormatter::imageUrl(is_string($brand['logo_white'] ?? null) ? $brand['logo_white'] : null),
                    ],
                    'announcement' => [
                        'messages' => $announcementMessages,
                    ],
                    'contact' => [
                        'email' => (string) ($contact['email'] ?? ''),
                        'phone' => (string) ($contact['phone'] ?? ''),
                        'whatsapp' => is_string($contact['whatsapp'] ?? null) ? $contact['whatsapp'] : null,
                        'address' => is_string($contact['address'] ?? null) ? $contact['address'] : null,
                    ],
                    'social' => $social === [] ? (object) [] : $social,
                    'text_with_icons' => $textWithIcons,
                    'newsletter' => [
                        'title' => (string) ($newsletter['title'] ?? ''),
                        'text' => (string) ($newsletter['text'] ?? ''),
                    ],
                ];
            }
        );

        return response()->json(['data' => $payload]);
    }
}
