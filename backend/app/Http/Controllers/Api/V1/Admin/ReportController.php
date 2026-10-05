<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    /**
     * Enrollment report with date range filters, aggregate revenue, and CSV export.
     * Admin only (architecture §7.5, §8).
     */
    public function enrollments(Request $request): JsonResponse|StreamedResponse
    {
        $query = Enrollment::query()
            ->with(['user:id,name,mobile', 'course:id,title'])
            ->when($request->query('course_id'), fn ($q, $id) => $q->where('course_id', $id))
            ->when($request->query('from'), fn ($q, $from) => $q->where('enrolled_at', '>=', $from))
            ->when($request->query('to'), fn ($q, $to) => $q->where('enrolled_at', '<=', $to.' 23:59:59'))
            ->latest('enrolled_at');

        // CSV export with UTF-8 BOM for Bangla Excel compatibility (claudeinstructions.md gotcha #98)
        if ($request->query('format') === 'csv') {
            $filename = 'enrollments-report-'.now()->format('Y-m-d').'.csv';

            return new StreamedResponse(function () use ($query) {
                $handle = fopen('php://output', 'w');
                // Write UTF-8 BOM
                fwrite($handle, "\xEF\xBB\xBF");

                fputcsv($handle, [__('govjob.admin.csv.id'), __('govjob.admin.csv.date'), __('govjob.admin.csv.student'), __('govjob.admin.csv.mobile'), __('govjob.admin.csv.course'), __('govjob.admin.csv.source'), __('govjob.admin.csv.paid'), __('govjob.admin.csv.fb_joined')]);

                $query->chunk(200, function ($rows) use ($handle) {
                    foreach ($rows as $row) {
                        fputcsv($handle, [
                            $row->id,
                            $row->enrolled_at?->format('Y-m-d H:i:s'),
                            $row->user?->name,
                            $row->user?->mobile,
                            $row->course?->title,
                            $row->source->value,
                            $row->paid_amount,
                            $row->fb_joined ? __('govjob.admin.csv.yes') : __('govjob.admin.csv.no'),
                        ]);
                    }
                });

                fclose($handle);
            }, 200, [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            ]);
        }

        $totalAmount = (int) (clone $query)->sum('paid_amount');
        $totalCount = (clone $query)->count();

        $rows = $query->paginate(min(max((int) $request->query('per_page', 25), 1), 100))->withQueryString();

        return response()->json([
            'total_amount' => $totalAmount,
            'total_count' => $totalCount,
            'report' => $rows,
        ]);
    }
}
