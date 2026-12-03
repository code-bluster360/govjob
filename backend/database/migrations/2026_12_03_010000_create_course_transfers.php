<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('course_transfers', function (Blueprint $table) {
            $table->id();
            $table->uuid('request_id')->unique();
            $table->foreignId('enrollment_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('from_course_id')->constrained('courses')->restrictOnDelete();
            $table->foreignId('to_course_id')->constrained('courses')->restrictOnDelete();
            $table->unsignedInteger('additional_amount')->default(0);
            $table->unsignedInteger('previous_paid_amount');
            $table->foreignId('admin_id')->constrained('users')->restrictOnDelete();
            $table->string('note', 500)->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('course_transfers');
    }
};
