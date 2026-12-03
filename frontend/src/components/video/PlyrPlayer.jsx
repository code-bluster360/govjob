import { useEffect, useRef } from 'react'
import Plyr from 'plyr'
import 'plyr/dist/plyr.css'

/**
 * Shared YouTube player: native quality controls with a separate Plyr toolbar.
 */
export default function PlyrPlayer({ youtubeId, title = 'Free Class Video', autoplay = true, nativeControls = true }) {
  const containerRef = useRef(null)
  const playerRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || !youtubeId) return

    let player = null
    try {
      player = new Plyr(containerRef.current, {
        autoplay,
        hideControls: false,
        clickToPlay: !nativeControls,
        controls: [
          ...(!nativeControls ? ['play-large'] : []),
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
        settings: ['speed'],
        speed: { selected: 1, options: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] },
        youtube: {
          noCookie: true,
          controls: nativeControls ? 1 : 0,
          disablekb: nativeControls ? 0 : 1,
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
  }, [youtubeId, autoplay, nativeControls])

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const iframeSrc = `https://www.youtube-nocookie.com/embed/${youtubeId}?controls=${nativeControls ? 1 : 0}&origin=${encodeURIComponent(origin)}&iv_load_policy=3&modestbranding=1&playsinline=1&showinfo=0&rel=0&enablejsapi=1${autoplay ? '&autoplay=1' : ''}`

  return (
    <div key={youtubeId} className={`relative w-full rounded-xl bg-black shadow-2xl ${nativeControls ? 'combined-youtube-player' : 'aspect-video overflow-hidden'}`}>
      <div ref={containerRef} className="plyr__video-embed size-full">
        <iframe
          src={iframeSrc}
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          title={title}
          className="size-full border-0"
        />
      </div>
    </div>
  )
}
