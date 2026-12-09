<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\JobPost;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Throwable;

class ActivityTrackingController extends Controller
{
    /**
     * Track mobile app page visits, job views, general user actions, and
     * incomplete / abandoned job application steps in real time.
     *
     * POST /api/activity/track
     */
    public function track(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'event_type'         => 'required|string|in:page_view,job_view,job_apply_started,job_apply_step,job_apply_abandoned,action',
            'page_name'          => 'nullable|string|max:255',
            'route'              => 'nullable|string|max:500',
            'job_uuid'           => 'nullable|string|max:100',
            'job_title'          => 'nullable|string|max:255',
            'company'            => 'nullable|string|max:255',
            'attempt_id'         => 'nullable|string|max:120',
            'step'               => 'nullable|integer|min:1|max:10',
            'step_name'          => 'nullable|string|max:255',
            'reason'             => 'nullable|string|max:255',
            'time_spent_seconds' => 'nullable|integer|min:0|max:86400',
            'action_name'        => 'nullable|string|max:120',
            'description'        => 'nullable|string|max:1000',
            'module'             => 'nullable|string|max:60',
            'details'            => 'nullable|array',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status'  => false,
                'message' => $validator->errors()->first(),
            ], 422);
        }

        try {
            $eventType = (string) $request->input('event_type');
            $extra = is_array($request->input('details')) ? $request->input('details') : [];
            $extra['platform'] = 'app';

            if ($request->filled('route')) {
                $extra['path'] = '/' . ltrim((string) $request->input('route'), '/');
            }

            $actorData = AuditLogService::resolveActor(null, $request);
            $actorLabel = ($actorData['type'] ?? '') === 'candidate'
                ? 'Candidate ' . ($actorData['name'] ?? 'User')
                : ($actorData['name'] ?? 'Guest');

            $jobUuid = trim((string) $request->input('job_uuid', ''));
            $job = $jobUuid !== '' ? JobPost::where('uuid', $jobUuid)->first() : null;
            $jobTitle = $job?->title ?: trim((string) $request->input('job_title', 'Job Opening'));
            $company = $job?->company ?: trim((string) $request->input('company', 'Employer'));

            if ($eventType === 'page_view') {
                $pageName = trim((string) ($request->input('page_name') ?: 'Mobile Screen'));
                $routePath = '/' . ltrim((string) ($request->input('route') ?: 'mobile'), '/');

                AuditLogService::logPageView($pageName, $routePath, $extra);

                return response()->json(['status' => true, 'tracked' => 'page_view']);
            }

            if ($eventType === 'job_view') {
                $routePath = '/' . ltrim((string) ($request->input('route') ?: ("mobile/job-detail/" . ($jobUuid ?: 'view'))), '/');
                if ($job) {
                    AuditLogService::logJobView($job, $extra);
                    AuditLogService::logPageView("Job Details: {$job->title}", $routePath, array_merge($extra, [
                        'job_uuid'  => $job->uuid,
                        'job_title' => $job->title,
                        'company'   => $job->company,
                    ]));
                } else {
                    AuditLogService::logPageView("Job Details: {$jobTitle}", $routePath, array_merge($extra, [
                        'job_uuid'  => $jobUuid ?: null,
                        'job_title' => $jobTitle,
                        'company'   => $company,
                    ]));
                }

                return response()->json(['status' => true, 'tracked' => 'job_view']);
            }

            if (in_array($eventType, ['job_apply_started', 'job_apply_step', 'job_apply_abandoned'], true)) {
                $attemptId = trim((string) $request->input('attempt_id', ''));
                $step = (int) ($request->input('step') ?: 1);
                $stepName = trim((string) ($request->input('step_name') ?: "Step {$step}"));
                $timeSpent = (int) ($request->input('time_spent_seconds') ?: 0);
                $reason = trim((string) ($request->input('reason') ?: 'exited_without_submitting'));

                $existingLog = null;
                if ($attemptId !== '') {
                    $existingLog = AuditLog::query()
                        ->where('module', 'applications')
                        ->where('status', 'incomplete')
                        ->where('details->attempt_id', $attemptId)
                        ->latest('id')
                        ->first();
                }

                if ($eventType === 'job_apply_started') {
                    // Also record page visit for "Apply for Job"
                    AuditLogService::logPageView(
                        "Apply for Job: {$jobTitle}",
                        $extra['path'] ?? ('/apply-for-job/' . ($jobUuid ?: 'draft')),
                        array_merge($extra, [
                            'job_uuid'   => $job?->uuid ?? ($jobUuid ?: null),
                            'job_title'  => $jobTitle,
                            'company'    => $company,
                            'attempt_id' => $attemptId ?: null,
                        ])
                    );

                    if ($existingLog) {
                        return response()->json(['status' => true, 'tracked' => 'job_apply_started']);
                    }

                    $details = array_merge($extra, [
                        'attempt_id'     => $attemptId ?: null,
                        'job_id'         => $job?->id,
                        'job_uuid'       => $job?->uuid ?? ($jobUuid ?: null),
                        'job_title'      => $jobTitle,
                        'company'        => $company,
                        'step'           => $step,
                        'last_step'      => $step,
                        'step_name'      => $stepName,
                        'last_step_name' => $stepName,
                        'steps_visited'  => [$step],
                        'completed'      => false,
                        'abandoned'      => false,
                    ]);

                    AuditLogService::logIncomplete(
                        action: 'job_apply_started',
                        description: "{$actorLabel} clicked Apply on '{$jobTitle}' at {$company} (Step {$step} of 4: {$stepName}) — application not submitted yet",
                        details: $details,
                        module: 'applications',
                        entity: $job
                    );

                    return response()->json(['status' => true, 'tracked' => 'job_apply_started']);
                }

                if ($eventType === 'job_apply_step') {
                    if ($existingLog) {
                        $prevDetails = is_array($existingLog->details) ? $existingLog->details : [];
                        $stepsVisited = is_array($prevDetails['steps_visited'] ?? null)
                            ? $prevDetails['steps_visited']
                            : [$prevDetails['step'] ?? 1];
                        if (!in_array($step, $stepsVisited, true)) {
                            $stepsVisited[] = $step;
                        }
                        sort($stepsVisited);

                        $maxStep = max((int) ($prevDetails['last_step'] ?? 1), $step);
                        $mergedDetails = array_merge($prevDetails, $extra, [
                            'last_step'      => $step,
                            'highest_step'   => $maxStep,
                            'last_step_name' => $stepName,
                            'steps_visited'  => $stepsVisited,
                            'completed'      => false,
                        ]);

                        $existingLog->update([
                            'action'      => 'job_apply_step',
                            'description' => "{$actorLabel} applying for '{$jobTitle}' at {$company} — reached Step {$step} of 4 ({$stepName}), not submitted yet",
                            'details'     => $mergedDetails,
                        ]);
                    } else {
                        AuditLogService::logIncomplete(
                            action: 'job_apply_step',
                            description: "{$actorLabel} applying for '{$jobTitle}' at {$company} — reached Step {$step} of 4 ({$stepName}), not submitted yet",
                            details: array_merge($extra, [
                                'attempt_id'     => $attemptId ?: null,
                                'job_id'         => $job?->id,
                                'job_uuid'       => $job?->uuid ?? ($jobUuid ?: null),
                                'job_title'      => $jobTitle,
                                'company'        => $company,
                                'last_step'      => $step,
                                'highest_step'   => $step,
                                'last_step_name' => $stepName,
                                'steps_visited'  => [$step],
                                'completed'      => false,
                                'abandoned'      => false,
                            ]),
                            module: 'applications',
                            entity: $job
                        );
                    }

                    return response()->json(['status' => true, 'tracked' => 'job_apply_step']);
                }

                // job_apply_abandoned
                $spentLabel = $timeSpent > 0 ? " ({$timeSpent}s spent)" : '';
                $desc = "{$actorLabel} clicked Apply on '{$jobTitle}' at {$company} but did NOT complete applying — left at Step {$step} of 4 ({$stepName}){$spentLabel}";

                if ($existingLog) {
                    $prevDetails = is_array($existingLog->details) ? $existingLog->details : [];
                    $mergedDetails = array_merge($prevDetails, $extra, [
                        'last_step'          => $step,
                        'last_step_name'     => $stepName,
                        'reason'             => $reason,
                        'time_spent_seconds' => $timeSpent,
                        'abandoned'          => true,
                        'abandoned_at'       => now()->toIso8601String(),
                        'completed'          => false,
                    ]);

                    $existingLog->update([
                        'action'      => 'job_apply_abandoned',
                        'status'      => 'incomplete',
                        'description' => $desc,
                        'details'     => $mergedDetails,
                    ]);
                } else {
                    AuditLogService::logIncomplete(
                        action: 'job_apply_abandoned',
                        description: $desc,
                        details: array_merge($extra, [
                            'attempt_id'         => $attemptId ?: null,
                            'job_id'             => $job?->id,
                            'job_uuid'           => $job?->uuid ?? ($jobUuid ?: null),
                            'job_title'          => $jobTitle,
                            'company'            => $company,
                            'last_step'          => $step,
                            'last_step_name'     => $stepName,
                            'reason'             => $reason,
                            'time_spent_seconds' => $timeSpent,
                            'abandoned'          => true,
                            'abandoned_at'       => now()->toIso8601String(),
                            'completed'          => false,
                        ]),
                        module: 'applications',
                        entity: $job
                    );
                }

                return response()->json(['status' => true, 'tracked' => 'job_apply_abandoned']);
            }

            // General action event (Call HR, WhatsApp HR, Save/Filter, etc.)
            $actionName = trim((string) ($request->input('action_name') ?: 'mobile_action'));
            $description = trim((string) ($request->input('description') ?: "{$actorLabel} performed {$actionName} on Mobile App"));
            $module = $request->input('module') ?: null;

            AuditLogService::log(
                action: $actionName,
                description: $description,
                details: array_merge($extra, [
                    'job_uuid'  => $job?->uuid ?? ($jobUuid ?: null),
                    'job_title' => $jobUuid !== '' ? $jobTitle : null,
                    'company'   => $jobUuid !== '' ? $company : null,
                ]),
                module: $module,
                entity: $job,
                status: 'success',
                request: $request
            );

            return response()->json(['status' => true, 'tracked' => 'action']);
        } catch (Throwable $e) {
            return response()->json([
                'status'  => false,
                'message' => 'Tracking error: ' . $e->getMessage(),
            ], 500);
        }
    }
}
