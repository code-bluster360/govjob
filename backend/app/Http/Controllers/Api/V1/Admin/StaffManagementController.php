<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Rules\BdMobile;
use App\Support\Mobile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StaffManagementController extends Controller
{
    /**
     * List staff accounts (architecture §7.5, §8).
     */
    public function index(): JsonResponse
    {
        $staff = User::query()
            ->where('role', UserRole::Staff)
            ->latest('id')
            ->get(['id', 'name', 'mobile', 'status', 'last_login_at', 'created_at']);

        return response()->json(['data' => $staff]);
    }

    /**
     * Create a staff account (admin only).
     */
    public function store(Request $request): JsonResponse
    {
        $request->merge([
            'mobile' => Mobile::normalize($request->input('mobile')),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'mobile' => ['required', new BdMobile, 'unique:users,mobile'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $user = new User([
            'name' => $validated['name'],
            'mobile' => $validated['mobile'],
            'password' => $validated['password'],
        ]);
        $user->role = UserRole::Staff;
        $user->status = UserStatus::Active;
        $user->mobile_verified_at = now();
        $user->save();

        return response()->json([
            'message' => 'স্টাফ অ্যাকাউন্ট তৈরি হয়েছে।',
            'data' => $user,
        ], 201);
    }

    /**
     * Update a staff account.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $staff = User::query()->where('role', UserRole::Staff)->findOrFail($id);

        if ($request->has('mobile')) {
            $request->merge(['mobile' => Mobile::normalize($request->input('mobile'))]);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'mobile' => ['required', new BdMobile, Rule::unique('users', 'mobile')->ignore($staff->id)],
            'password' => ['nullable', 'string', 'min:8'],
        ]);

        $staff->name = $validated['name'];
        $staff->mobile = $validated['mobile'];
        if (! empty($validated['password'])) {
            $staff->password = $validated['password'];
        }
        $staff->save();

        return response()->json([
            'message' => 'স্টাফ তথ্য হালনাগাদ হয়েছে।',
            'data' => $staff,
        ]);
    }

    /**
     * Toggle staff status (active <-> blocked).
     */
    public function toggleStatus(int $id): JsonResponse
    {
        $staff = User::query()->where('role', UserRole::Staff)->findOrFail($id);
        $staff->status = $staff->status === UserStatus::Active ? UserStatus::Blocked : UserStatus::Active;
        $staff->save();

        return response()->json([
            'message' => 'স্টাফ স্ট্যাটাস পরিবর্তিত হয়েছে।',
            'data' => $staff,
        ]);
    }
}
