<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminSiteSettingController extends Controller
{
    protected function ensurePermission(string ...$required): void
    {
        $admin = auth('admin')->user();
        if (!$admin) {
            abort(403, 'Unauthorized');
        }
        if ($admin->isSuperAdmin()) {
            return;
        }
        $perms = $admin->permissionList();
        foreach (array_merge($required, ['manage_settings']) as $perm) {
            if (in_array($perm, $perms, true)) {
                return;
            }
        }
        abort(403, 'Unauthorized to manage Site & Social Settings.');
    }

    public function index(): Response
    {
        $this->ensurePermission('view_settings', 'edit_settings');

        return Inertia::render('Admin/Settings', [
            'settings' => SiteSetting::getPublicSettings(),
        ]);
    }

    public function update(Request $request)
    {
        $this->ensurePermission('edit_settings');

        $validated = $request->validate([
            'whatsapp_channel_url'    => 'nullable|string|max:500',
            'enable_whatsapp_channel' => 'nullable|boolean',
            'play_store_app_url'      => 'nullable|url|max:500',
            'app_store_url'           => 'nullable|url|max:500',
            'facebook_url'            => 'nullable|string|max:500',
            'instagram_url'           => 'nullable|string|max:500',
            'twitter_url'             => 'nullable|string|max:500',
            'linkedin_url'            => 'nullable|string|max:500',
            'site_email'              => 'nullable|email|max:255',
            'site_phone'              => 'nullable|string|max:50',
            'site_address'            => 'nullable|string|max:500',
        ]);

        SiteSetting::setValues([
            'whatsapp_channel_url'    => trim((string) ($validated['whatsapp_channel_url'] ?? '')),
            'enable_whatsapp_channel' => $request->boolean('enable_whatsapp_channel', true) ? '1' : '0',
            'play_store_app_url'      => trim((string) ($validated['play_store_app_url'] ?? '')) ?: 'https://play.google.com/store/apps/details?id=com.ats.service.ats',
            'app_store_url'           => trim((string) ($validated['app_store_url'] ?? '')),
            'facebook_url'            => trim((string) ($validated['facebook_url'] ?? '#')) ?: '#',
            'instagram_url'           => trim((string) ($validated['instagram_url'] ?? '#')) ?: '#',
            'twitter_url'             => trim((string) ($validated['twitter_url'] ?? '#')) ?: '#',
            'linkedin_url'            => trim((string) ($validated['linkedin_url'] ?? '#')) ?: '#',
            'site_email'              => trim((string) ($validated['site_email'] ?? 'support@atstechnologyhiring.com')),
            'site_phone'              => trim((string) ($validated['site_phone'] ?? '+91 98765 43210')),
            'site_address'            => trim((string) ($validated['site_address'] ?? 'Jaipur, Rajasthan, India')),
        ]);

        AuditLogService::log(
            'site_settings_updated',
            (auth('admin')->user()->name ?? 'Admin') . ' updated Social Media & WhatsApp Channel settings.',
            ['whatsapp_channel_url' => $validated['whatsapp_channel_url'] ?? ''],
            'settings'
        );

        return redirect()->back()->with('success', 'Website Social Media & WhatsApp Channel links updated successfully!');
    }
}
