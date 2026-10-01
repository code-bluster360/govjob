<?php

namespace App\Services;

use App\Models\Course;
use App\Models\PaymentMethod;
use App\Models\Teacher;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\ImageManager;

/**
 * All file storage goes through here: UUID names, WebP variants for images,
 * and private storage for payment screenshots (architecture §9).
 */
class MediaService
{
    private const BANNER_SUFFIX = '-1600.webp';

    private const CARD_SUFFIX = '-800.webp';

    private ImageManager $images;

    public function __construct()
    {
        $this->images = ImageManager::gd();
    }

    /**
     * Crops to 16:9 and stores 1600w and 800w WebP files. Returns the 1600w path.
     */
    public function storeCourseBanner(Course $course, UploadedFile|string $source): string
    {
        $base = "courses/{$course->id}/".Str::uuid();
        $image = $this->images->read($this->pathOf($source))->cover(1600, 900);

        $this->disk()->put($base.self::BANNER_SUFFIX, $image->toWebp(82)->toString());
        $this->disk()->put($base.self::CARD_SUFFIX, $image->scale(width: 800)->toWebp(80)->toString());

        return $base.self::BANNER_SUFFIX;
    }

    public function storeSyllabus(UploadedFile $file): string
    {
        $path = 'syllabi/'.Str::uuid().'.pdf';
        $this->disk()->put($path, $file->getContent());

        return $path;
    }

    /** Square 400px WebP. */
    public function storeTeacherPhoto(Teacher $teacher, UploadedFile|string $source): string
    {
        $path = "teachers/{$teacher->id}/".Str::uuid().'.webp';
        $image = $this->images->read($this->pathOf($source))->cover(400, 400);
        $this->disk()->put($path, $image->toWebp(82)->toString());

        return $path;
    }

    /** Fits within 256x128, keeps transparency. */
    public function storePaymentMethodLogo(PaymentMethod $method, UploadedFile $file): string
    {
        $path = "payment-methods/{$method->id}/".Str::uuid().'.webp';
        $image = $this->images->read($file->getRealPath())->scaleDown(width: 256, height: 128);
        $this->disk()->put($path, $image->toWebp(90)->toString());

        return $path;
    }

    /**
     * Stores a private payment screenshot under payments/{Y}/{m}/{uuid}.{ext} (architecture §9).
     */
    public function storePaymentScreenshot(UploadedFile $file): string
    {
        $year = now()->format('Y');
        $month = now()->format('m');
        $extension = $file->getClientOriginalExtension() ?: 'jpg';
        $path = "payments/{$year}/{$month}/".Str::uuid().".{$extension}";

        Storage::disk('local')->put($path, $file->getContent());

        return $path;
    }

    public function deletePrivate(?string ...$paths): void
    {
        $files = array_filter($paths);
        if ($files !== []) {
            Storage::disk('local')->delete($files);
        }
    }

    /** Deletes public files. A banner path also removes its card variant. */
    public function deletePublic(?string ...$paths): void
    {
        $files = [];

        foreach (array_filter($paths) as $path) {
            $files[] = $path;

            if (str_ends_with($path, self::BANNER_SUFFIX)) {
                $files[] = self::cardVariant($path);
            }
        }

        if ($files !== []) {
            $this->disk()->delete($files);
        }
    }

    /** The 800w card image that sits next to a 1600w banner. */
    public static function cardVariant(string $bannerPath): string
    {
        return str_ends_with($bannerPath, self::BANNER_SUFFIX)
            ? substr($bannerPath, 0, -strlen(self::BANNER_SUFFIX)).self::CARD_SUFFIX
            : $bannerPath;
    }

    private function pathOf(UploadedFile|string $source): string
    {
        return $source instanceof UploadedFile ? $source->getRealPath() : $source;
    }

    private function disk(): Filesystem
    {
        return Storage::disk('public');
    }
}
