<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ClientCompany;
use App\Models\ClientCompanyHr;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ClientCompanyController extends Controller
{
    protected function ensureCanManageClients(): void
    {
        $admin = auth('admin')->user();
        if (!$admin) {
            abort(403, 'Unauthorized');
        }
        // Staff members (team_member) strictly have READ-ONLY access here
        if ($admin->role === 'team_member') {
            abort(403, 'Staff members have read-only access to Client Companies & HR Directory.');
        }
    }

    public function index(): Response
    {
        $admin = auth('admin')->user();
        $isStaffReadOnly = $admin && $admin->role === 'team_member';

        $clients = ClientCompany::with(['hrs' => function ($q) {
                $q->orderByDesc('is_primary')->orderBy('name');
            }])
            ->latest('id')
            ->get()
            ->map(function ($client) {
                $hrs = $client->hrs->map(fn($hr) => [
                    'uuid'        => $hr->uuid,
                    'name'        => $hr->name,
                    'phone'       => $hr->phone,
                    'email'       => $hr->email,
                    'designation' => $hr->designation,
                    'state'       => $hr->state ?: $client->state,
                    'city'        => $hr->city ?: $client->city,
                    'area'        => $hr->area ?: $client->area,
                    'is_primary'  => (bool) $hr->is_primary,
                    'notes'       => $hr->notes,
                    'status'      => $hr->status ?? 'active',
                ])->values();

                return [
                    'uuid'       => $client->uuid,
                    'name'       => $client->name,
                    'slug'       => $client->slug,
                    'state'      => $client->state,
                    'city'       => $client->city,
                    'area'       => $client->area,
                    'address'    => $client->address,
                    'website'    => $client->website,
                    'industry'   => $client->industry,
                    'notes'      => $client->notes,
                    'status'     => $client->status,
                    'created_at' => $client->created_at?->format('d M Y'),
                    'hrs_count'  => $hrs->count(),
                    'hrs'        => $hrs,
                ];
            });

        $states = DB::table('states')->select('uuid', 'name')->orderBy('name', 'asc')->get();

        return Inertia::render('Admin/ClientCompanies', [
            'clients'         => $clients,
            'states'          => $states,
            'isStaffReadOnly' => $isStaffReadOnly,
        ]);
    }

    public function store(Request $request)
    {
        $this->ensureCanManageClients();

        $rawHrs = $request->input('hrs');
        if (is_string($rawHrs)) {
            $decoded = json_decode($rawHrs, true);
            $request->merge(['hrs' => is_array($decoded) ? $decoded : []]);
        }

        $validated = $request->validate([
            'name'              => 'required|string|max:255',
            'state'             => 'required|string|max:255',
            'city'              => 'required|string|max:255',
            'area'              => 'required|string|max:255',
            'address'           => 'nullable|string|max:2000',
            'website'           => 'nullable|string|max:255',
            'industry'          => 'nullable|string|max:255',
            'notes'             => 'nullable|string|max:2000',
            'status'            => 'nullable|in:active,inactive',
            'hrs'               => 'nullable|array',
            'hrs.*.name'        => 'required|string|max:255',
            'hrs.*.phone'       => 'nullable|string|max:50',
            'hrs.*.email'       => 'nullable|email|max:255',
            'hrs.*.designation' => 'nullable|string|max:255',
            'hrs.*.state'       => 'nullable|string|max:255',
            'hrs.*.city'        => 'nullable|string|max:255',
            'hrs.*.area'        => 'nullable|string|max:255',
            'hrs.*.is_primary'  => 'nullable|boolean',
        ]);

        $client = ClientCompany::create([
            'name'       => $validated['name'],
            'slug'       => Str::slug($validated['name']) . '-' . Str::lower(Str::random(4)),
            'state'      => $validated['state'],
            'city'       => $validated['city'],
            'area'       => $validated['area'],
            'address'    => $validated['address'] ?? null,
            'website'    => $validated['website'] ?? null,
            'industry'   => $validated['industry'] ?? null,
            'notes'      => $validated['notes'] ?? null,
            'status'     => $validated['status'] ?? 'active',
            'created_by' => auth('admin')->id(),
        ]);

        if (!empty($validated['hrs'])) {
            $this->syncHrs($client, $validated['hrs']);
        }

        AuditLogService::log(
            'client_company_created',
            "Added Client Company '{$client->name}' ({$client->area}, {$client->city}, {$client->state}).",
            ['name' => $client->name, 'state' => $client->state, 'city' => $client->city, 'area' => $client->area],
            'client_companies',
            $client
        );

        return redirect()->back()->with('success', "Client company '{$client->name}' added successfully.");
    }

    public function update(Request $request, ClientCompany $clientCompany)
    {
        $this->ensureCanManageClients();

        $rawHrs = $request->input('hrs');
        if (is_string($rawHrs)) {
            $decoded = json_decode($rawHrs, true);
            $request->merge(['hrs' => is_array($decoded) ? $decoded : []]);
        }

        $validated = $request->validate([
            'name'              => 'required|string|max:255',
            'state'             => 'required|string|max:255',
            'city'              => 'required|string|max:255',
            'area'              => 'required|string|max:255',
            'address'           => 'nullable|string|max:2000',
            'website'           => 'nullable|string|max:255',
            'industry'          => 'nullable|string|max:255',
            'notes'             => 'nullable|string|max:2000',
            'status'            => 'nullable|in:active,inactive',
            'hrs'               => 'nullable|array',
            'hrs.*.name'        => 'required|string|max:255',
            'hrs.*.phone'       => 'nullable|string|max:50',
            'hrs.*.email'       => 'nullable|email|max:255',
            'hrs.*.designation' => 'nullable|string|max:255',
            'hrs.*.state'       => 'nullable|string|max:255',
            'hrs.*.city'        => 'nullable|string|max:255',
            'hrs.*.area'        => 'nullable|string|max:255',
            'hrs.*.is_primary'  => 'nullable|boolean',
        ]);

        $clientCompany->update([
            'name'     => $validated['name'],
            'state'    => $validated['state'],
            'city'     => $validated['city'],
            'area'     => $validated['area'],
            'address'  => $validated['address'] ?? null,
            'website'  => $validated['website'] ?? null,
            'industry' => $validated['industry'] ?? null,
            'notes'    => $validated['notes'] ?? null,
            'status'   => $validated['status'] ?? $clientCompany->status,
        ]);

        if ($request->has('hrs') && is_array($validated['hrs'] ?? null)) {
            $this->syncHrs($clientCompany, $validated['hrs']);
        }

        AuditLogService::log(
            'client_company_updated',
            "Updated Client Company '{$clientCompany->name}'.",
            ['name' => $clientCompany->name, 'state' => $clientCompany->state, 'city' => $clientCompany->city, 'area' => $clientCompany->area],
            'client_companies',
            $clientCompany
        );

        return redirect()->back()->with('success', "Client company '{$clientCompany->name}' updated.");
    }

    protected function syncHrs(ClientCompany $client, array $hrs): void
    {
        $client->hrs()->delete();
        foreach ($hrs as $idx => $hr) {
            $name = trim((string) ($hr['name'] ?? ''));
            if ($name === '') {
                continue;
            }
            ClientCompanyHr::create([
                'client_company_id'   => $client->id,
                'client_company_uuid' => $client->uuid,
                'name'                => $name,
                'phone'               => trim((string) ($hr['phone'] ?? '')) ?: null,
                'email'               => trim((string) ($hr['email'] ?? '')) ?: null,
                'designation'         => trim((string) ($hr['designation'] ?? '')) ?: 'HR Executive',
                'state'               => trim((string) ($hr['state'] ?? '')) ?: $client->state,
                'city'                => trim((string) ($hr['city'] ?? '')) ?: $client->city,
                'area'                => trim((string) ($hr['area'] ?? '')) ?: $client->area,
                'is_primary'          => (bool) ($hr['is_primary'] ?? ($idx === 0)),
                'notes'               => trim((string) ($hr['notes'] ?? '')) ?: null,
                'status'              => 'active',
            ]);
        }
    }

    public function storeHr(Request $request, ClientCompany $clientCompany)
    {
        $this->ensureCanManageClients();

        $validated = $request->validate([
            'name'        => 'required|string|max:255',
            'phone'       => 'nullable|string|max:50',
            'email'       => 'nullable|email|max:255',
            'designation' => 'nullable|string|max:255',
            'state'       => 'nullable|string|max:255',
            'city'        => 'nullable|string|max:255',
            'area'        => 'nullable|string|max:255',
            'is_primary'  => 'nullable|boolean',
            'notes'       => 'nullable|string|max:1000',
        ]);

        if (!empty($validated['is_primary'])) {
            $clientCompany->hrs()->update(['is_primary' => false]);
        }

        $hr = ClientCompanyHr::create([
            'client_company_id'   => $clientCompany->id,
            'client_company_uuid' => $clientCompany->uuid,
            'name'                => $validated['name'],
            'phone'               => $validated['phone'] ?? null,
            'email'               => $validated['email'] ?? null,
            'designation'         => $validated['designation'] ?? 'HR Executive',
            'state'               => $validated['state'] ?: $clientCompany->state,
            'city'                => $validated['city'] ?: $clientCompany->city,
            'area'                => $validated['area'] ?: $clientCompany->area,
            'is_primary'          => (bool) ($validated['is_primary'] ?? false),
            'notes'               => $validated['notes'] ?? null,
            'status'              => 'active',
        ]);

        return redirect()->back()->with('success', "HR contact '{$hr->name}' added.");
    }

    public function destroyHr(ClientCompany $clientCompany, ClientCompanyHr $hr)
    {
        $this->ensureCanManageClients();
        if ((int) $hr->client_company_id !== (int) $clientCompany->id) {
            abort(404);
        }
        $hr->delete();
        return redirect()->back()->with('success', 'HR contact removed.');
    }

    public function toggleStatus(ClientCompany $clientCompany)
    {
        $this->ensureCanManageClients();
        $clientCompany->update([
            'status' => $clientCompany->status === 'active' ? 'inactive' : 'active',
        ]);
        return redirect()->back()->with('success', "Client status updated to {$clientCompany->status}.");
    }

    public function destroy(ClientCompany $clientCompany)
    {
        $this->ensureCanManageClients();
        $name = $clientCompany->name;
        $clientCompany->hrs()->delete();
        $clientCompany->delete();

        AuditLogService::log(
            'client_company_deleted',
            "Deleted Client Company '{$name}'.",
            ['name' => $name],
            'client_companies'
        );

        return redirect()->back()->with('success', "Client company '{$name}' deleted.");
    }
}
