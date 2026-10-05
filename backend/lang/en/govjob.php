<?php

// English domain messages, used for admin panel requests (see UseEnglishLocale).
return [
    'category' => [
        'has_children' => 'This category has sub-categories. Remove them first.',
        'has_courses' => 'This category has courses. Move them to another category first.',
        'too_deep' => 'A sub-category cannot have its own sub-category.',
        'parent_has_children' => 'A category that has sub-categories cannot become a sub-category.',
    ],
    'teacher' => [
        'in_use' => 'This teacher is attached to one or more courses. Remove them from those courses or deactivate them instead.',
    ],
    'payment_method' => [
        'in_use' => 'Payments have been submitted with this method, so it cannot be deleted. Deactivate it instead.',
    ],
    'course' => [
        'offer_on_free' => 'A free course cannot have an offer price.',
        'offer_expiry_without_offer' => 'An offer end date needs an offer price.',
        'description_empty' => 'Enter a course description.',
        'form_header_too_long' => 'The form header text can be at most :max characters.',
    ],
    'admin' => [
        'staff_created' => 'Staff account created.',
        'staff_updated' => 'Staff details updated.',
        'staff_status_changed' => 'Staff status changed.',
        'fb_joined_updated' => 'Facebook group status updated.',
        'screenshot_missing' => 'The screenshot file was not found.',
        'amount_corrected' => 'Amount corrected.',
        'payment_approved' => 'Payment approved and the student has been enrolled.',
        'payment_rejected' => 'Payment request rejected.',
        'payment_unapproved' => 'Payment unapproved and the enrollment cancelled.',
        'student_blocked' => 'Student account blocked.',
        'student_activated' => 'Student account activated.',
        'student_password_reset' => 'Student password changed.',
        'student_enrolled' => 'Student enrolled in the course.',
        'youtube_invalid' => 'Enter a valid YouTube link or video ID.',
        'csv' => [
            'id' => 'ID',
            'date' => 'Date and time',
            'student' => 'Student name',
            'mobile' => 'Mobile',
            'course' => 'Course',
            'source' => 'Source',
            'paid' => 'Amount paid',
            'fb_joined' => 'FB joined',
            'yes' => 'Yes',
            'no' => 'No',
        ],
        'form_no' => 'Form #:no',
    ],
    'enrollment' => [
        'approve_only_pending' => 'Only pending payments can be approved.',
        'already_enrolled_other' => 'The student is already enrolled in this course another way.',
        'reject_reason_required' => 'Enter a reason for rejection.',
        'reject_approved' => 'An approved payment cannot be rejected directly. Unapprove it first.',
        'unapprove_only_approved' => 'Only approved payments can be unapproved.',
        'amount_invalid' => 'Enter a valid amount.',
        'correct_reason_required' => 'Enter a reason for the correction.',
        'correct_only_pending' => 'Only the amount of a pending request can be corrected.',
        'only_students' => 'Only students can be enrolled in courses.',
        'already_enrolled' => 'The student is already enrolled in this course.',
    ],
];
