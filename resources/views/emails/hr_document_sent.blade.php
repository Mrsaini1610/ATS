<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{{ $docTitle ?? 'Official HR Document' }}</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background: #0c3da4; color: #ffffff; padding: 22px 26px;">
            <p style="margin: 0; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #bfdbfe;">
                {{ $companyName ?? 'ATS TECHNOLOGY PVT LTD' }}
            </p>
            <h1 style="margin: 6px 0 0; font-size: 20px; font-weight: bold;">
                {{ $docTitle ?? 'Official HR Document' }}
            </h1>
        </div>

        <div style="padding: 24px 26px; color: #334155; font-size: 14px; line-height: 1.6;">
            <p style="margin-top: 0;">Dear <strong>{{ $candidateName }}</strong>,</p>
            <p>
                Please find attached your official <strong>{{ $docTypeLabel ?? 'document' }}</strong> issued by
                <strong>{{ $companyName ?? 'ATS TECHNOLOGY PVT LTD' }}</strong>.
            </p>

            @if(!empty($highlights) && is_array($highlights))
            <div style="background: #f1f5f9; border-left: 4px solid #0c3da4; border-radius: 6px; padding: 12px 16px; margin: 16px 0;">
                @foreach($highlights as $label => $val)
                    <p style="margin: 4px 0; font-size: 13px;">
                        <strong>{{ $label }}:</strong> {{ $val }}
                    </p>
                @endforeach
            </div>
            @endif

            <p style="margin-bottom: 0;">
                The signed PDF copy is attached to this email for your records. If you have any questions, feel free to reply or contact HR support.
            </p>
        </div>

        <div style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 14px 26px; font-size: 12px; color: #64748b; text-align: center;">
            Issued via ATS TECHNOLOGY PVT LTD • <a href="{{ $websiteUrl ?? 'https://atstechnologyhiring.com' }}" style="color: #0c3da4; text-decoration: none;">atstechnologyhiring.com</a>
        </div>
    </div>
</body>
</html>
