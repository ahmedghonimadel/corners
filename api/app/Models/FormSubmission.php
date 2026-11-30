<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\FormType;
use Database\Factories\FormSubmissionFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

class FormSubmission extends Model
{
    /** @use HasFactory<FormSubmissionFactory> */
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'type',
        'name',
        'email',
        'phone',
        'payload',
        'ip',
        'user_agent',
        'handled_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => FormType::class,
            'payload' => 'array',
            'handled_at' => 'datetime',
        ];
    }

    public function lead(): HasOne
    {
        return $this->hasOne(Lead::class);
    }

    public function scopeUnhandled(Builder $query): Builder
    {
        return $query->whereNull('handled_at');
    }
}
