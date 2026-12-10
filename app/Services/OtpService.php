<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class OtpService
{
    protected string $msg91BaseUrl = 'https://api.msg91.com/api/v5/widget';
    protected string $msg91WidgetId = '';
    protected string $msg91AuthKey = '';
    protected string $msg91TokenAuth = '';

    public function __construct()
    {
        $this->msg91WidgetId = trim((string) config('services.msg91.widget_id', ''));
        $this->msg91AuthKey = trim((string) config('services.msg91.auth_key', ''));
        $this->msg91TokenAuth = trim((string) config('services.msg91.token_auth', ''));
    }

    protected function normalizePhone(string $phone): string
    {
        $clean = preg_replace('/\D/', '', $phone);
        if (str_starts_with($clean, '91') && strlen($clean) === 12) {
            return substr($clean, 2);
        }

        return $clean;
    }

    /**
     * Send OTP to a 10-digit Indian mobile number via MSG91 OTP Widget server API.
     *
     * @param string $phone
     * @return array ['status' => bool, 'sessionId' => string|null, 'message' => string]
     */
    public function sendOtp(string $phone): array
    {
        $cleanPhone = $this->normalizePhone($phone);

        if ($this->msg91WidgetId === '' || ($this->msg91AuthKey === '' && $this->msg91TokenAuth === '')) {
            Log::error('OtpService: MSG91_WIDGET_ID or MSG91_AUTH_KEY/MSG91_TOKEN_AUTH is missing.');
            return [
                'status'  => false,
                'message' => 'SMS service configuration is missing.',
            ];
        }

        try {
            $payload = [
                'widgetId'   => $this->msg91WidgetId,
                'identifier' => "91{$cleanPhone}",
            ];
            if ($this->msg91TokenAuth !== '') {
                $payload['tokenAuth'] = $this->msg91TokenAuth;
            }

            $response = $this->msg91Client()->post("{$this->msg91BaseUrl}/sendOtp", $payload);
            $data = $response->json();

            $isSuccess = $response->successful()
                && isset($data['type'])
                && strtolower((string) $data['type']) === 'success';

            if ($isSuccess) {
                Log::info('OtpService: MSG91 sendOtp dispatch', [
                    'phone'    => $cleanPhone,
                    'status'   => $response->status(),
                    'response' => $data,
                ]);
                $reqId = trim((string) ($data['reqId'] ?? $data['data']['reqId'] ?? $data['message'] ?? ''));
                if ($reqId === '') {
                    return [
                        'status'  => false,
                        'message' => 'Unable to initiate OTP session. Please try again.',
                    ];
                }

                Cache::put("ats_msg91_req_{$reqId}", [
                    'phone' => $cleanPhone,
                ], now()->addMinutes(20));

                return [
                    'status'    => true,
                    'sessionId' => $reqId,
                    'message'   => 'SMS OTP sent successfully.',
                ];
            }

            Log::error('OtpService: MSG91 sendOtp failed', [
                'phone'     => $cleanPhone,
                'widget_id' => $this->msg91WidgetId,
                'status'    => $response->status(),
                'body'      => $response->body(),
            ]);

            return [
                'status'  => false,
                'message' => $this->friendlyMsg91Error($data['message'] ?? $data['error'] ?? null, 'Unable to send SMS OTP. Please try again.'),
            ];
        } catch (Throwable $e) {
            Log::error('OtpService: MSG91 sendOtp exception: ' . $e->getMessage(), [
                'phone' => $cleanPhone,
            ]);

            return [
                'status'  => false,
                'message' => 'An error occurred while sending OTP. Please try again later.',
            ];
        }
    }

    /**
     * Verify OTP entered by user via MSG91 OTP Widget server API.
     *
     * @param string $sessionId
     * @param string $otp
     * @param string|null $phone
     * @return array ['status' => bool, 'message' => string]
     */
    public function verifyOtp(string $sessionId, string $otp, ?string $phone = null): array
    {
        $cleanOtp = trim($otp);
        $reqId = trim($sessionId);
        $cleanPhone = $phone !== null && trim($phone) !== '' ? $this->normalizePhone($phone) : null;

        if ($this->msg91WidgetId === '' || ($this->msg91AuthKey === '' && $this->msg91TokenAuth === '')) {
            Log::error('OtpService: MSG91_WIDGET_ID or MSG91_AUTH_KEY/MSG91_TOKEN_AUTH is missing.');
            return [
                'status'  => false,
                'message' => 'SMS service configuration is missing.',
            ];
        }

        $cacheKey = "ats_msg91_req_{$reqId}";
        $cached = Cache::get($cacheKey);
        if ($cached && $cleanPhone !== null && !empty($cached['phone']) && $cached['phone'] !== $cleanPhone) {
            return [
                'status'  => false,
                'message' => 'OTP session does not match this mobile number.',
            ];
        }

        try {
            $payload = [
                'widgetId' => $this->msg91WidgetId,
                'reqId'    => $reqId,
                'otp'      => $cleanOtp,
            ];
            if ($this->msg91TokenAuth !== '') {
                $payload['tokenAuth'] = $this->msg91TokenAuth;
            }

            $response = $this->msg91Client()->post("{$this->msg91BaseUrl}/verifyOtp", $payload);
            $data = $response->json();

            $isSuccess = $response->successful()
                && isset($data['type'])
                && strtolower((string) $data['type']) === 'success';

            if ($isSuccess) {
                Log::info('OtpService: MSG91 verifyOtp dispatch', [
                    'reqId'    => $reqId,
                    'status'   => $response->status(),
                    'response' => $data,
                ]);
                Cache::forget($cacheKey);
                return [
                    'status'  => true,
                    'message' => 'OTP verified successfully.',
                ];
            }

            Log::error('OtpService: MSG91 verifyOtp failed', [
                'reqId'     => $reqId,
                'widget_id' => $this->msg91WidgetId,
                'status'    => $response->status(),
                'body'      => $response->body(),
            ]);

            return [
                'status'  => false,
                'message' => $this->friendlyMsg91Error($data['message'] ?? $data['error'] ?? null, 'Invalid or expired verification code. Please check and try again.'),
            ];
        } catch (Throwable $e) {
            Log::error('OtpService: MSG91 verifyOtp exception: ' . $e->getMessage(), [
                'reqId' => $reqId,
            ]);

            return [
                'status'  => false,
                'message' => 'An error occurred while verifying OTP. Please try again later.',
            ];
        }
    }

    protected function msg91Client()
    {
        $headers = [
            'Accept'       => 'application/json',
            'Content-Type' => 'application/json',
        ];
        if ($this->msg91AuthKey !== '') {
            $headers['authkey'] = $this->msg91AuthKey;
        }

        return Http::withoutVerifying()->timeout(12)->withHeaders($headers)->asJson();
    }

    protected function friendlyMsg91Error(?string $rawMessage, string $fallback): string
    {
        if (!$rawMessage) {
            return $fallback;
        }
        $lower = strtolower($rawMessage);
        if (str_contains($lower, 'invalid otp') || str_contains($lower, 'not match') || str_contains($lower, 'incorrect')) {
            return 'Incorrect OTP code. Please enter the correct 4-digit code.';
        }
        if (str_contains($lower, 'expired')) {
            return 'OTP has expired. Please request a new OTP.';
        }
        if (str_contains($lower, 'balance') || str_contains($lower, 'fund')) {
            return 'SMS balance is low. Please recharge MSG91 wallet.';
        }

        return $rawMessage;
    }
}
