import { describe, expect, it } from 'vitest'
import { youtubeIdFromUrl } from './youtube.js'
describe('YouTube material links', () => {
  it.each(['https://youtu.be/dQw4w9WgXcQ?t=20', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com/shorts/dQw4w9WgXcQ', 'https://youtube.com/live/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'])('extracts the video from %s', url => expect(youtubeIdFromUrl(url)).toBe('dQw4w9WgXcQ'))
  it.each(['javascript:alert(1)', 'https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ', 'https://youtube.com/playlist?list=test', 'https://youtu.be/short', 'invalid'])('rejects %s', url => expect(youtubeIdFromUrl(url)).toBeNull())
})
