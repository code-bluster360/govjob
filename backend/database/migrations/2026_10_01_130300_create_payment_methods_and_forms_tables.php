<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Receiving accounts shown at checkout. A method without a number stays inactive.
        Schema::create('payment_methods', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50);
            $table->string('account_number', 20)->nullable();
            $table->enum('account_type', ['personal', 'agent', 'merchant'])->default('personal');
            $table->text('instructions')->nullable();
            $table->string('logo_path')->nullable();
            $table->boolean('is_active')->default(false);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        // One payment form per course. The auto-increment id, starting at 101,
        // is the human-facing form number: unique without MAX()+1 races.
        Schema::create('payment_forms', function (Blueprint $table) {
            $table->id()->startingValue(101);
            $table->foreignId('course_id')->unique()->constrained()->cascadeOnDelete();
            $table->text('header_description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_forms');
        Schema::dropIfExists('payment_methods');
    }
};
