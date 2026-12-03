<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class LogAdminActivity
{
    public function handle(Request $request, Closure $next): Response
    {
        $actor = $request->user();
        // Preserve identity before logout, deletion, or role changes.
        if ($actor?->isStaffOrAdmin()) {
            $request->attributes->set('audit_actor', $this->snapshot($actor));
        }
        try {
            return $next($request);
        } finally {
            $actor = Auth::guard('web')->user();
            if ($request->is('api/v1/auth/login') && ! $request->attributes->has('audit_actor') && $actor?->isStaffOrAdmin()) {
                $request->attributes->set('audit_actor', $this->snapshot($actor));
            }
        }
    }

    public function terminate(Request $request, Response $response): void
    {
        $actor = $request->attributes->get('audit_actor');
        if (! $actor) {
            return;
        }
        $route = $request->route();
        $action = $route?->getActionName() ?? 'unknown';
        $activity = str_replace('Controller', '', class_basename(explode('@', $action)[0]));
        $activity .= ' / '.(explode('@', $action)[1] ?? '__invoke');
        // Never persist passwords, tokens, bodies, query strings or uploaded content.
        DB::table('admin_activity_logs')->insert($actor + [
            'ip_address' => $request->ip(),
            'method' => $request->method(),
            'activity' => $activity,
            'path' => substr('/'.$request->path(), 0, 2048),
            'status' => $response->getStatusCode(),
            'created_at' => now()->utc(),
        ]);
    }

    private function snapshot($actor): array
    {
        return ['actor_id' => $actor->id, 'actor_name' => $actor->name, 'actor_role' => $actor->role->value];
    }
}
