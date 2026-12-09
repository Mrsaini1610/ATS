<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AtsPartner;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class AtsPartnerController extends Controller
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
        foreach (array_merge($required, ['manage_partners']) as $perm) {
            if (in_array($perm, $perms, true)) {
                return;
            }
        }
        abort(403, 'Unauthorized to manage ATS Partners.');
    }

    public function index(): Response
    {
        $this->ensurePermission('view_partners', 'create_partners', 'edit_partners', 'status_partners', 'delete_partners');

        $partners = AtsPartner::orderByRaw('CASE WHEN COALESCE(sort_order, 0) > 0 THEN 0 ELSE 1 END')
            ->orderBy('sort_order', 'asc')
            ->orderBy('id', 'desc')
            ->get()
            ->map(function ($p) {
                $logoUrl = $p->logo;
                if ($logoUrl && !str_starts_with($logoUrl, 'http') && !str_starts_with($logoUrl, '/')) {
                    $logoUrl = Storage::disk('public')->exists($logoUrl) ? asset('storage/' . $logoUrl) : null;
                }
                return [
                    'uuid'        => $p->uuid,
                    'name'        => $p->name,
                    'logo'        => $p->logo,
                    'logo_url'    => $logoUrl,
                    'website_url' => $p->website_url,
                    'sort_order'  => (int) $p->sort_order,
                    'status'      => $p->status ?? 'active',
                    'created_at'  => $p->created_at?->format('d M Y'),
                ];
            });

        return Inertia::render('Admin/Partners', [
            'partners' => $partners,
        ]);
    }

    public function store(Request $request)
    {
        $this->ensurePermission('create_partners');

        $validated = $request->validate([
            'name'        => 'required|string|max:255',
            'website_url' => 'nullable|string|max:500',
            'sort_order'  => 'nullable|integer|min:0|max:9999',
            'status'      => 'nullable|in:active,inactive',
            'logo'        => 'nullable',
        ]);

        $logoPath = null;
        if ($request->hasFile('logo')) {
            $request->validate(['logo' => 'image|mimes:jpeg,png,jpg,webp,svg|max:2048']);
            $logoPath = $request->file('logo')->store('partners', 'public');
        } elseif ($request->filled('logo') && is_string($request->input('logo'))) {
            $logoPath = $request->input('logo');
        }

        $partner = AtsPartner::create([
            'name'        => $validated['name'],
            'logo'        => $logoPath,
            'website_url' => $validated['website_url'] ?? null,
            'sort_order'  => (int) ($validated['sort_order'] ?? ((AtsPartner::max('sort_order') ?? 0) + 1)),
            'status'      => $validated['status'] ?? 'active',
            'created_by'  => auth('admin')->id(),
        ]);

        AuditLogService::log(
            'partner_created',
            "Added ATS Partner '{$partner->name}'.",
            ['name' => $partner->name],
            'partners',
            $partner
        );

        return redirect()->back()->with('success', "Partner '{$partner->name}' added successfully.");
    }

    public function update(Request $request, AtsPartner $partner)
    {
        $this->ensurePermission('edit_partners');

        $validated = $request->validate([
            'name'        => 'required|string|max:255',
            'website_url' => 'nullable|string|max:500',
            'sort_order'  => 'nullable|integer|min:0|max:9999',
            'status'      => 'nullable|in:active,inactive',
            'logo'        => 'nullable',
        ]);

        $logoPath = $partner->logo;
        if ($request->hasFile('logo')) {
            $request->validate(['logo' => 'image|mimes:jpeg,png,jpg,webp,svg|max:2048']);
            if ($partner->logo && !str_starts_with($partner->logo, 'http') && Storage::disk('public')->exists($partner->logo)) {
                Storage::disk('public')->delete($partner->logo);
            }
            $logoPath = $request->file('logo')->store('partners', 'public');
        } elseif ($request->filled('logo') && is_string($request->input('logo')) && $request->input('logo') !== '[object File]') {
            $logoPath = $request->input('logo');
        }

        $partner->update([
            'name'        => $validated['name'],
            'logo'        => $logoPath,
            'website_url' => $validated['website_url'] ?? null,
            'sort_order'  => (int) ($validated['sort_order'] ?? $partner->sort_order),
            'status'      => $validated['status'] ?? $partner->status,
        ]);

        return redirect()->back()->with('success', "Partner '{$partner->name}' updated.");
    }

    public function toggleStatus(AtsPartner $partner)
    {
        $this->ensurePermission('status_partners');
        $partner->update(['status' => $partner->status === 'active' ? 'inactive' : 'active']);
        return redirect()->back()->with('success', "Partner status updated to {$partner->status}.");
    }

    public function destroy(AtsPartner $partner)
    {
        $this->ensurePermission('delete_partners');
        if ($partner->logo && !str_starts_with($partner->logo, 'http') && Storage::disk('public')->exists($partner->logo)) {
            Storage::disk('public')->delete($partner->logo);
        }
        $partner->delete();
        return redirect()->back()->with('success', 'Partner deleted.');
    }
}
