<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Joining Letter - {{ $joining->candidate_name }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; color: #1e293b; font-size: 12px; line-height: 1.65; margin: 0; padding: 14px 22px; }
        .header { border-bottom: 3px solid #0c3da4; padding-bottom: 12px; margin-bottom: 20px; }
        .header-table { width: 100%; border-collapse: collapse; }
        .logo { max-height: 48px; max-width: 170px; margin-bottom: 4px; }
        .company-name { font-size: 19px; font-weight: bold; color: #0c3da4; }
        .company-sub { font-size: 10.5px; color: #475569; margin-top: 2px; }
        .badge { display: inline-block; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; padding: 3px 10px; border-radius: 12px; font-size: 10px; font-weight: bold; text-transform: uppercase; }
        .title { font-size: 16px; font-weight: bold; color: #0f172a; margin: 12px 0 16px; padding: 8px 12px; background: #f1f5f9; border-left: 4px solid #0c3da4; text-transform: uppercase; }
        .meta-table { width: 100%; margin-bottom: 16px; font-size: 11px; color: #475569; }
        .para { margin-bottom: 12px; text-align: justify; }
        .info-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 14px; margin: 14px 0 18px; }
        .info-table { width: 100%; border-collapse: collapse; }
        .info-table td { padding: 5px 6px; font-size: 11.5px; border-bottom: 1px solid #e2e8f0; }
        .info-table tr:last-child td { border-bottom: none; }
        .info-table .lbl { font-weight: bold; color: #334155; width: 175px; }
        .signature { margin-top: 38px; }
        .sig-line { border-top: 1px solid #64748b; width: 220px; padding-top: 5px; }
        .footer-note { margin-top: 34px; padding-top: 8px; border-top: 1px solid #e2e8f0; font-size: 9.5px; color: #64748b; text-align: center; }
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
                    <div class="company-name">{{ $joining->company_name ?: 'ATS TECHNOLOGY PVT LTD' }}</div>
                    @if(!empty($joining->work_location))
                        <div class="company-sub">{{ $joining->work_location }}</div>
                    @endif
                </td>
                <td style="text-align: right; vertical-align: top;">
                    <span class="badge">Official Joining Letter</span>
                    <div style="font-size: 11px; color: #0c3da4; font-weight: bold; margin-top: 6px;">Ref: {{ $refNumber }}</div>
                </td>
            </tr>
        </table>
    </div>

    <table class="meta-table">
        <tr>
            <td><strong>Issue Date:</strong> {{ now()->format('d M Y') }}</td>
            <td style="text-align: right;"><strong>Status:</strong> {{ $joining->interview_id ? 'INTERVIEW PASSED ✓' : 'LINEUP CONFIRMED ✓' }}</td>
        </tr>
    </table>

    <div class="title">Letter of Joining &amp; Appointment Confirmation</div>

    <p class="para">Dear <strong>{{ $joining->candidate_name }}</strong>,</p>

    <p class="para">
        @if($joining->interview_id)
            Following your successful performance and selection (<strong>Interview Passed</strong>), we are pleased to confirm your joining and appointment with
        @else
            Following your candidate lineup and selection confirmation, we are pleased to confirm your joining and appointment with
        @endif
        <strong>{{ $joining->company_name }}</strong> as <strong>{{ $joining->designation }}</strong>.
    </p>

    <div class="info-box">
        <table class="info-table">
            <tr>
                <td class="lbl">Candidate Name</td>
                <td><strong>{{ $joining->candidate_name }}</strong></td>
            </tr>
            @if(!empty($joining->candidate_phone))
            <tr>
                <td class="lbl">Contact Number</td>
                <td>{{ $joining->candidate_phone }}</td>
            </tr>
            @endif
            @if(!empty($joining->candidate_email))
            <tr>
                <td class="lbl">Email Address</td>
                <td>{{ $joining->candidate_email }}</td>
            </tr>
            @endif
            <tr>
                <td class="lbl">Company Name</td>
                <td><strong>{{ $joining->company_name }}</strong></td>
            </tr>
            <tr>
                <td class="lbl">Joined Designation</td>
                <td><strong>{{ $joining->designation }}</strong></td>
            </tr>
            <tr>
                <td class="lbl">Date of Joining</td>
                <td><strong>{{ $joining->joining_date ? $joining->joining_date->format('d M Y') : now()->format('d M Y') }}</strong></td>
            </tr>
            @if(!empty($joining->salary_package))
            <tr>
                <td class="lbl">Compensation / Package</td>
                <td><strong>{{ $joining->salary_package }}</strong></td>
            </tr>
            @endif
            @if(!empty($joining->employee_code))
            <tr>
                <td class="lbl">Employee Code / ID</td>
                <td>{{ $joining->employee_code }}</td>
            </tr>
            @endif
            @if(!empty($joining->work_location))
            <tr>
                <td class="lbl">Work Location</td>
                <td>{{ $joining->work_location }}</td>
            </tr>
            @endif
            <tr>
                <td class="lbl">Joining Status</td>
                <td style="text-transform: uppercase;"><strong>{{ str_replace('_', ' ', $joining->joining_status) }}</strong></td>
            </tr>
            @if(!empty($joining->interview?->scheduled_by) || !empty($joining->recruiter_name))
            <tr>
                <td class="lbl">Interview Scheduled By</td>
                <td><strong>{{ $joining->interview?->scheduled_by ?: $joining->recruiter_name }}</strong></td>
            </tr>
            @endif
        </table>
    </div>

    @if(!empty($joining->remarks))
    <p class="para"><strong>Additional Notes:</strong> {{ $joining->remarks }}</p>
    @endif

    <p class="para">
        We welcome you aboard and wish you a rewarding career ahead with <strong>{{ $joining->company_name }}</strong>.
    </p>

    <div class="signature">
        <div class="sig-line">
            <strong>Authorized Signatory</strong><br>
            <span style="font-size: 11px; color: #475569;">HR &amp; Recruitment Department · {{ $joining->company_name ?: 'ATS TECHNOLOGY PVT LTD' }}</span>
        </div>
    </div>

    <div class="footer-note">
        This Joining Letter is issued via ATS TECHNOLOGY PVT LTD Recruitment Portal.
    </div>
</body>
</html>
