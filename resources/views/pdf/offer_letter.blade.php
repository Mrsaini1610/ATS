<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Offer Letter - {{ $candidateName }}</title>
    <style>
        body {
            font-family: DejaVu Sans, sans-serif;
            color: #1e293b;
            font-size: 12.5px;
            line-height: 1.6;
            margin: 0;
            padding: 10px 18px;
        }
        .header {
            border-bottom: 3px solid #1d4ed8;
            padding-bottom: 14px;
            margin-bottom: 20px;
        }
        .header-table {
            width: 100%;
            border-collapse: collapse;
        }
        .logo {
            height: 46px;
        }
        .company-name {
            font-size: 20px;
            font-weight: bold;
            color: #0f172a;
        }
        .company-sub {
            font-size: 11px;
            color: #475569;
            margin-top: 2px;
        }
        .badge {
            display: inline-block;
            background: #ecfdf5;
            color: #065f46;
            border: 1px solid #a7f3d0;
            padding: 3px 10px;
            border-radius: 12px;
            font-size: 10px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .meta-row {
            width: 100%;
            margin-bottom: 16px;
            font-size: 11.5px;
            color: #475569;
        }
        .subject {
            font-size: 17px;
            font-weight: bold;
            color: #0f172a;
            margin: 10px 0 14px;
            padding: 8px 12px;
            background: #eff6ff;
            border-left: 4px solid #1d4ed8;
        }
        .details {
            width: 100%;
            border-collapse: collapse;
            margin: 14px 0 18px;
        }
        .details td {
            border: 1px solid #cbd5e1;
            padding: 8px 11px;
            vertical-align: top;
            font-size: 12px;
        }
        .details .label {
            width: 185px;
            background: #f8fafc;
            font-weight: bold;
            color: #334155;
        }
        .box {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 11px 14px;
            margin-bottom: 14px;
        }
        .box-title {
            font-size: 12px;
            font-weight: bold;
            color: #0f172a;
            margin-bottom: 6px;
            text-transform: uppercase;
            letter-spacing: 0.3px;
        }
        .perks-list {
            margin: 4px 0 0;
            padding-left: 18px;
        }
        .perks-list li {
            margin-bottom: 3px;
        }
        .verified-box {
            background: #f0fdf4;
            border: 1px solid #bbf7d0;
            padding: 9px 12px;
            font-size: 11.5px;
            color: #166534;
            margin-bottom: 14px;
        }
        .signature-table {
            width: 100%;
            margin-top: 28px;
            border-collapse: collapse;
        }
        .signature-table td {
            width: 50%;
            vertical-align: top;
            font-size: 12px;
        }
        .sig-line {
            margin-top: 34px;
            border-top: 1px solid #94a3b8;
            width: 210px;
            padding-top: 4px;
            font-weight: bold;
        }
        .footer-note {
            margin-top: 24px;
            padding-top: 10px;
            border-top: 1px solid #e2e8f0;
            font-size: 10px;
            color: #64748b;
            text-align: center;
        }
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
                    <div class="company-name">{{ $companyName }}</div>
                    @if(!empty($companyAddress))
                        <div class="company-sub">{{ $companyAddress }}</div>
                    @endif
                    <div class="company-sub">
                        Issued via ATS TECHNOLOGY PVT LTD (www.atstechnologyhiring.com)
                    </div>
                </td>
                <td style="text-align: right; vertical-align: top;">
                    <span class="badge">Official Offer Letter</span>
                </td>
            </tr>
        </table>
    </div>

    <table class="meta-row">
        <tr>
            <td><strong>Ref ID:</strong> ATS-OL-{{ strtoupper(substr($application->uuid, 0, 8)) }}</td>
            <td style="text-align: right;"><strong>Date:</strong> {{ $generatedDate->format('d M Y') }}</td>
        </tr>
    </table>

    <div class="subject">Offer of Employment – {{ $designation }}</div>

    <p>Dear <strong>{{ $candidateName }}</strong>,</p>

    <p>
        Congratulations! Following your job application, successful interview clearance, and verification of your submitted onboarding documents, we are pleased to extend this formal offer of employment for the position of
        <strong>{{ $designation }}</strong> at <strong>{{ $companyName }}</strong>.
    </p>

    <table class="details">
        <tr>
            <td class="label">Candidate Name</td>
            <td><strong>{{ $candidateName }}</strong></td>
        </tr>
        <tr>
            <td class="label">Job Title / Designation</td>
            <td><strong>{{ $designation }}</strong></td>
        </tr>
        <tr>
            <td class="label">Hiring Company</td>
            <td>{{ $companyName }}</td>
        </tr>
        <tr>
            <td class="label">Employment Type</td>
            <td>{{ $jobType ?: 'Full Time' }}</td>
        </tr>
        <tr>
            <td class="label">Work Location</td>
            <td>{{ $workLocation }}</td>
        </tr>
        @if(!empty($workingDays))
        <tr>
            <td class="label">Working Days</td>
            <td>{{ $workingDays }}</td>
        </tr>
        @endif
        @if(!empty($shiftTiming))
        <tr>
            <td class="label">Shift Timing</td>
            <td>{{ $shiftTiming }}</td>
        </tr>
        @endif
        <tr>
            <td class="label">Offered Compensation</td>
            <td>
                <strong>{{ $salaryPackage }}</strong>
                @if(!empty($bonusOffered) && strtolower($bonusOffered) === 'yes')
                    (Plus applicable performance bonus)
                @endif
            </td>
        </tr>
        <tr>
            <td class="label">Date of Joining</td>
            <td><strong>{{ \Carbon\Carbon::parse($joiningDate)->format('d M Y') }}</strong></td>
        </tr>
    </table>

    @if(!empty($facilities) && count($facilities) > 0)
    <div class="box">
        <div class="box-title">Job Perks, Benefits &amp; Facilities</div>
        <ul class="perks-list">
            @foreach($facilities as $facility)
                <li>{{ $facility }}</li>
            @endforeach
        </ul>
    </div>
    @endif

    @if(!empty($approvedDocumentNames) && count($approvedDocumentNames) > 0)
    <div class="verified-box">
        <strong>Document Verification Completed:</strong>
        {{ implode(', ', $approvedDocumentNames) }} verified and approved.
    </div>
    @endif

    <div class="box">
        <div class="box-title">Terms &amp; Conditions (Job-Specific)</div>
        <p style="margin: 0;">
            {!! nl2br(e($terms ?: 'This offer is subject to company policies, standard probation period, and adherence to assigned job responsibilities.')) !!}
        </p>
    </div>

    <p>
        Please sign and confirm your acceptance of this offer on or before the joining date. We look forward to welcoming you to <strong>{{ $companyName }}</strong>.
    </p>

    <table class="signature-table">
        <tr>
            <td>
                <strong>For {{ $companyName }}</strong>
                <div class="sig-line">Authorized Signatory / HR Team</div>
            </td>
            <td>
                <strong>Candidate Acceptance</strong>
                <div class="sig-line">{{ $candidateName }} (Signature &amp; Date)</div>
            </td>
        </tr>
    </table>

    <div class="footer-note">
        Generated electronically via ATS TECHNOLOGY PVT LTD • Support: support@atstechnologyhiring.com
    </div>
</body>
</html>
