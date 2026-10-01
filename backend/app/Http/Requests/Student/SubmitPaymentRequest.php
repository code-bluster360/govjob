<?php

namespace App\Http\Requests\Student;

use App\Rules\BdMobile;
use Illuminate\Foundation\Http\FormRequest;

class SubmitPaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $maxKb = (int) config('govjob.uploads.screenshot_kb', 2048);

        return [
            'name' => ['required', 'string', 'max:100'],
            'payment_method_id' => ['required', 'integer', 'exists:payment_methods,id'],
            'sender_number' => ['required', new BdMobile],
            'transaction_id' => ['required', 'string', 'max:50'],
            'amount' => ['required', 'integer', 'min:1'],
            'screenshot' => ['required', 'file', 'image', 'mimes:jpeg,png,jpg,webp', "max:{$maxKb}"],
        ];
    }
}
