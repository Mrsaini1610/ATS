<?php

namespace App\Services;

use App\Models\ExperienceLetter;
use App\Models\SalarySlip;
use App\Models\SiteSetting;
use Carbon\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Mccarlosen\LaravelMpdf\Facades\LaravelMpdf as PDF;

class HrDocumentService
{
    public static function resolveCompanyLogoPath(?string $customLogo = null): ?string
    {
        if (!empty($customLogo)) {
            if (!str_starts_with($customLogo, 'http') && Storage::disk('public')->exists($customLogo)) {
                return Storage::disk('public')->path($customLogo);
            }
        }

        if (file_exists(public_path('images/logo.png'))) {
            return public_path('images/logo.png');
        }

        $setting = SiteSetting::where('key', 'light_logo_path')->first();
        if ($setting?->value && Storage::disk('public')->exists($setting->value)) {
            return Storage::disk('public')->path($setting->value);
        }

        return null;
    }

    public static function generateSalarySlipPdf(SalarySlip $slip): string
    {
        $logoPath = self::resolveCompanyLogoPath($slip->company_logo);
        $payPeriodLabel = $slip->pay_period ?: Carbon::createFromDate((int) $slip->year, (int) $slip->month, 1)->format('F Y');
        $netInWords = self::amountToIndianWords((float) $slip->net_salary);

        Storage::disk('public')->makeDirectory('hr_documents/salary_slips');
        $relativePath = 'hr_documents/salary_slips/salary-slip-' . $slip->uuid . '.pdf';

        $pdf = PDF::loadView('pdf.salary_slip', [
            'slip'           => $slip,
            'logoPath'       => $logoPath,
            'payPeriodLabel' => $payPeriodLabel,
            'netInWords'     => $netInWords,
        ]);

        $pdf->save(storage_path('app/public/' . $relativePath));
        $slip->update(['pdf_path' => $relativePath]);

        return $relativePath;
    }

    public static function generateExperienceLetterPdf(ExperienceLetter $letter): string
    {
        $logoPath = self::resolveCompanyLogoPath($letter->company_logo);

        Storage::disk('public')->makeDirectory('hr_documents/experience_letters');
        $relativePath = 'hr_documents/experience_letters/experience-letter-' . $letter->uuid . '.pdf';

        $pdf = PDF::loadView('pdf.experience_letter', [
            'letter'   => $letter,
            'logoPath' => $logoPath,
        ]);

        $pdf->save(storage_path('app/public/' . $relativePath));
        $letter->update(['pdf_path' => $relativePath]);

        return $relativePath;
    }

    public static function sendSalarySlipEmail(SalarySlip $slip): bool
    {
        if (empty($slip->candidate_email)) {
            return false;
        }

        if (empty($slip->pdf_path) || !Storage::disk('public')->exists($slip->pdf_path)) {
            self::generateSalarySlipPdf($slip);
        }

        $payPeriodLabel = $slip->pay_period ?: Carbon::createFromDate((int) $slip->year, (int) $slip->month, 1)->format('F Y');
        $fullPdfPath = storage_path('app/public/' . ltrim($slip->pdf_path, '/'));

        $sent = MailService::sendViewEmail(
            $slip->candidate_email,
            "Salary Slip for {$payPeriodLabel} - {$slip->company_name}",
            'emails.hr_document_sent',
            [
                'candidateName' => $slip->candidate_name,
                'companyName'   => $slip->company_name,
                'docTitle'      => "Salary Slip — {$payPeriodLabel}",
                'docTypeLabel'  => "Salary Slip ({$payPeriodLabel})",
                'highlights'    => [
                    'Slip Number'  => $slip->slip_number,
                    'Pay Period'   => $payPeriodLabel,
                    'Designation'  => $slip->designation ?: 'Employee',
                    'Net Payable'  => '₹' . number_format((float) $slip->net_salary, 2),
                ],
            ],
            $slip->candidate_name,
            MailService::getFromNotification(),
            $slip->company_name,
            [[
                'path' => $fullPdfPath,
                'as'   => 'Salary-Slip-' . Str::slug($slip->candidate_name . '-' . $payPeriodLabel) . '.pdf',
                'mime' => 'application/pdf',
            ]]
        );

        if ($sent) {
            $slip->update(['email_sent_at' => now()]);
        }

        return $sent;
    }

    public static function sendExperienceLetterEmail(ExperienceLetter $letter): bool
    {
        if (empty($letter->candidate_email)) {
            return false;
        }

        if (empty($letter->pdf_path) || !Storage::disk('public')->exists($letter->pdf_path)) {
            self::generateExperienceLetterPdf($letter);
        }

        $fullPdfPath = storage_path('app/public/' . ltrim($letter->pdf_path, '/'));

        $sent = MailService::sendViewEmail(
            $letter->candidate_email,
            "Experience Certificate - {$letter->company_name}",
            'emails.hr_document_sent',
            [
                'candidateName' => $letter->candidate_name,
                'companyName'   => $letter->company_name,
                'docTitle'      => 'Experience & Relieving Certificate',
                'docTypeLabel'  => 'Experience Letter',
                'highlights'    => [
                    'Reference No'   => $letter->letter_number,
                    'Designation'    => $letter->designation,
                    'Tenure'         => $letter->joining_date->format('d M Y') . ' to ' . $letter->relieving_date->format('d M Y'),
                    'Company'        => $letter->company_name,
                ],
            ],
            $letter->candidate_name,
            MailService::getFromNotification(),
            $letter->company_name,
            [[
                'path' => $fullPdfPath,
                'as'   => 'Experience-Letter-' . Str::slug($letter->candidate_name) . '.pdf',
                'mime' => 'application/pdf',
            ]]
        );

        if ($sent) {
            $letter->update(['email_sent_at' => now()]);
        }

        return $sent;
    }

    public static function amountToIndianWords(float $number): string
    {
        $no = (int) floor($number);
        if ($no <= 0) {
            return 'Rupees Zero';
        }

        $words = [
            0 => '', 1 => 'One', 2 => 'Two', 3 => 'Three', 4 => 'Four', 5 => 'Five',
            6 => 'Six', 7 => 'Seven', 8 => 'Eight', 9 => 'Nine', 10 => 'Ten',
            11 => 'Eleven', 12 => 'Twelve', 13 => 'Thirteen', 14 => 'Fourteen',
            15 => 'Fifteen', 16 => 'Sixteen', 17 => 'Seventeen', 18 => 'Eighteen',
            19 => 'Nineteen', 20 => 'Twenty', 30 => 'Thirty', 40 => 'Forty',
            50 => 'Fifty', 60 => 'Sixty', 70 => 'Seventy', 80 => 'Eighty', 90 => 'Ninety',
        ];
        $digits = ['', 'Hundred', 'Thousand', 'Lakh', 'Crore'];
        $str = [];
        $i = 0;

        while ($no > 0) {
            $divider = ($i === 2) ? 10 : 100;
            $chunk = $no % $divider;
            $no = (int) ($no / $divider);
            $i += ($divider === 10) ? 1 : 2;
            if ($chunk) {
                $plural = (($counter = count($str)) && $chunk > 9) ? '' : '';
                $hundred = ($counter === 1 && ($str[0] ?? '')) ? ' and ' : '';
                if ($chunk < 21) {
                    $str[] = $words[$chunk] . ' ' . $digits[$counter] . $plural . ' ' . $hundred;
                } else {
                    $str[] = $words[(int) floor($chunk / 10) * 10] . ' ' . $words[$chunk % 10] . ' ' . $digits[$counter] . $plural . ' ' . $hundred;
                }
            } else {
                $str[] = null;
            }
        }

        $rupees = trim(preg_replace('/\s+/', ' ', implode('', array_reverse(array_filter($str)))));
        return 'Rupees ' . ($rupees ?: 'Zero');
    }
}
