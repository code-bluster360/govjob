<?php

namespace App\Http\Resources\Admin;

use App\Models\PaymentMethod;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin PaymentMethod
 */
class PaymentMethodResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'account_number' => $this->account_number,
            'account_type' => $this->account_type->value,
            'instructions' => $this->instructions,
            'logo_url' => $this->logo_url,
            'is_active' => $this->is_active,
            'is_usable' => $this->is_active && $this->account_number !== null,
            'sort_order' => $this->sort_order,
        ];
    }
}
