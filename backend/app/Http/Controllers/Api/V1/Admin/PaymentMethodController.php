<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PaymentMethodRequest;
use App\Http\Resources\Admin\PaymentMethodResource;
use App\Models\FormResponse;
use App\Models\PaymentMethod;
use App\Services\MediaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

class PaymentMethodController extends Controller
{
    public function __construct(private readonly MediaService $media) {}

    public function index(): AnonymousResourceCollection
    {
        return PaymentMethodResource::collection(PaymentMethod::query()->ordered()->get());
    }

    public function store(PaymentMethodRequest $request): JsonResponse
    {
        $method = PaymentMethod::create($request->safe()->except(['logo', 'remove_logo']));

        if ($request->hasFile('logo')) {
            $method->update(['logo_path' => $this->media->storePaymentMethodLogo($method, $request->file('logo'))]);
        }

        return (new PaymentMethodResource($method))->response()->setStatusCode(201);
    }

    public function show(PaymentMethod $paymentMethod): PaymentMethodResource
    {
        return new PaymentMethodResource($paymentMethod);
    }

    public function update(PaymentMethodRequest $request, PaymentMethod $paymentMethod): PaymentMethodResource
    {
        $paymentMethod->fill($request->safe()->except(['logo', 'remove_logo']));
        $replaced = null;

        if ($request->hasFile('logo')) {
            $replaced = $paymentMethod->logo_path;
            $paymentMethod->logo_path = $this->media->storePaymentMethodLogo($paymentMethod, $request->file('logo'));
        } elseif ($request->boolean('remove_logo')) {
            $replaced = $paymentMethod->logo_path;
            $paymentMethod->logo_path = null;
        }

        $paymentMethod->save();
        $this->media->deletePublic($replaced);

        return new PaymentMethodResource($paymentMethod);
    }

    public function destroy(PaymentMethod $paymentMethod): Response
    {
        if (FormResponse::query()->where('payment_method_id', $paymentMethod->id)->exists()) {
            throw ValidationException::withMessages(['payment_method' => __('govjob.payment_method.in_use')]);
        }

        $paymentMethod->delete();
        $this->media->deletePublic($paymentMethod->logo_path);

        return response()->noContent();
    }
}
