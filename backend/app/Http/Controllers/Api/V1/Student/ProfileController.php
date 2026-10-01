<?php

namespace App\Http\Controllers\Api\V1\Student;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json([
            'user' => new UserResource($request->user()->load('preparations')),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'age' => ['nullable', 'integer', 'between:15,100'],
            'facebook_url' => ['nullable', 'string', 'max:255', 'url'],
            'preparing_for' => ['nullable', 'array'],
            'preparing_for.*' => ['integer', Rule::exists('categories', 'id')->whereNull('parent_id')],
        ]);

        $user = $request->user();
        $user->name = $validated['name'];
        $user->age = $validated['age'] ?? null;
        $user->facebook_url = $validated['facebook_url'] ?? null;
        $user->save();

        if (array_key_exists('preparing_for', $validated)) {
            $user->preparations()->sync($validated['preparing_for'] ?? []);
        }

        return response()->json([
            'message' => 'প্রোফাইল সফলভাবে হালনাগাদ হয়েছে।',
            'user' => new UserResource($user->load('preparations')),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = $request->user();

        if (! Hash::check($request->input('current_password'), $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => [__('auth.password')],
            ]);
        }

        $user->password = $request->input('password');
        $user->save();

        return response()->json([
            'message' => 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।',
        ]);
    }
}
