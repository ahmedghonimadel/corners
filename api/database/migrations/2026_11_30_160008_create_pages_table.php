<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pages', function (Blueprint $table): void {
            $table->id();
            $table->string('handle');
            $table->string('type', 32)->default('page')->index();
            $table->json('title');
            $table->json('body');
            $table->boolean('is_published')->default(true)->index();
            $table->json('seo')->nullable();
            $table->timestamps();

            $table->unique(['handle', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pages');
    }
};
