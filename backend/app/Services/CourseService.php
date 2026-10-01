<?php

namespace App\Services;

use App\Enums\FeatureIcon;
use App\Models\Course;
use App\Models\CourseFeature;
use App\Support\Slug;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Creates and updates a course together with its features, teachers and payment form
 * (form number + header description) in one transaction (architecture §6.8).
 */
class CourseService
{
    private const COURSE_FIELDS = [
        'title', 'category_id', 'sub_category_id', 'short_description',
        'price', 'offer_price', 'offer_expires_at',
        'enrollment_starts_at', 'enrollment_ends_at', 'class_starts_at', 'class_ends_at',
        'facebook_group_url', 'status', 'is_featured', 'sort_order',
    ];

    public function __construct(
        private readonly MediaService $media,
        private readonly HtmlSanitizer $html,
    ) {}

    /**
     * @param  array<string, mixed>  $data  validated input (Admin\CourseRequest)
     */
    public function create(array $data, UploadedFile|string $banner, ?UploadedFile $syllabus = null): Course
    {
        return $this->persist(new Course, $data, $banner, $syllabus, false);
    }

    /**
     * @param  array<string, mixed>  $data  validated input (Admin\CourseRequest)
     */
    public function update(
        Course $course,
        array $data,
        UploadedFile|string|null $banner = null,
        ?UploadedFile $syllabus = null,
        bool $removeSyllabus = false,
    ): Course {
        return $this->persist($course, $data, $banner, $syllabus, $removeSyllabus);
    }

    private function persist(
        Course $course,
        array $data,
        UploadedFile|string|null $banner,
        ?UploadedFile $syllabus,
        bool $removeSyllabus,
    ): Course {
        $newFiles = [];
        $replacedFiles = [];

        try {
            DB::transaction(function () use ($course, $data, $banner, $syllabus, $removeSyllabus, &$newFiles, &$replacedFiles) {
                $course->fill(Arr::only($data, self::COURSE_FIELDS));
                $course->description = $this->html->rich($data['description'] ?? null) ?? '';

                if (! empty($data['slug'])) {
                    $course->slug = $data['slug'];
                } elseif (! $course->exists) {
                    $course->slug = Slug::placeholder();
                }

                $course->save();

                if (Slug::isPlaceholder($course->slug)) {
                    $course->slug = Slug::unique(Course::class, $course->title, 'course', $course->id);
                }

                $this->syncFeatures($course, $data['features'] ?? []);
                $course->teachers()->sync(
                    collect($data['teacher_ids'] ?? [])->values()
                        ->mapWithKeys(fn ($id, $position) => [$id => ['sort_order' => $position]])
                        ->all(),
                );
                $this->savePaymentForm($course, $data);

                if ($banner !== null) {
                    $replacedFiles[] = $course->thumbnail_path;
                    $newFiles[] = $course->thumbnail_path = $this->media->storeCourseBanner($course, $banner);
                }

                if ($syllabus !== null) {
                    $replacedFiles[] = $course->syllabus_path;
                    $newFiles[] = $course->syllabus_path = $this->media->storeSyllabus($syllabus);
                } elseif ($removeSyllabus) {
                    $replacedFiles[] = $course->syllabus_path;
                    $course->syllabus_path = null;
                }

                $course->save();
            });
        } catch (Throwable $e) {
            // Nothing was committed, so files written during the attempt are orphans
            $this->media->deletePublic(...$newFiles);

            throw $e;
        }

        $this->media->deletePublic(...$replacedFiles);

        return $course->refresh()->load(['category', 'subCategory', 'features', 'teachers', 'paymentForm']);
    }

    /**
     * @param  list<array{text: string, icon?: string|null}>  $features
     */
    private function syncFeatures(Course $course, array $features): void
    {
        CourseFeature::query()->where('course_id', $course->id)->delete();

        $course->features()->createMany(
            collect($features)->values()->map(fn (array $feature, int $position) => [
                'text' => $feature['text'],
                'icon' => $feature['icon'] ?? FeatureIcon::Check->value,
                'sort_order' => $position,
            ])->all(),
        );
    }

    private function savePaymentForm(Course $course, array $data): void
    {
        $form = $course->paymentForm()->firstOrNew();

        if (! $form->exists || array_key_exists('form_header_description', $data)) {
            $form->header_description = $this->html->formHeader($data['form_header_description'] ?? null);
        }

        if (array_key_exists('form_is_active', $data)) {
            $form->is_active = (bool) $data['form_is_active'];
        } elseif (! $form->exists) {
            $form->is_active = true;
        }

        $form->save();
    }
}
