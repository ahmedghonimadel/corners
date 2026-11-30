<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\HomeSectionType;
use App\Enums\PageType;
use App\Models\BlogPost;
use App\Models\HomeSection;
use App\Models\Menu;
use App\Models\Page;
use App\Models\Setting;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class ContentSeeder extends Seeder
{
    public function run(): void
    {
        /** @var list<array<string, mixed>> $menusData */
        $menusData = File::json(database_path('data/menus.json'));

        /** @var array<string, mixed> $settingsData */
        $settingsData = File::json(database_path('data/settings.json'));

        /** @var list<array<string, mixed>> $pagesData */
        $pagesData = File::json(database_path('data/pages.json'));

        /** @var list<array<string, mixed>> $postsData */
        $postsData = File::json(database_path('data/blog_posts.json'));

        /** @var list<array<string, mixed>> $sectionsData */
        $sectionsData = File::json(database_path('data/home_sections.json'));

        DB::transaction(function () use ($menusData, $settingsData, $pagesData, $postsData, $sectionsData): void {
            foreach ($menusData as $menu) {
                Menu::query()->updateOrCreate(
                    ['handle' => (string) $menu['handle']],
                    ['items' => $menu['items'] ?? []]
                );
            }

            foreach ($settingsData as $key => $value) {
                Setting::query()->updateOrCreate(
                    ['key' => (string) $key],
                    ['value' => $value]
                );
            }

            foreach ($pagesData as $page) {
                $type = PageType::tryFrom((string) ($page['type'] ?? 'page')) ?? PageType::Page;

                Page::query()->updateOrCreate(
                    [
                        'handle' => (string) $page['handle'],
                        'type' => $type,
                    ],
                    [
                        'title' => $page['title'],
                        'body' => $page['body'],
                        'is_published' => (bool) ($page['is_published'] ?? true),
                        'seo' => $page['seo'] ?? null,
                    ]
                );
            }

            foreach ($postsData as $post) {
                BlogPost::query()->updateOrCreate(
                    ['handle' => (string) $post['handle']],
                    [
                        'title' => $post['title'],
                        'excerpt' => $post['excerpt'] ?? null,
                        'body' => $post['body'],
                        'image' => $post['image'] ?? null,
                        'author' => $post['author'] ?? null,
                        'published_at' => $post['published_at'] ?? now(),
                    ]
                );
            }

            $maxPosition = -1;
            foreach ($sectionsData as $index => $section) {
                $position = (int) ($section['position'] ?? $index);
                $maxPosition = max($maxPosition, $position);
                $type = HomeSectionType::tryFrom((string) ($section['type'] ?? 'rich_text')) ?? HomeSectionType::RichText;

                HomeSection::query()->updateOrCreate(
                    ['position' => $position],
                    [
                        'type' => $type,
                        'is_visible' => (bool) ($section['is_visible'] ?? true),
                        'settings' => $section['settings'] ?? [],
                    ]
                );
            }

            if ($maxPosition >= 0) {
                HomeSection::query()->where('position', '>', $maxPosition)->delete();
            }
        });
    }
}
