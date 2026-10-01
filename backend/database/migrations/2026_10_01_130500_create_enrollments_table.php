<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('enrollments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('course_id')->constrained()->restrictOnDelete();
            $table->enum('source', ['payment', 'free', 'manual']);
            $table->foreignId('form_response_id')->nullable()->unique()->constrained()->restrictOnDelete();
            $table->unsignedInteger('paid_amount')->default(0);
            $table->string('note', 500)->nullable();
            $table->dateTime('enrolled_at');
            // FB Join checklist: staff tick it after matching the Facebook join request
            $table->boolean('fb_joined')->default(false);
            $table->timestamp('fb_joined_at')->nullable();
            $table->foreignId('fb_marked_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('granted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['user_id', 'course_id']);
            $table->index(['course_id', 'enrolled_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enrollments');
    }
};
