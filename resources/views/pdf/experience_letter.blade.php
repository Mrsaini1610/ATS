<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Experience Letter - {{ $letter->candidate_name }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; color: #1e293b; font-size: 12.5px; line-height: 1.7; margin: 0; padding: 18px 26px; }
        .header { border-bottom: 3px solid #0c3da4; padding-bottom: 14px; margin-bottom: 24px; }
        .header-table { width: 100%; border-collapse: collapse; }
        .logo { max-height: 52px; max-width: 180px; margin-bottom: 6px; }
        .company-name { font-size: 20px; font-weight: bold; color: #0c3da4; }
        .company-sub { font-size: 11px; color: #475569; margin-top: 2px; }
        .meta-table { width: 100%; margin-bottom: 24px; font-size: 11.5px; color: #334155; }
        .title { text-align: center; font-size: 16px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.8px; color: #0f172a; text-decoration: underline; margin: 12px 0 22px; }
        .para { margin-bottom: 14px; text-align: justify; }
        .info-box { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #0c3da4; padding: 11px 14px; margin: 16px 0 18px; }
        .info-table { width: 100%; border-collapse: collapse; }
        .info-table td { padding: 4px 6px; font-size: 11.5px; }
        .info-table .lbl { font-weight: bold; color: #334155; width: 165px; }
        .signature { margin-top: 44px; }
        .sig-line { border-top: 1px solid #64748b; width: 220px; padding-top: 5px; }
        .footer-note { margin-top: 38px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #64748b; text-align: center; }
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
                    <div class="company-name">{{ $letter->company_name }}</div>
                    @if(!empty($letter->company_address))
                        <div class="company-sub">{{ $letter->company_address }}</div>
                    @endif
                </td>
                <td style="text-align: right; vertical-align: top;">
                    <div style="font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: bold;">Experience &amp; Service Certificate</div>
                    <div style="font-size: 12.5px; font-weight: bold; color: #0c3da4;">Ref: {{ $letter->letter_number }}</div>
                </td>
            </tr>
        </table>
    </div>

    <table class="meta-table">
        <tr>
            <td><strong>Ref No:</strong> {{ $letter->letter_number }}</td>
            <td style="text-align: right;"><strong>Date:</strong> {{ $letter->issue_date ? $letter->issue_date->format('d M Y') : now()->format('d M Y') }}</td>
        </tr>
    </table>

    <div class="title">TO WHOMSOEVER IT MAY CONCERN</div>

    <p class="para">
        This is to certify that <strong>{{ $letter->candidate_name }}</strong>
        @if(!empty($letter->employee_code)) (Employee ID: <strong>{{ $letter->employee_code }}</strong>) @endif
        was employed with <strong>{{ $letter->company_name }}</strong> as
        <strong>{{ $letter->designation }}</strong>
        @if(!empty($letter->department)) in the <strong>{{ $letter->department }}</strong> department @endif
        from <strong>{{ $letter->joining_date->format('d M Y') }}</strong> to <strong>{{ $letter->relieving_date->format('d M Y') }}</strong>.
    </p>

    <div class="info-box">
        <table class="info-table">
            <tr>
                <td class="lbl">Candidate Name</td>
                <td><strong>{{ $letter->candidate_name }}</strong></td>
            </tr>
            @if(!empty($letter->employee_code))
            <tr>
                <td class="lbl">Employee Code</td>
                <td>{{ $letter->employee_code }}</td>
            </tr>
            @endif
            <tr>
                <td class="lbl">Designation</td>
                <td>{{ $letter->designation }}</td>
            </tr>
            @if(!empty($letter->department))
            <tr>
                <td class="lbl">Department</td>
                <td>{{ $letter->department }}</td>
            </tr>
            @endif
            <tr>
                <td class="lbl">Date of Joining</td>
                <td>{{ $letter->joining_date->format('d M Y') }}</td>
            </tr>
            <tr>
                <td class="lbl">Last Working Date</td>
                <td>{{ $letter->relieving_date->format('d M Y') }}</td>
            </tr>
        </table>
    </div>

    @if(!empty($letter->responsibilities_summary))
    <p class="para">
        <strong>Key Responsibilities &amp; Contributions:</strong><br>
        {!! nl2br(e($letter->responsibilities_summary)) !!}
    </p>
    @endif

    <p class="para">
        {{ $letter->performance_remarks ?: 'During their tenure with us, we found them sincere, hardworking, dedicated, and professionally competent in fulfilling their assigned responsibilities. Their conduct and performance remained satisfactory throughout their service.' }}
    </p>

    <p class="para">
        We confirm that {{ $letter->candidate_name }} has been relieved of all duties and obligations as of <strong>{{ $letter->relieving_date->format('d M Y') }}</strong>. We wish them every success in their future endeavors.
    </p>

    <div class="signature">
        <p style="margin-bottom: 40px;">For <strong>{{ $letter->company_name }}</strong>,</p>
        <div class="sig-line">
            <strong>{{ $letter->signatory_name ?: 'Authorized Signatory' }}</strong><br>
            <span style="font-size: 11px; color: #475569;">{{ $letter->signatory_designation ?: 'Human Resources Department' }}</span>
        </div>
    </div>

    <div class="footer-note">
        Generated electronically via ATS TECHNOLOGY PVT LTD • Support: support@atstechnologyhiring.com
    </div>
</body>
</html>
