import { useQuery } from '@tanstack/react-query'
import { FileText, RotateCcw, ShieldCheck } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { fetchPolicy } from '../../api/public.js'
import Card from '../../components/ui/Card.jsx'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { ErrorState, SkeletonList } from '../../components/ui/states.jsx'
import { t } from '../../lang/bn.js'

const POLICIES = [
  { slug: 'privacy', labelKey: 'policies.tabs.privacy', icon: ShieldCheck, path: '/privacy' },
  { slug: 'terms', labelKey: 'policies.tabs.terms', icon: FileText, path: '/terms' },
  { slug: 'refund', labelKey: 'policies.tabs.refund', icon: RotateCcw, path: '/refund' },
]

export default function PolicyPage() {
  const location = useLocation()
  const pathSlug = location.pathname.replace(/^\//, '')
  const activePolicy = POLICIES.find((p) => p.slug === pathSlug) ?? POLICIES[0]
  const currentSlug = activePolicy.slug

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['policy', currentSlug],
    queryFn: () => fetchPolicy(currentSlug),
    staleTime: 1000 * 60 * 10,
  })

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title={data?.title || t(activePolicy.labelKey)}
        subtitle={t('brand.tagline')}
      />

      {/* Policy Navigation Tabs */}
      <nav aria-label={t('policies.title')} className="mb-6 flex flex-wrap gap-2 border-b border-line pb-4">
        {POLICIES.map((policy) => {
          const Icon = policy.icon
          const isActive = policy.slug === currentSlug
          return (
            <Link
              key={policy.slug}
              to={policy.path}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
                isActive
                  ? 'border border-primary-500/30 bg-primary-500/10 text-primary-400'
                  : 'border border-transparent text-fg-muted hover:border-line hover:bg-surface-2 hover:text-fg'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="size-4" aria-hidden="true" />
              <span>{t(policy.labelKey)}</span>
            </Link>
          )
        })}
      </nav>

      {/* Policy Content Card */}
      <Card>
        {isLoading ? (
          <SkeletonList rows={4} rowClassName="h-8" />
        ) : isError ? (
          <ErrorState onRetry={refetch} />
        ) : (
          <article
            className="prose prose-invert max-w-none text-fg-2 text-sm leading-relaxed
              prose-headings:text-fg prose-headings:font-bold prose-headings:font-display
              prose-h2:text-xl prose-h2:mt-6 prose-h2:mb-3
              prose-h3:text-lg prose-h3:mt-5 prose-h3:mb-2 prose-h3:text-primary-300
              prose-p:my-3 prose-p:leading-relaxed
              prose-ul:my-3 prose-ul:list-disc prose-ul:pl-5
              prose-ol:my-3 prose-ol:list-decimal prose-ol:pl-5
              prose-li:my-1
              prose-strong:text-fg prose-strong:font-semibold"
            dangerouslySetInnerHTML={{ __html: data?.content || '' }}
          />
        )}
      </Card>
    </div>
  )
}
