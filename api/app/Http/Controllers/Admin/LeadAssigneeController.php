<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\Sales\LeadAssigneeResource;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class LeadAssigneeController extends Controller
{
    public function __invoke(Request $request): AnonymousResourceCollection
    {
        abort_unless((bool) $request->user()?->can('leads.assign'), 403);

        $assignees = User::query()
            ->select(['id', 'name'])
            ->where(static function (Builder $query): void {
                $query->permission('leads.view')
                    ->orWhereHas('roles', static function (Builder $roleQuery): void {
                        $roleQuery->where('name', 'super-admin');
                    });
            })
            ->orderBy('name')
            ->get();

        return LeadAssigneeResource::collection($assignees);
    }
}
