<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CourseSubject extends Model
{
    protected $fillable = ['course_id', 'title', 'sort_order'];

    public function topics(): HasMany
    {
        return $this->hasMany(CourseTopic::class)->orderBy('sort_order')->orderBy('id');
    }
}
