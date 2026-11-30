<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\PageType;
use App\Models\Concerns\HasTranslations;
use Database\Factories\PageFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Page extends Model
{
    /** @use HasFactory<PageFactory> */
    use HasFactory, HasTranslations;

    /**
     * @var list<string>
     */
    protected array $translatable = ['title', 'body'];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'handle',
        'type',
        'title',
        'body',
        'is_published',
        'seo',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => PageType::class,
            'title' => 'array',
            'body' => 'array',
            'is_published' => 'boolean',
            'seo' => 'array',
        ];
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }

    public function scopeOfType(Builder $query, PageType $type): Builder
    {
        return $query->where('type', $type);
    }
}
