<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Interview Passed – Upload Your Documents</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0F172A; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: #1E293B;">
    <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; margin: 30px auto; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; border: 1px solid #E2E8F0;">
        <tr>
            <td style="background: linear-gradient(135deg, #2563EB 0%, #1E40AF 100%); padding: 34px 30px; text-align: center; color: #FFFFFF;">
                <div style="display: inline-block; background-color: rgba(255,255,255,0.18); border: 1px solid rgba(255,255,255,0.3); border-radius: 9999px; padding: 6px 16px; font-size: 12px; font-weight: 700; text-transform: uppercase; margin-bottom: 12px;">
                    Interview Passed • Next Step: Document Verification
                </div>
                <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #FFFFFF;">
                    Congratulations, {{ $candidateName }}!
                </h1>
                <p style="margin: 8px 0 0; font-size: 14px; color: #DBEAFE;">
                    You have cleared your interview for <strong>{{ $jobTitle }}</strong> at <strong>{{ $companyName }}</strong>
                </p>
            </td>
        </tr>
        <tr>
            <td style="padding: 32px;">
                <p style="margin: 0 0 14px; font-size: 15px; color: #0F172A; font-weight: 600;">
                    Dear {{ $candidateName }},
                </p>
                <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.7; color: #475569;">
                    We are happy to inform you that you have <strong>passed your interview</strong> for <strong>{{ $jobTitle }}</strong> at <strong>{{ $companyName }}</strong>.
                    Before we generate and issue your official Offer Letter, please upload your verification documents using the secure link below.
                </p>

                @if(!empty($requiredDocuments) && count($requiredDocuments) > 0)
                <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px 20px; margin-bottom: 22px;">
                    <div style="font-size: 13px; font-weight: 700; color: #0F172A; margin-bottom: 8px;">Required Documents for Verification:</div>
                    <ul style="margin: 0; padding-left: 18px; font-size: 13.5px; color: #334155; line-height: 1.7;">
                        @foreach($requiredDocuments as $doc)
                            <li>{{ $doc }}</li>
                        @endforeach
                    </ul>
                </div>
                @endif

                <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 22px;">
                    <tr>
                        <td align="center">
                            <a href="{{ $uploadUrl }}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%); color: #FFFFFF; font-weight: 700; font-size: 15px; text-decoration: none; padding: 14px 34px; border-radius: 10px;">
                                Upload Verification Documents →
                            </a>
                        </td>
                    </tr>
                </table>

                <p style="margin: 0 0 8px; font-size: 12.5px; color: #64748B; word-break: break-all;">
                    Direct Link: <a href="{{ $uploadUrl }}" style="color: #2563EB;">{{ $uploadUrl }}</a>
                </p>
                <p style="margin: 16px 0 0; font-size: 13px; color: #475569; line-height: 1.6;">
                    Once our HR/Admin team verifies and approves your documents, your official Offer Letter will be generated and emailed to you.
                </p>
            </td>
        </tr>
        <tr>
            <td style="background: #F8FAFC; padding: 18px 30px; border-top: 1px solid #E2E8F0; text-align: center; font-size: 12px; color: #64748B;">
                ATS TECHNOLOGY PVT LTD • <a href="{{ $websiteUrl ?? 'https://atstechnologyhiring.com' }}" style="color: #2563EB; text-decoration: none;">atstechnologyhiring.com</a>
            </td>
        </tr>
    </table>
</body>
</html>
