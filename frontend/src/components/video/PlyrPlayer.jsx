import { useEffect, useRef } from 'react'
import Plyr from 'plyr'
import 'plyr/dist/plyr.css'

/**
 * Plyr video player for YouTube free classes (theme-aligned with GovJob).
 */
export default function PlyrPlayer({ youtubeId, title = 'Free Class Video', autoplay = true }) {
  const elementRef = useRef(null)
  const playerRef = useRef(null)

  useEffect(() => {
    if (!elementRef.current || !youtubeId) return

    const player = new Plyr(elementRef.current, {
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

    return () => {
      try {
        player.destroy()
      } catch {
        // Ignore any cleanup errors if DOM already detached
      }
      playerRef.current = null
    }
  }, [youtubeId, autoplay])

  return (
    <div key={youtubeId} className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
      <div
        ref={elementRef}
        data-plyr-provider="youtube"
        data-plyr-embed-id={youtubeId}
        title={title}
        className="size-full"
      />
    </div>
  )
}
