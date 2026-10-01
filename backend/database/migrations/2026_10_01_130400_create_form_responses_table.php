<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Payment submissions. Foreign keys restrict deletes: these are financial records.
        Schema::create('form_responses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_form_id')->constrained()->restrictOnDelete();
            $table->foreignId('course_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('name', 100);
            $table->foreignId('payment_method_id')->constrained()->restrictOnDelete();
            $table->char('sender_number', 11);
            $table->string('transaction_id', 50);
            // Amount the student says they sent, and the course price at submission (comparison only)
            $table->unsignedInteger('amount');
            $table->unsignedInteger('expected_amount');
            $table->string('screenshot_path');
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('rejection_reason', 255)->nullable();
            $table->timestamps();

            // MariaDB has no partial unique indexes, so the payment invariants
            // (architecture §5.1) use nullable generated columns: NULLs never collide.
            $table->string('active_transaction_id', 50)->nullable()
                ->storedAs("case when `status` in ('pending', 'approved') then `transaction_id` else null end");
            $table->unsignedBigInteger('pending_course_id')->nullable()
                ->storedAs("case when `status` = 'pending' then `course_id` else null end");

            $table->unique(['payment_method_id', 'active_transaction_id'], 'form_responses_active_transaction_unique');
            $table->unique(['user_id', 'pending_course_id'], 'form_responses_one_pending_unique');
            $table->index(['course_id', 'status']);
            $table->index(['payment_form_id', 'status']);
            $table->index(['payment_method_id', 'transaction_id']);
        });

        // Append-only audit trail of review actions (architecture §5.1, §6.5)
        Schema::create('payment_review_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('form_response_id')->constrained()->restrictOnDelete();
            $table->foreignId('actor_id')->constrained('users')->restrictOnDelete();
            $table->enum('action', ['approve', 'reject', 'unapprove', 'correct_amount']);
            $table->enum('from_status', ['pending', 'approved', 'rejected']);
            $table->enum('to_status', ['pending', 'approved', 'rejected']);
            $table->unsignedInteger('old_amount')->nullable();
            $table->unsignedInteger('new_amount')->nullable();
            $table->string('reason', 500)->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_review_events');
        Schema::dropIfExists('form_responses');
    }
};
