<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'mobile' => $this->mobile,
            'role' => $this->role->value,
            'can_manage_materials' => $this->resource->canManageMaterials(),
            'age' => $this->age,
            'facebook_url' => $this->facebook_url,
            'preparing_for' => $this->whenLoaded('preparations', fn () => $this->preparations->pluck('id')->all()),
        ];
    }
}
