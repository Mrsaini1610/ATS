<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Salary Slip - {{ $slip->candidate_name }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; color: #0f172a; font-size: 11.5px; line-height: 1.5; margin: 0; padding: 14px 20px; }
        .header { border-bottom: 3px solid #0c3da4; padding-bottom: 12px; margin-bottom: 16px; }
        .header-table { width: 100%; border-collapse: collapse; }
        .logo { max-height: 48px; max-width: 160px; margin-bottom: 6px; }
        .company-name { font-size: 19px; font-weight: bold; color: #0c3da4; }
        .company-sub { font-size: 10.5px; color: #475569; margin-top: 2px; }
        .title-banner { background: #eff6ff; border: 1px solid #bfdbfe; border-left: 4px solid #0c3da4; padding: 8px 12px; margin-bottom: 14px; }
        .title-banner strong { font-size: 14px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.4px; }
        .grid-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        .grid-table th, .grid-table td { border: 1px solid #cbd5e1; padding: 6px 9px; font-size: 11px; vertical-align: top; }
        .grid-table .lbl { background: #f8fafc; font-weight: bold; color: #334155; width: 18%; }
        .grid-table .val { width: 32%; color: #0f172a; }
        .salary-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        .salary-table th { background: #0c3da4; color: #ffffff; padding: 7px 10px; font-size: 11px; text-align: left; text-transform: uppercase; border: 1px solid #0c3da4; }
        .salary-table th.num, .salary-table td.num { text-align: right; }
        .salary-table td { border: 1px solid #cbd5e1; padding: 6px 10px; font-size: 11px; }
        .salary-table .total-row td { background: #f1f5f9; font-weight: bold; color: #0f172a; }
        .net-box { background: #ecfdf5; border: 1.5px solid #34d399; border-radius: 6px; padding: 11px 14px; margin-bottom: 14px; }
        .net-table { width: 100%; border-collapse: collapse; }
        .net-amount { font-size: 17px; font-weight: bold; color: #065f46; text-align: right; }
        .words { font-size: 10.5px; color: #065f46; margin-top: 3px; }
        .remarks-box { background: #f8fafc; border: 1px solid #e2e8f0; padding: 8px 11px; font-size: 10.5px; color: #334155; margin-bottom: 16px; }
        .footer-note { margin-top: 20px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 9.5px; color: #64748b; text-align: center; }
    </style>
</head>
<body>
    <div class="header">
        <table class="header-table">
            <tr>
                <td style="vertical-align: middle;">
                    @if(!empty($logoPath) && file_exists($logoPath))
                        <img src="{{ $logoPath }}" alt="Logo" class="logo"><br>
                    @endif
                    <div class="company-name">{{ $slip->company_name }}</div>
                    @if(!empty($slip->company_address))
                        <div class="company-sub">{{ $slip->company_address }}</div>
                    @endif
                </td>
                <td style="text-align: right; vertical-align: top;">
                    <div style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: bold;">Payslip Reference</div>
                    <div style="font-size: 13px; font-weight: bold; color: #0c3da4;">{{ $slip->slip_number }}</div>
                    <div style="font-size: 10.5px; color: #475569; margin-top: 3px;">Issued: {{ now()->format('d M Y') }}</div>
                </td>
            </tr>
        </table>
    </div>

    <div class="title-banner">
        <strong>Salary Slip for {{ $payPeriodLabel }}</strong>
    </div>

    <table class="grid-table">
        <tr>
            <td class="lbl">Employee Name</td>
            <td class="val"><strong>{{ $slip->candidate_name }}</strong></td>
            <td class="lbl">Employee Code</td>
            <td class="val">{{ $slip->employee_code ?: '—' }}</td>
        </tr>
        <tr>
            <td class="lbl">Designation</td>
            <td class="val">{{ $slip->designation ?: '—' }}</td>
            <td class="lbl">Department</td>
            <td class="val">{{ $slip->department ?: '—' }}</td>
        </tr>
        <tr>
            <td class="lbl">Phone / Email</td>
            <td class="val">{{ $slip->candidate_phone ?: '—' }}<br>{{ $slip->candidate_email ?: '' }}</td>
            <td class="lbl">Paid / Working Days</td>
            <td class="val"><strong>{{ rtrim(rtrim(number_format($slip->paid_days, 1), '0'), '.') }}</strong> / {{ rtrim(rtrim(number_format($slip->working_days, 1), '0'), '.') }} Days</td>
        </tr>
        @if($slip->bank_name || $slip->account_number || $slip->pan_number || $slip->uan_number)
        <tr>
            <td class="lbl">Bank &amp; A/C No.</td>
            <td class="val">{{ $slip->bank_name ?: '—' }} {{ $slip->account_number ? '(' . $slip->account_number . ')' : '' }}</td>
            <td class="lbl">PAN / UAN</td>
            <td class="val">{{ $slip->pan_number ?: '—' }} / {{ $slip->uan_number ?: '—' }}</td>
        </tr>
        @endif
    </table>

    <table class="salary-table">
        <thead>
            <tr>
                <th style="width: 32%;">Earnings</th>
                <th class="num" style="width: 18%;">Amount (₹)</th>
                <th style="width: 32%;">Deductions</th>
                <th class="num" style="width: 18%;">Amount (₹)</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td>Basic Salary</td>
                <td class="num">{{ number_format((float) ($slip->basic_salary ?? 0), 2) }}</td>
                <td>Provident Fund (PF)</td>
                <td class="num">{{ number_format((float) ($slip->pf_deduction ?? 0), 2) }}</td>
            </tr>
            <tr>
                <td>House Rent Allowance (HRA)</td>
                <td class="num">{{ number_format((float) ($slip->hra ?? 0), 2) }}</td>
                <td>ESI Contribution</td>
                <td class="num">{{ number_format((float) ($slip->esi_deduction ?? 0), 2) }}</td>
            </tr>
            <tr>
                <td>Conveyance Allowance</td>
                <td class="num">{{ number_format((float) ($slip->conveyance ?? 0), 2) }}</td>
                <td>TDS / Income Tax</td>
                <td class="num">{{ number_format((float) ($slip->tds_deduction ?? 0), 2) }}</td>
            </tr>
            <tr>
                <td>Special Allowance</td>
                <td class="num">{{ number_format((float) ($slip->special_allowance ?? 0), 2) }}</td>
                <td>Other Deductions</td>
                <td class="num">{{ number_format((float) ($slip->other_deductions ?? 0), 2) }}</td>
            </tr>
            <tr>
                <td>Bonus / Incentives</td>
                <td class="num">{{ number_format((float) ($slip->bonus ?? 0), 2) }}</td>
                <td></td>
                <td class="num"></td>
            </tr>
            <tr class="total-row">
                <td>Total Gross Earnings</td>
                <td class="num">₹ {{ number_format((float) ($slip->gross_salary ?? 0), 2) }}</td>
                <td>Total Deductions</td>
                <td class="num">₹ {{ number_format((float) ($slip->total_deductions ?? 0), 2) }}</td>
            </tr>
        </tbody>
    </table>

    <div class="net-box">
        <table class="net-table">
            <tr>
                <td style="vertical-align: middle;">
                    <div style="font-size: 12px; font-weight: bold; color: #065f46; text-transform: uppercase;">Net Payable Salary</div>
                    <div class="words">In Words: <strong>{{ $netInWords }} Only</strong></div>
                </td>
                <td class="net-amount">
                    ₹ {{ number_format((float) ($slip->net_salary ?? 0), 2) }}
                </td>
            </tr>
        </table>
    </div>

    @if(!empty($slip->remarks))
    <div class="remarks-box">
        <strong>Remarks / Notes:</strong> {{ $slip->remarks }}
    </div>
    @endif

    <table style="width: 100%; margin-top: 26px; border-collapse: collapse;">
        <tr>
            <td style="width: 60%; font-size: 10.5px; color: #64748b; vertical-align: bottom;">
                This is a computer-generated salary slip issued by {{ $slip->company_name }}.
            </td>
            <td style="width: 40%; text-align: right; vertical-align: bottom;">
                <div style="border-top: 1px solid #94a3b8; display: inline-block; width: 190px; padding-top: 4px; font-weight: bold; font-size: 11px; text-align: center;">
                    Authorized Signatory<br>
                    <span style="font-weight: normal; font-size: 10px; color: #475569;">{{ $slip->company_name }}</span>
                </div>
            </td>
        </tr>
    </table>

    <div class="footer-note">
        Generated electronically via ATS TECHNOLOGY PVT LTD • Support: support@atstechnologyhiring.com
    </div>
</body>
</html>
