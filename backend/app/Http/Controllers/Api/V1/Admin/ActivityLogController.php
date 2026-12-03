<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ActivityLogController extends Controller
{
    public function __invoke(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', ...($request->filled('from') ? ['after_or_equal:from'] : [])],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $query = DB::table('admin_activity_logs')->orderByDesc('id');
        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                foreach (['actor_name', 'ip_address', 'activity', 'path'] as $column) {
                    $q->orWhere($column, 'like', '%'.$search.'%');
                }
            });
        }
        // The UI and date filters use Bangladesh time; database timestamps are UTC.
        if ($from = $filters['from'] ?? null) {
            $query->where('created_at', '>=', \Carbon\Carbon::parse($from, 'Asia/Dhaka')->utc());
        }
        if ($to = $filters['to'] ?? null) {
            $query->where('created_at', '<', \Carbon\Carbon::parse($to, 'Asia/Dhaka')->addDay()->utc());
        }
        return response()->json($query->paginate(50));
    }
}
