<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Reset - ATS TECHNOLOGY PVT LTD</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B;">
    <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; margin: 30px auto; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.08); border: 1px solid #E2E8F0;">
        <tr>
            <td align="center" style="background: linear-gradient(135deg, #1E1B4B 0%, #2563EB 55%, #4338CA 100%); padding: 32px 28px; text-align: center;">
                <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.15); color: #E0E7FF; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.4px; padding: 5px 14px; border-radius: 20px; margin-bottom: 10px; border: 1px solid rgba(255, 255, 255, 0.25);">
                    🔐 ATS TECHNOLOGY PVT LTD Security Notice
                </div>
                <div style="font-size: 24px; font-weight: 900; color: #FFFFFF;">
                    Your Portal Password Has Been Reset
                </div>
                <div style="font-size: 13px; color: #DBEAFE; margin-top: 6px;">
                    Reset authorized by {{ $resetByName ?? 'Super Admin' }}
                </div>
            </td>
        </tr>
        <tr>
            <td style="padding: 30px;">
                <p style="margin: 0 0 14px; font-size: 15.5px; font-weight: 700; color: #0F172A;">
                    Hello {{ $staffName }},
                </p>
                <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.65; color: #475569;">
                    Your <strong>{{ $roleLabel }}</strong> account password on <strong>ATS TECHNOLOGY PVT LTD</strong> has been reset by the Super Admin (<strong>{{ $resetByName ?? 'Super Admin' }}</strong>). Please use the new temporary password below to sign in.
                </p>
                <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #F8FAFC; border: 2px solid #E2E8F0; border-radius: 14px; margin-bottom: 22px;">
                    <tr>
                        <td style="padding: 18px 20px;">
                            <table width="100%" border="0" cellpadding="0" cellspacing="0" style="font-size: 14px; line-height: 1.85;">
                                <tr>
                                    <td style="color: #64748B; width: 40%; font-weight: 600;">Login Username:</td>
                                    <td style="color: #0F172A; font-weight: 800; font-family: monospace;">{{ $staff->username }}</td>
                                </tr>
                                <tr>
                                    <td style="color: #64748B; font-weight: 600;">Email:</td>
                                    <td style="color: #0F172A; font-weight: 700;">{{ $staff->email }}</td>
                                </tr>
                                <tr>
                                    <td style="color: #64748B; font-weight: 600;">New Temporary Password:</td>
                                    <td>
                                        <span style="color: #DC2626; font-weight: 800; font-family: monospace; font-size: 15px; background-color: #FEF2F2; padding: 3px 9px; border-radius: 6px; display: inline-block;">
                                            {{ $plainPassword }}
                                        </span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
                <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 22px;">
                    <tr>
                        <td align="center">
                            <a href="{{ $loginUrl }}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #2563EB 0%, #4F46E5 100%); color: #FFFFFF; font-size: 14.5px; font-weight: 800; text-decoration: none; padding: 13px 32px; border-radius: 12px;">
                                Sign In &amp; Change Password →
                            </a>
                        </td>
                    </tr>
                </table>
                <div style="background-color: #FEF3C7; border: 1px solid #FCD34D; border-radius: 10px; padding: 12px 16px; font-size: 12.5px; color: #78350F; line-height: 1.6;">
                    <strong>Mandatory Action:</strong> On your next login, you will be required to change this temporary password immediately before accessing the portal.
                </div>
            </td>
        </tr>
        <tr>
            <td style="background-color: #F8FAFC; padding: 18px 28px; text-align: center; border-top: 1px solid #E2E8F0; font-size: 11px; color: #94A3B8;">
                © {{ date('Y') }} ATS TECHNOLOGY PVT LTD. Authorized Super Admin security notification.
            </td>
        </tr>
    </table>
</body>
</html>
