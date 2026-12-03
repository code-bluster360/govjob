<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('admin_activity_logs', function (Blueprint $table) {
            $table->id();
            // Snapshots deliberately have no cascading foreign key.
            $table->unsignedBigInteger('actor_id')->index();
            $table->string('actor_name');
            $table->string('actor_role', 20);
            $table->string('ip_address', 45)->nullable()->index();
            $table->string('method', 10);
            $table->string('activity');
            $table->string('path', 2048);
            $table->unsignedSmallInteger('status');
            $table->timestamp('created_at')->useCurrent()->index();
        });
        foreach (['UPDATE', 'DELETE'] as $operation) {
            DB::unprepared("CREATE TRIGGER admin_activity_logs_no_".strtolower($operation)." BEFORE $operation ON admin_activity_logs FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Activity logs are append-only'");
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_activity_logs');
    }
};
