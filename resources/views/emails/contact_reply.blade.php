<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $subjectText }}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f7fb;padding:28px 16px;">
        <tr>
            <td align="center">
                <table width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
                    <tr>
                        <td style="background:#0033a8;padding:22px 28px;text-align:left;">
                            <img src="{{ asset('images/logo.png?v=7') }}" alt="ATS TECHNOLOGY PVT LTD" style="height:42px;width:42px;border-radius:10px;vertical-align:middle;margin-right:10px;">
                            <span style="color:#ffffff;font-size:18px;font-weight:bold;vertical-align:middle;">ATS TECHNOLOGY PVT LTD</span>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:28px;">
                            <p style="margin:0 0 12px 0;font-size:15px;">Hello <strong>{{ $recipientName }}</strong>,</p>
                            <div style="font-size:14px;line-height:1.65;color:#334155;white-space:pre-line;">{{ $replyBody }}</div>

                            <div style="margin-top:24px;padding:16px;background:#f8fafc;border-left:4px solid #2563eb;border-radius:8px;">
                                <p style="margin:0 0 6px 0;font-size:12px;font-weight:bold;color:#475569;text-transform:uppercase;">Your Original Inquiry ({{ $originalSubject }})</p>
                                <p style="margin:0;font-size:13px;color:#64748b;white-space:pre-line;">{{ $originalMessage }}</p>
                            </div>

                            <p style="margin:24px 0 0 0;font-size:13px;color:#475569;">
                                Warm regards,<br>
                                <strong>ATS Support Team</strong><br>
                                <a href="{{ $websiteUrl }}" style="color:#2563eb;text-decoration:none;">{{ $websiteUrl }}</a>
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
