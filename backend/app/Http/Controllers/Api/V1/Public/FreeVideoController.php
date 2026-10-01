<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\FreeVideo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FreeVideoController extends Controller
{
    /**
     * Public list of published free videos (architecture §8).
     */
    public function __invoke(Request $request): JsonResponse
    {
        $videos = FreeVideo::query()
            ->published()
            ->ordered()
            ->with('category:id,name,slug')
            ->when($request->query('category'), fn ($q, $slug) => $q->whereHas('category', fn ($c) => $c->where('slug', $slug)))
            ->paginate(min(max((int) $request->query('per_page', 12), 1), 48));

        return response()->json($videos);
    }
}
