<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

it('records admin actions with identity ip time and no request secrets', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin)->withServerVariables(['REMOTE_ADDR' => '203.0.113.8'])
        ->getJson('/api/v1/admin/students?search=secret-value')->assertOk();
    $log = DB::table('admin_activity_logs')->first();
    expect($log->actor_id)->toBe($admin->id)
        ->and($log->actor_name)->toBe($admin->name)
        ->and($log->ip_address)->toBe('203.0.113.8')
        ->and($log->status)->toBe(200)
        ->and($log->path)->toBe('/api/v1/admin/students')
        ->and($log->created_at)->not->toBeNull();
    expect(json_encode($log))->not->toContain('secret-value');
});

it('records denied staff actions and restricts log viewing to admins', function () {
    $staff = User::factory()->staff()->create();
    $this->actingAs($staff)->getJson('/api/v1/admin/activity-logs')->assertForbidden();
    expect(DB::table('admin_activity_logs')->where('actor_id', $staff->id)->value('status'))->toBe(403);
    $this->actingAs(User::factory()->create())->getJson('/api/v1/admin/activity-logs')->assertForbidden();
    expect(DB::table('admin_activity_logs')->count())->toBe(1);
    $this->actingAs(User::factory()->admin()->create())->getJson('/api/v1/admin/activity-logs?search='.$staff->name)->assertOk()->assertJsonPath('total', 1);
});

it('rejects direct database updates and deletes and exposes no delete endpoint', function () {
    $this->actingAs(User::factory()->admin()->create())->getJson('/api/v1/admin/students')->assertOk();
    $id = DB::table('admin_activity_logs')->value('id');
    expect(fn () => DB::table('admin_activity_logs')->where('id', $id)->update(['actor_name' => 'Tampered']))->toThrow(\Illuminate\Database\QueryException::class);
    expect(fn () => DB::table('admin_activity_logs')->where('id', $id)->delete())->toThrow(\Illuminate\Database\QueryException::class);
    $this->deleteJson('/api/v1/admin/activity-logs')->assertStatus(405);
    expect(DB::table('admin_activity_logs')->where('id', $id)->exists())->toBeTrue();
});

it('retains actor snapshots after account deletion', function () {
    $staff = User::factory()->staff()->create();
    $this->actingAs($staff)->getJson('/api/v1/admin/students')->assertOk();
    $name = $staff->name;
    $staff->delete();
    expect(DB::table('admin_activity_logs')->where('actor_id', $staff->id)->value('actor_name'))->toBe($name);
});

it('records successful login and logout without passwords', function () {
    $admin = User::factory()->admin()->create();
    $this->withHeader('Referer', 'http://localhost:5173/login')
        ->postJson('/api/v1/auth/login', ['mobile' => $admin->mobile, 'password' => 'password'])->assertOk();
    $this->postJson('/api/v1/auth/logout')->assertNoContent();
    expect(DB::table('admin_activity_logs')->where('actor_id', $admin->id)->count())->toBe(2);
    expect(DB::table('admin_activity_logs')->pluck('path')->all())->toBe(['/api/v1/auth/login', '/api/v1/auth/logout']);
});

it('filters by Bangladesh dates and stores UTC timestamps', function () {
    $this->travelTo(\Carbon\Carbon::parse('2026-12-03 01:00:00', 'Asia/Dhaka'));
    $this->actingAs(User::factory()->admin()->create())->getJson('/api/v1/admin/students')->assertOk();
    expect(DB::table('admin_activity_logs')->value('created_at'))->toBe('2026-12-02 19:00:00');
    $this->getJson('/api/v1/admin/activity-logs?search=students&from=2026-12-03&to=2026-12-03')->assertOk()->assertJsonPath('total', 1);
    $this->getJson('/api/v1/admin/activity-logs?search=students&to=2026-12-02')->assertOk()->assertJsonPath('total', 0);
    $this->travelBack();
});

it('records successful mutations and validation failures', function () {
    $this->actingAs(User::factory()->admin()->create());
    $this->postJson('/api/v1/admin/categories', [])->assertUnprocessable();
    $category = \App\Models\Category::factory()->create();
    $this->deleteJson('/api/v1/admin/categories/'.$category->id)->assertNoContent();
    expect(DB::table('admin_activity_logs')->orderBy('id')->pluck('status')->all())->toBe([422, 204]);
    expect(DB::table('admin_activity_logs')->orderBy('id')->pluck('method')->all())->toBe(['POST', 'DELETE']);
});
