import { Play, Video } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { fetchCategories, fetchFreeVideos } from '../../api/public.js'
import Badge from '../../components/ui/Badge.jsx'
import Card from '../../components/ui/Card.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { EmptyState, ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import PlyrPlayer from '../../components/video/PlyrPlayer.jsx'
import { t } from '../../lang/bn.js'

export default function FreeVideosPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeCategory = searchParams.get('category') || ''

  const [videos, setVideos] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Active playing video modal
  const [activeVideo, setActiveVideo] = useState(null)

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => {})
  }, [])

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError(null)

    const params = {}
    if (activeCategory) params.category = activeCategory

    fetchFreeVideos(params)
      .then((res) => {
        if (!ignore) {
          setVideos(res.data ?? res)
        }
      })
      .catch(() => {
        if (!ignore) setError(t('errors.loadFailed'))
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [activeCategory])

  // Auto-open video if ?v= or ?video= is present in URL
  const videoParam = searchParams.get('v') || searchParams.get('video')
  useEffect(() => {
    if (videoParam && videos.length > 0) {
      const found = videos.find(
        (v) => String(v.id) === videoParam || v.youtube_id === videoParam
      )
      if (found) setActiveVideo(found)
    }
  }, [videoParam, videos])

  function handleSelectCategory(slug) {
    if (!slug) {
      searchParams.delete('category')
    } else {
      searchParams.set('category', slug)
    }
    setSearchParams(searchParams)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="mb-8 text-center md:text-left">
        <h1 className="text-2xl font-bold text-fg md:text-3xl">{t('freeVideos.title')}</h1>
        <p className="mt-1 text-fg-muted">{t('freeVideos.subtitle')}</p>
      </div>

      {/* Category Filter Chips */}
      {categories.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectCategory('')}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              !activeCategory
                ? 'bg-primary-500 text-surface'
                : 'border border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg'
            }`}
          >
            {t('freeVideos.allCategories')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.slug)}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                activeCategory === cat.slug
                  ? 'bg-primary-500 text-surface'
                  : 'border border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {loading && <SkeletonList rows={6} rowClassName="h-48" />}

      {error && <ErrorState message={error} onRetry={() => handleSelectCategory(activeCategory)} />}

      {!loading && !error && videos.length === 0 && (
        <EmptyState icon={Video} title={t('freeVideos.noVideos')} />
      )}

      {!loading && !error && videos.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((vid) => (
            <Card
              key={vid.id}
              role="button"
              tabIndex={0}
              aria-label={vid.title}
              className="group cursor-pointer !p-0 overflow-hidden transition-all hover:border-primary-500/50 hover:shadow-lg hover:shadow-primary-950/20 focus:outline-none focus:ring-2 focus:ring-primary-500"
              onClick={() => setActiveVideo(vid)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setActiveVideo(vid)
                }
              }}
            >
              {/* Thumbnail with Play Button */}
              <div className="relative aspect-video w-full overflow-hidden bg-black">
                <img
                  src={`https://i.ytimg.com/vi/${vid.youtube_id}/hqdefault.jpg`}
                  alt={vid.title}
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 transition group-hover:bg-black/20">
                  <div className="flex size-14 items-center justify-center rounded-full bg-primary-500 text-surface shadow-xl transition-transform group-hover:scale-110">
                    <Play className="ml-1 size-6 fill-current" />
                  </div>
                </div>
              </div>

              {/* Video Info */}
              <div className="p-4">
                {vid.category && (
                  <div className="mb-2">
                    <Badge variant="neutral">{vid.category.name}</Badge>
                  </div>
                )}
                <h3 className="line-clamp-2 font-bold text-fg group-hover:text-primary-400">
                  {vid.title}
                </h3>
                {vid.description && (
                  <p className="mt-2 line-clamp-2 text-xs text-fg-muted">
                    {vid.description}
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Video Player Modal with Plyr */}
      {activeVideo && (
        <Modal
          open={Boolean(activeVideo)}
          onClose={() => setActiveVideo(null)}
          title={activeVideo.title}
          size="xl"
        >
          <div className="space-y-4">
            <PlyrPlayer
              youtubeId={activeVideo.youtube_id}
              title={activeVideo.title}
              autoplay
            />
            {activeVideo.category && (
              <div>
                <Badge variant="neutral">{activeVideo.category.name}</Badge>
              </div>
            )}
            {activeVideo.description && (
              <p className="text-sm text-fg-muted whitespace-pre-line leading-relaxed">
                {activeVideo.description}
              </p>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
