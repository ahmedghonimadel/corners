<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateSettingRequest;
use App\Http\Resources\Admin\SettingResource;
use App\Models\Setting;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class SettingController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Setting::class);

        return SettingResource::collection(Setting::query()->orderBy('key')->get());
    }

    public function show(string $key): SettingResource
    {
        $setting = $this->findSetting($key);
        Gate::authorize('view', $setting);

        return new SettingResource($setting);
    }

    public function update(UpdateSettingRequest $request, string $key): SettingResource
    {
        $setting = $this->findSetting($key);
        Gate::authorize('update', $setting);

        $setting->update($request->validated());

        return new SettingResource($setting->fresh());
    }

    private function findSetting(string $key): Setting
    {
        return Setting::query()
            ->where('key', $key)
            ->when(ctype_digit($key), fn ($query) => $query->orWhere('id', (int) $key))
            ->firstOrFail();
    }
}
