import { useEffect, useRef } from 'react'
import Plyr from 'plyr'
import 'plyr/dist/plyr.css'

/**
 * Plyr video player for YouTube free classes (theme-aligned with GovJob).
 */
export default function PlyrPlayer({ youtubeId, title = 'Free Class Video', autoplay = true }) {
  const containerRef = useRef(null)
  const playerRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || !youtubeId) return

    let player = null
    try {
      player = new Plyr(containerRef.current, {
        autoplay,
        hideControls: false,
        controls: [
          'play-large',
          'play',
          'progress',
          'current-time',
          'duration',
          'mute',
          'volume',
          'settings',
          'pip',
          'fullscreen',
        ],
        settings: ['quality', 'speed'],
        speed: { selected: 1, options: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] },
        youtube: {
          noCookie: true,
          rel: 0,
          showinfo: 0,
          iv_load_policy: 3,
          modestbranding: 1,
        },
      })
      playerRef.current = player
    } catch (e) {
      console.error('Failed to initialize Plyr:', e)
    }

    return () => {
      if (playerRef.current) {
        try {
          playerRef.current.destroy()
        } catch {
          // Ignore teardown errors
        }
        playerRef.current = null
      }
    }
  }, [youtubeId, autoplay])

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const iframeSrc = `https://www.youtube-nocookie.com/embed/${youtubeId}?origin=${encodeURIComponent(origin)}&iv_load_policy=3&modestbranding=1&playsinline=1&showinfo=0&rel=0&enablejsapi=1${autoplay ? '&autoplay=1' : ''}`

  return (
    <div key={youtubeId} className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-2xl">
      <div ref={containerRef} className="plyr__video-embed size-full">
        <iframe
          src={iframeSrc}
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          title={title}
          className="size-full border-0"
        />
      </div>
    </div>
  )
}
