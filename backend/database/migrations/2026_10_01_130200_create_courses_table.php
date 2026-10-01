<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('courses', function (Blueprint $table) {
            $table->id();
            $table->string('title', 200);
            $table->string('slug', 220)->unique();
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->foreignId('sub_category_id')->nullable()->constrained('categories')->restrictOnDelete();
            $table->string('short_description', 300)->nullable();
            $table->longText('description');
            // Money is integer taka
            $table->unsignedInteger('price');
            $table->unsignedInteger('offer_price')->nullable();
            $table->dateTime('offer_expires_at')->nullable();
            $table->dateTime('enrollment_starts_at');
            $table->dateTime('enrollment_ends_at')->nullable();
            $table->dateTime('class_starts_at');
            $table->dateTime('class_ends_at');
            // Secret: only exposed to enrolled students and admin/staff
            $table->string('facebook_group_url', 500);
            // Banner (1600w WebP; the 800w card variant sits next to it). Required on create by validation.
            $table->string('thumbnail_path')->nullable();
            $table->string('syllabus_path')->nullable();
            $table->enum('status', ['draft', 'published', 'archived'])->default('draft');
            $table->boolean('is_featured')->default(false);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'sort_order']);
        });

        Schema::create('course_features', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->constrained()->cascadeOnDelete();
            $table->string('text', 200);
            $table->string('icon', 20)->default('check');
            $table->unsignedSmallInteger('sort_order')->default(0);
        });

        Schema::create('course_teacher', function (Blueprint $table) {
            $table->foreignId('course_id')->constrained()->cascadeOnDelete();
            $table->foreignId('teacher_id')->constrained()->restrictOnDelete();
            $table->unsignedSmallInteger('sort_order')->default(0);

            $table->primary(['course_id', 'teacher_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('course_teacher');
        Schema::dropIfExists('course_features');
        Schema::dropIfExists('courses');
    }
};
