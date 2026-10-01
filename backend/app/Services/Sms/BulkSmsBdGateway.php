<?php

namespace App\Services\Sms;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

/**
 * BulkSMSBD SMS Gateway driver.
 * Sends SMS via BulkSMSBD API endpoint (https://bulksmsbd.net/api/smsapi).
 */
class BulkSmsBdGateway implements SmsGateway
{
    public function __construct(
        private readonly ?string $apiKey = null,
        private readonly ?string $senderId = null,
        private readonly ?string $url = null,
        private readonly ?string $type = null,
    ) {}

    /**
     * Send an SMS message to a normalized Bangladeshi mobile number.
     *
     * @throws ValidationException when SMS fails to send
     */
    public function send(string $mobile, string $message): void
    {
        $url = $this->url ?? config('sms.bulksmsbd.url', 'https://bulksmsbd.net/api/smsapi');
        $apiKey = $this->apiKey ?? config('sms.bulksmsbd.api_key');
        $senderId = $this->senderId ?? config('sms.bulksmsbd.sender_id');
        $type = $this->type ?? config('sms.bulksmsbd.type', 'text');

        // Normalise number to standard 880XXXXXXXXXX or 01XXXXXXXXX expected by BulkSMSBD
        $formattedNumber = str_starts_with($mobile, '88') ? $mobile : '88'.$mobile;

        try {
            $response = Http::asForm()
                ->timeout(10)
                ->post($url, [
                    'api_key' => $apiKey,
                    'type' => $type,
                    'number' => $formattedNumber,
                    'senderid' => $senderId,
                    'message' => $message,
                ]);

            if (! $response->successful()) {
                Log::channel('sms')->error('BulkSMSBD HTTP error', [
                    'status' => $response->status(),
                    'body' => $response->body(),
                    'mobile' => $mobile,
                ]);

                throw ValidationException::withMessages([
                    'mobile' => [__('auth.otp_send_failed')],
                ]);
            }

            $data = $response->json();
            $responseCode = isset($data['response_code']) ? (int) $data['response_code'] : null;

            // 202 is the success response code for BulkSMSBD
            if ($responseCode !== 202) {
                Log::channel('sms')->error('BulkSMSBD API response error', [
                    'response_code' => $responseCode,
                    'error_message' => $data['error_message'] ?? 'Unknown error',
                    'mobile' => $mobile,
                ]);

                throw ValidationException::withMessages([
                    'mobile' => [__('auth.otp_send_failed')],
                ]);
            }

            Log::channel('sms')->info('BulkSMSBD sent successfully', [
                'mobile' => $mobile,
                'message_id' => $data['message_id'] ?? null,
            ]);
        } catch (ValidationException $e) {
            throw $e;
        } catch (\Throwable $e) {
            Log::channel('sms')->error('BulkSMSBD unexpected exception', [
                'error' => $e->getMessage(),
                'mobile' => $mobile,
            ]);

            throw ValidationException::withMessages([
                'mobile' => [__('auth.otp_send_failed')],
            ]);
        }
    }
}
