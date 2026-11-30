<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReorderHomeSectionsRequest;
use App\Http\Requests\Admin\UpdateHomeSectionRequest;
use App\Http\Resources\Admin\HomeSectionResource;
use App\Models\HomeSection;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class HomeSectionController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', HomeSection::class);

        return HomeSectionResource::collection(HomeSection::query()->ordered()->get());
    }

    public function update(UpdateHomeSectionRequest $request, HomeSection $homeSection): HomeSectionResource
    {
        Gate::authorize('update', $homeSection);

        $homeSection->update($request->validated());

        return new HomeSectionResource($homeSection->fresh());
    }

    public function reorder(ReorderHomeSectionsRequest $request): AnonymousResourceCollection
    {
        Gate::authorize('reorder', HomeSection::class);

        /** @var list<int> $ids */
        $ids = array_map('intval', $request->validated('ids'));

        DB::transaction(function () use ($ids): void {
            foreach ($ids as $position => $id) {
                HomeSection::query()->whereKey($id)->update(['position' => $position]);
            }
        });

        return HomeSectionResource::collection(HomeSection::query()->ordered()->get());
    }
}
