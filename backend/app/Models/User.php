<?php

namespace App\Models;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

// role and status are deliberately not fillable: only admin code paths set them explicitly.
#[Fillable(['name', 'mobile', 'password', 'age', 'facebook_url'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $attributes = [
        'role' => 'student',
        'status' => 'active',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'can_manage_materials' => 'boolean',
            'role' => UserRole::class,
            'status' => UserStatus::class,
            'mobile_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function hasRole(UserRole ...$roles): bool
    {
        return in_array($this->role, $roles, true);
    }

    public function isAdmin(): bool
    {
        return $this->role === UserRole::Admin;
    }

    /** Admin or staff: may see private course data such as the Facebook group link. */
    public function isStaffOrAdmin(): bool
    {
        return $this->hasRole(UserRole::Staff, UserRole::Admin);
    }

    public function canManageMaterials(): bool
    {
        return $this->isAdmin() || ($this->hasRole(UserRole::Staff) && $this->can_manage_materials);
    }

    public function isActive(): bool
    {
        return $this->status === UserStatus::Active;
    }

    /** Top-level categories the student is preparing for. */
    public function preparations(): BelongsToMany
    {
        return $this->belongsToMany(Category::class, 'user_preparations');
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class);
    }

    public function formResponses(): HasMany
    {
        return $this->hasMany(FormResponse::class);
    }
}
