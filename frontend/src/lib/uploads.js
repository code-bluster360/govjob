// Per-file upload limits in KB; mirror backend config/govjob.php (architecture §4.3).
export const UPLOAD_LIMITS_KB = {
  banner: 5120,
  syllabus: 10240,
  photo: 2048,
  logo: 2048,
  screenshot: 2048,
}

export const IMAGE_TYPES = 'image/jpeg,image/png,image/webp'
