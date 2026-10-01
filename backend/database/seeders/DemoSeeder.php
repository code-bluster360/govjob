<?php

namespace Database\Seeders;

use App\Enums\CourseStatus;
use App\Enums\EnrollmentSource;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\FreeVideo;
use App\Models\PaymentMethod;
use App\Models\Teacher;
use App\Models\User;
use App\Services\CourseService;
use Illuminate\Database\Seeder;

/**
 * Local demo content: the mentor from the reference banners, two BCS courses using
 * course1/course2.jpeg, a free course, a staff account and two students
 * (password "password"). Skips anything that already exists.
 */
class DemoSeeder extends Seeder
{
    public function run(CourseService $courses): void
    {
        $bcs = Category::query()->where('slug', 'bcs')->firstOrFail();

        $subCategories = collect([
            ['bcs-preliminary', 'প্রিলিমিনারি'],
            ['bcs-written', 'লিখিত'],
            ['bcs-viva', 'ভাইভা'],
        ])->mapWithKeys(fn ($sub, $position) => [$sub[0] => Category::query()->firstOrCreate(
            ['slug' => $sub[0]],
            ['name' => $sub[1], 'parent_id' => $bcs->id, 'sort_order' => $position, 'is_active' => true],
        )]);

        $mentor = Teacher::query()->firstOrCreate(['slug' => 'monir-al-islam'], [
            'name' => 'Engr. Monir Al Islam',
            'designation' => 'মেন্টর',
            'qualifications' => ['BUET 97', 'MBA (IBA)', '27th BCS', 'AD 2008 Bangladesh Bank'],
            'bio' => '<p>বিসিএস ও ব্যাংক নিয়োগ পরীক্ষার গণিত ও মানসিক দক্ষতা বিষয়ে অভিজ্ঞ মেন্টর।</p>',
            'sort_order' => 0,
        ]);

        // Demo receiving number so checkout has an active method locally
        PaymentMethod::query()->where('name', 'bKash')->whereNull('account_number')
            ->update(['account_number' => '01700000001', 'is_active' => true]);

        $features = [
            ['text' => '১৫টি লাইভ টিউটোরিয়াল', 'icon' => 'live'],
            ['text' => 'পরীক্ষা', 'icon' => 'exam'],
            ['text' => 'প্র্যাকটিস শিট', 'icon' => 'sheet'],
            ['text' => 'সলভ শিট', 'icon' => 'solve'],
            ['text' => 'সলভ ক্লাস', 'icon' => 'video'],
        ];

        $demoCourses = [
            [
                'slug' => '51st-bcs-preliminary-math-course',
                'title' => '51st BCS Preliminary Math Course',
                'banner' => 'course1.jpeg',
                'price' => 4500,
                'offer_price' => 3600,
                'offer_expires_at' => now()->addDays(10)->setTime(23, 59),
                'is_featured' => true,
                'form_header_description' => '<p>এই কোর্সের ফি পাঠানোর পর রেফারেন্সে আপনার মোবাইল নম্বর লিখুন।</p>',
            ],
            [
                'slug' => '51st-bcs-preliminary-analytical-ability',
                'title' => '51st BCS Preliminary Analytical Ability',
                'banner' => 'course2.jpeg',
                'price' => 4000,
                'offer_price' => null,
                'offer_expires_at' => null,
                'is_featured' => true,
                'form_header_description' => null,
            ],
            [
                'slug' => 'bcs-free-orientation',
                'title' => 'বিসিএস প্রস্তুতি: ফ্রি ওরিয়েন্টেশন ক্লাস',
                'banner' => 'course2.jpeg',
                'price' => 0,
                'offer_price' => null,
                'offer_expires_at' => null,
                'is_featured' => false,
                'form_header_description' => null,
            ],
        ];

        foreach ($demoCourses as $demo) {
            if (Course::withTrashed()->where('slug', $demo['slug'])->exists()) {
                continue;
            }

            $courses->create([
                'title' => $demo['title'],
                'slug' => $demo['slug'],
                'category_id' => $bcs->id,
                'sub_category_id' => $subCategories['bcs-preliminary']->id,
                'short_description' => 'উদ্দেশ্য ৫১তম বিসিএস: প্রিলিমিনারি প্রস্তুতির পূর্ণাঙ্গ কোর্স।',
                'description' => '<p>৫১তম বিসিএস প্রিলিমিনারি পরীক্ষার জন্য লাইভ ক্লাস, পরীক্ষা ও সমাধানসহ পূর্ণাঙ্গ প্রস্তুতি।</p>'
                    .'<ul><li>প্রতিটি টপিকের মৌলিক ধারণা</li><li>বিগত বছরের প্রশ্ন সমাধান</li><li>নিয়মিত মডেল টেস্ট</li></ul>',
                'price' => $demo['price'],
                'offer_price' => $demo['offer_price'],
                'offer_expires_at' => $demo['offer_expires_at'],
                'enrollment_starts_at' => now()->subDays(2)->setTime(9, 0),
                'enrollment_ends_at' => now()->addDays(30)->setTime(23, 59),
                'class_starts_at' => now()->addDays(14)->setTime(20, 0),
                'class_ends_at' => now()->addMonths(4)->setTime(22, 0),
                'facebook_group_url' => "https://facebook.com/groups/govjob-demo-{$demo['slug']}",
                'teacher_ids' => [$mentor->id],
                'features' => $features,
                'form_header_description' => $demo['form_header_description'],
                'status' => CourseStatus::Published->value,
                'is_featured' => $demo['is_featured'],
            ], database_path("seeders/demo/{$demo['banner']}"));
        }

        $this->seedUsers();
    }

    private function seedUsers(): void
    {
        $users = [
            ['01811111111', 'ডেমো স্টাফ', UserRole::Staff],
            ['01911111111', 'রাহিম আহমেদ', UserRole::Student],
            ['01611111111', 'সুমাইয়া আক্তার', UserRole::Student],
        ];

        foreach ($users as [$mobile, $name, $role]) {
            User::query()->firstOrCreate(['mobile' => $mobile], [
                'name' => $name,
                'password' => 'password',
                'age' => 24,
                'mobile_verified_at' => now(),
            ])->forceFill(['role' => $role])->save();
        }

        // One enrolled student, to see the Facebook group button locally
        $student = User::query()->where('mobile', '01911111111')->first();
        $course = Course::query()->where('slug', '51st-bcs-preliminary-math-course')->first();

        if ($student && $course) {
            Enrollment::query()->firstOrCreate(
                ['user_id' => $student->id, 'course_id' => $course->id],
                ['source' => EnrollmentSource::Manual, 'paid_amount' => 3600, 'enrolled_at' => now(), 'note' => 'ডেমো'],
            );
        }

        // Demo free YouTube classes
        $bcs = Category::query()->where('slug', 'bcs')->first();
        if ($bcs) {
            FreeVideo::query()->firstOrCreate(
                ['youtube_id' => 'dQw4w9WgXcQ'],
                [
                    'title' => 'বিসিএস গণিত শর্টকাট টেকনিক ও প্রস্তুতি গাইডলাইন',
                    'category_id' => $bcs->id,
                    'description' => 'বিসিএস প্রিলিমিনারি গণিত অংশের প্রস্তুতি কৌশল ও শর্টকাট নিয়ম।',
                    'sort_order' => 1,
                    'is_published' => true,
                    'published_at' => now(),
                ],
            );
            FreeVideo::query()->firstOrCreate(
                ['youtube_id' => 'kJQP7kiw5Fk'],
                [
                    'title' => 'মানসিক দক্ষতা: সমস্যা সমাধানের সেরা পদ্ধতি',
                    'category_id' => $bcs->id,
                    'description' => 'মানসিক দক্ষতা অংশের বিভিন্ন জটিল সমস্যা সহজে সমাধানের কৌশল।',
                    'sort_order' => 2,
                    'is_published' => true,
                    'published_at' => now(),
                ],
            );
        }
    }
}
