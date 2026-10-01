<?php

namespace App\Models;

use App\Enums\CourseStatus;
use App\Services\CoursePricing;
use App\Services\MediaService;
use Database\Factories\CourseFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;

#[Fillable([
    'title', 'slug', 'category_id', 'sub_category_id', 'short_description', 'description',
    'price', 'offer_price', 'offer_expires_at',
    'enrollment_starts_at', 'enrollment_ends_at', 'class_starts_at', 'class_ends_at',
    'facebook_group_url', 'thumbnail_path', 'syllabus_path', 'status', 'is_featured', 'sort_order',
])]
// Never serialize the private group link by accident; API Resources add it only when allowed.
#[Hidden(['facebook_group_url'])]
class Course extends Model
{
    /** @use HasFactory<CourseFactory> */
    use HasFactory, SoftDeletes;

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'offer_price' => 'integer',
            'offer_expires_at' => 'datetime',
            'enrollment_starts_at' => 'datetime',
            'enrollment_ends_at' => 'datetime',
            'class_starts_at' => 'datetime',
            'class_ends_at' => 'datetime',
            'status' => CourseStatus::class,
            'is_featured' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function subCategory(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'sub_category_id');
    }

    public function features(): HasMany
    {
        return $this->hasMany(CourseFeature::class)->orderBy('sort_order')->orderBy('id');
    }

    public function teachers(): BelongsToMany
    {
        return $this->belongsToMany(Teacher::class)->withPivot('sort_order')->orderByPivot('sort_order');
    }

    public function paymentForm(): HasOne
    {
        return $this->hasOne(PaymentForm::class);
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class);
    }

    public function formResponses(): HasMany
    {
        return $this->hasMany(FormResponse::class);
    }

    public function pricing(): CoursePricing
    {
        return new CoursePricing($this);
    }

    public function isPublished(): bool
    {
        return $this->status === CourseStatus::Published;
    }

    public function isFree(): bool
    {
        return $this->price === 0;
    }

    public function isEnrolled(?User $user): bool
    {
        return $user !== null && $this->enrollments()->where('user_id', $user->id)->exists();
    }

    /** Admin/staff and enrolled students may see the Facebook group link (architecture §6.4). */
    public function canSeeGroupLink(?User $user): bool
    {
        return $user !== null && ($user->isStaffOrAdmin() || $this->isEnrolled($user));
    }

    protected function bannerUrl(): Attribute
    {
        return Attribute::get(fn () => $this->thumbnail_path ? Storage::disk('public')->url($this->thumbnail_path) : null);
    }

    protected function cardUrl(): Attribute
    {
        return Attribute::get(fn () => $this->thumbnail_path
            ? Storage::disk('public')->url(MediaService::cardVariant($this->thumbnail_path))
            : null);
    }

    protected function syllabusUrl(): Attribute
    {
        return Attribute::get(fn () => $this->syllabus_path ? Storage::disk('public')->url($this->syllabus_path) : null);
    }

    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where('status', CourseStatus::Published);
    }

    #[Scope]
    protected function ordered(Builder $query): void
    {
        $query->orderBy('sort_order')->orderByDesc('id');
    }
}
