<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CourseTransferController extends Controller
{
    public function courses()
    {
        return response()->json(['data' => Course::query()->published()->orderBy('title')->get(['id', 'title'])]);
    }

    public function store(Request $request, int $id)
    {
        $data = $request->validate([
            'enrollment_id' => ['required', 'integer'],
            'from_course_id' => ['required', 'integer'],
            'course_id' => ['required', 'integer', 'different:from_course_id'],
            'additional_amount' => ['nullable', 'integer', 'min:0', 'max:2147483647'],
            'note' => ['nullable', 'string', 'max:500'],
            'request_id' => ['required', 'uuid'],
        ]);
        $result = DB::transaction(function () use ($request, $id, $data) {
            User::where('role', 'student')->whereKey($id)->lockForUpdate()->firstOrFail();
            $amount = (int) ($data['additional_amount'] ?? 0);
            $existing = DB::table('course_transfers')->where('request_id', $data['request_id'])->first();
            if ($existing) {
                abort_unless($existing->user_id === $id && $existing->admin_id === $request->user()->id
                    && $existing->enrollment_id === (int) $data['enrollment_id']
                    && $existing->from_course_id === (int) $data['from_course_id']
                    && $existing->to_course_id === (int) $data['course_id']
                    && $existing->additional_amount === $amount, 409, 'This request has already been used.');

                return Enrollment::findOrFail($existing->enrollment_id);
            }
            $enrollment = Enrollment::where('user_id', $id)->whereKey($data['enrollment_id'])->lockForUpdate()->firstOrFail();
            abort_unless($enrollment->course_id === (int) $data['from_course_id'], 409, 'Enrollment changed. Reload the student details.');
            Course::query()->published()->whereKey($data['course_id'])->lockForUpdate()->firstOrFail();
            if (Enrollment::where('user_id', $id)->where('course_id', $data['course_id'])->exists()) {
                throw ValidationException::withMessages(['course_id' => 'The student is already enrolled in that course.']);
            }
            if ($enrollment->paid_amount + $amount > 4294967295) {
                throw ValidationException::withMessages(['additional_amount' => 'The total exceeds the supported amount.']);
            }
            DB::table('course_transfers')->insert([
                'request_id' => $data['request_id'], 'enrollment_id' => $enrollment->id, 'user_id' => $id,
                'from_course_id' => $enrollment->course_id, 'to_course_id' => $data['course_id'],
                'previous_paid_amount' => $enrollment->paid_amount, 'additional_amount' => $amount,
                'admin_id' => $request->user()->id, 'note' => $data['note'] ?? null, 'created_at' => now(),
            ]);
            $enrollment->course_id = $data['course_id'];
            $enrollment->paid_amount += $amount;
            $enrollment->fb_joined = false;
            $enrollment->fb_joined_at = null;
            $enrollment->fb_marked_by = null;
            $enrollment->save();

            return $enrollment;
        });

        return response()->json(['message' => 'Student transferred successfully.', 'data' => $result->load('course:id,title,slug')]);
    }
}
