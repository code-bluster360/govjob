<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CourseMaterial extends Model
{
    protected $fillable = ['course_topic_id', 'title', 'type', 'url', 'file_path', 'file_name', 'file_size', 'sort_order'];

    protected $hidden = ['file_path'];
}
