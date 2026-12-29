<?php

namespace App\Services;

use App\Models\CandidateJoining;
use App\Models\CandidateLineup;
use App\Models\User;

class CandidateDuplicateService
{
    /**
     * Normalize a phone string to canonical 10-digit Indian mobile number when possible.
     */
    public static function normalizePhone(?string $raw): string
    {
        $digits = preg_replace('/\D+/', '', (string) $raw);
        if ($digits === '') {
            return '';
        }
        if (strlen($digits) === 12 && str_starts_with($digits, '91')) {
            return substr($digits, 2);
        }
        if (strlen($digits) === 11 && str_starts_with($digits, '0')) {
            return substr($digits, 1);
        }
        if (strlen($digits) > 10) {
            return substr($digits, -10);
        }
        return $digits;
    }

    /**
     * Normalize email to lowercase trimmed string.
     */
    public static function normalizeEmail(?string $raw): string
    {
        return trim(strtolower((string) $raw));
    }

    /**
     * Find duplicate phone/email across candidate Users table.
     *
     * @return array{phone:?User,email:?User}
     */
    public static function checkUserDuplicates(?string $phone, ?string $email, ?int $ignoreUserId = null): array
    {
        $normPhone = self::normalizePhone($phone);
        $normEmail = self::normalizeEmail($email);

        $phoneMatch = null;
        if ($normPhone !== '') {
            $q = User::query();
            if ($ignoreUserId) {
                $q->where('id', '!=', $ignoreUserId);
            }
            $phoneMatch = $q->where(function ($sub) use ($normPhone) {
                $sub->where('phone', $normPhone)
                    ->orWhereRaw("RIGHT(REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), '+', ''), ' ', ''), '-', ''), 10) = ?", [$normPhone]);
            })->first();
        }

        $emailMatch = null;
        if ($normEmail !== '') {
            $q = User::query();
            if ($ignoreUserId) {
                $q->where('id', '!=', $ignoreUserId);
            }
            $emailMatch = $q->whereRaw('LOWER(TRIM(COALESCE(email, ""))) = ?', [$normEmail])->first();
        }

        return ['phone' => $phoneMatch, 'email' => $emailMatch];
    }

    /**
     * Find duplicate phone/email across candidate_lineups table.
     *
     * @return array{phone:?CandidateLineup,email:?CandidateLineup}
     */
    public static function checkLineupDuplicates(?string $phone, ?string $email, ?int $ignoreLineupId = null): array
    {
        $normPhone = self::normalizePhone($phone);
        $normEmail = self::normalizeEmail($email);

        $phoneMatch = null;
        if ($normPhone !== '') {
            $q = CandidateLineup::query();
            if ($ignoreLineupId) {
                $q->where('id', '!=', $ignoreLineupId);
            }
            $phoneMatch = $q->where(function ($sub) use ($normPhone) {
                $sub->where('phone', $normPhone)
                    ->orWhereRaw("RIGHT(REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), '+', ''), ' ', ''), '-', ''), 10) = ?", [$normPhone]);
            })->first();
        }

        $emailMatch = null;
        if ($normEmail !== '') {
            $q = CandidateLineup::query();
            if ($ignoreLineupId) {
                $q->where('id', '!=', $ignoreLineupId);
            }
            $emailMatch = $q->whereRaw('LOWER(TRIM(COALESCE(email, ""))) = ?', [$normEmail])->first();
        }

        return ['phone' => $phoneMatch, 'email' => $emailMatch];
    }

    /**
     * Find duplicate phone/email across candidate_joinings table.
     *
     * @return array{phone:?CandidateJoining,email:?CandidateJoining}
     */
    public static function checkJoiningDuplicates(?string $phone, ?string $email, ?int $ignoreJoiningId = null): array
    {
        $normPhone = self::normalizePhone($phone);
        $normEmail = self::normalizeEmail($email);

        $phoneMatch = null;
        if ($normPhone !== '') {
            $q = CandidateJoining::query();
            if ($ignoreJoiningId) {
                $q->where('id', '!=', $ignoreJoiningId);
            }
            $phoneMatch = $q->where(function ($sub) use ($normPhone) {
                $sub->where('candidate_phone', $normPhone)
                    ->orWhereRaw("RIGHT(REPLACE(REPLACE(REPLACE(COALESCE(candidate_phone, ''), '+', ''), ' ', ''), '-', ''), 10) = ?", [$normPhone]);
            })->first();
        }

        $emailMatch = null;
        if ($normEmail !== '') {
            $q = CandidateJoining::query();
            if ($ignoreJoiningId) {
                $q->where('id', '!=', $ignoreJoiningId);
            }
            $emailMatch = $q->whereRaw('LOWER(TRIM(COALESCE(candidate_email, ""))) = ?', [$normEmail])->first();
        }

        return ['phone' => $phoneMatch, 'email' => $emailMatch];
    }
}
