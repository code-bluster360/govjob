<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\FreeVideo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class FreeVideoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $videos = FreeVideo::query()
            ->with('category:id,name,slug')
            ->when($request->query('q'), fn ($q, $term) => $q->where('title', 'like', '%'.addcslashes($term, '%_\\').'%'))
            ->when($request->query('category_id'), fn ($q, $id) => $q->where('category_id', $id))
            ->when($request->has('is_published'), fn ($q) => $q->where('is_published', filter_var($request->query('is_published'), FILTER_VALIDATE_BOOLEAN)))
            ->ordered()
            ->paginate(min(max((int) $request->query('per_page', 20), 1), 100))
            ->withQueryString();

        return response()->json($videos);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'youtube_url' => ['required_without:youtube_id', 'nullable', 'string'],
            'youtube_id' => ['required_without:youtube_url', 'nullable', 'string', 'max:64'],
            'description' => ['nullable', 'string'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_published' => ['nullable', 'boolean'],
        ]);

        $rawYoutube = $validated['youtube_url'] ?? $validated['youtube_id'] ?? null;
        $youtubeId = FreeVideo::extractYoutubeId($rawYoutube);

        if (! $youtubeId) {
            return response()->json([
                'message' => 'সঠিক ইউটিউব ভিডিও লিংক বা আইডি দিন।',
                'errors' => ['youtube_url' => ['সঠিক ইউটিউব ভিডিও লিংক বা আইডি দিন।']],
            ], 422);
        }

        $video = FreeVideo::create([
            'title' => $validated['title'],
            'category_id' => $validated['category_id'] ?? null,
            'youtube_id' => $youtubeId,
            'description' => $validated['description'] ?? null,
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'is_published' => (bool) ($validated['is_published'] ?? true),
            'published_at' => ($validated['is_published'] ?? true) ? now() : null,
        ]);

        return response()->json($video->load('category:id,name,slug'), 201);
    }

    public function show(FreeVideo $freeVideo): JsonResponse
    {
        return response()->json($freeVideo->load('category:id,name,slug'));
    }

    public function update(Request $request, FreeVideo $freeVideo): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'youtube_url' => ['nullable', 'string'],
            'youtube_id' => ['nullable', 'string', 'max:64'],
            'description' => ['nullable', 'string'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_published' => ['nullable', 'boolean'],
        ]);

        if (isset($validated['youtube_url']) || isset($validated['youtube_id'])) {
            $rawYoutube = $validated['youtube_url'] ?? $validated['youtube_id'];
            $youtubeId = FreeVideo::extractYoutubeId($rawYoutube);
            if (! $youtubeId) {
                return response()->json([
                    'message' => 'সঠিক ইউটিউব ভিডিও লিংক বা আইডি দিন।',
                    'errors' => ['youtube_url' => ['সঠিক ইউটিউব ভিডিও লিংক বা আইডি দিন।']],
                ], 422);
            }
            $validated['youtube_id'] = $youtubeId;
            unset($validated['youtube_url']);
        }

        if (isset($validated['is_published']) && $validated['is_published'] && ! $freeVideo->published_at) {
            $validated['published_at'] = now();
        }

        $freeVideo->update($validated);

        return response()->json($freeVideo->fresh('category:id,name,slug'));
    }

    public function destroy(FreeVideo $freeVideo): Response
    {
        $freeVideo->delete();

        return response()->noContent();
    }
}
