import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  Users,
} from 'lucide-react'
import { Link } from 'react-router'
import { fetchCategories, fetchCourses } from '../../api/public.js'
import CourseCard from '../../components/course/CourseCard.jsx'
import Button from '../../components/ui/Button.jsx'
import { t } from '../../lang/bn.js'

export default function Home() {
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  })

  const { data: coursesData, isLoading: coursesLoading } = useQuery({
    queryKey: ['courses', { featured: 1 }],
    queryFn: () => fetchCourses({ featured: 1, per_page: 6 }),
  })

  const featuredCourses = coursesData?.data ?? []

  const features = [
    {
      icon: GraduationCap,
      title: t('home.feature1Title'),
      desc: t('home.feature1Desc'),
      color: 'text-primary-400 bg-primary-950/60 border-primary-800/40',
    },
    {
      icon: BookOpen,
      title: t('home.feature2Title'),
      desc: t('home.feature2Desc'),
      color: 'text-secondary-400 bg-secondary-950/60 border-secondary-800/40',
    },
    {
      icon: Users,
      title: t('home.feature3Title'),
      desc: t('home.feature3Desc'),
      color: 'text-accent-400 bg-amber-950/30 border-amber-800/40',
    },
    {
      icon: Award,
      title: t('home.feature4Title'),
      desc: t('home.feature4Desc'),
      color: 'text-primary-300 bg-emerald-950/40 border-emerald-800/40',
    },
  ]

  return (
    <div className="space-y-16 pb-20 sm:space-y-24">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-hero-glow pt-12 pb-16 sm:pt-20 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-primary-500/30 bg-primary-950/50 px-4 py-1.5 text-xs font-semibold text-primary-300 backdrop-blur-sm sm:text-sm">
            <Sparkles className="size-4 text-accent-400" aria-hidden="true" />
            <span>{t('home.heroBadge')}</span>
          </div>

          {/* Heading */}
          <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-fg">
            <span>{t('home.heroTitle').split(',')[0]}, </span>
            <span className="bg-gradient-to-r from-primary-400 via-secondary-300 to-accent-400 bg-clip-text text-transparent">
              {t('home.heroTitle').split(',')[1] || ''}
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg leading-relaxed text-fg-2">
            {t('home.heroSubtitle')}
          </p>

          {/* Actions */}
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link to="/courses" className="w-full sm:w-auto">
              <Button variant="gradient" size="lg" className="w-full sm:w-auto font-bold px-8 shadow-glow-green">
                {t('home.exploreCourses')}
              </Button>
            </Link>
            <Link to="/courses?free=1" className="w-full sm:w-auto">
              <Button variant="secondary" size="lg" className="w-full sm:w-auto font-semibold px-6">
                {t('home.watchFree')}
              </Button>
            </Link>
          </div>

          {/* Category Chips Bar */}
          {categories.length > 0 && (
            <div className="mt-12 flex flex-wrap items-center justify-center gap-2 pt-4">
              <span className="text-xs text-fg-muted mr-1">{t('home.categoriesTitle')}:</span>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/courses?category=${cat.slug}`}
                  className="rounded-full border border-line bg-surface/80 px-3.5 py-1 text-xs font-medium text-fg-2 backdrop-blur-sm transition-colors hover:border-secondary-400 hover:text-fg"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Courses Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">
              {t('home.featuredTitle')}
            </h2>
            <p className="mt-1 text-sm text-fg-muted">{t('home.featuredSubtitle')}</p>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary-400 hover:text-secondary-300 transition-colors"
          >
            <span>{t('home.exploreCourses')}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {coursesLoading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 rounded-2xl border border-line bg-surface animate-pulse" />
            ))}
          </div>
        ) : featuredCourses.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-line bg-surface p-12 text-center text-fg-muted">
            <CheckCircle2 className="mx-auto size-10 stroke-1 text-fg-muted/60" aria-hidden="true" />
            <p className="mt-2 text-sm">{t('courses.empty')}</p>
          </div>
        )}
      </section>

      {/* Value Proposition Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="font-display text-2xl font-bold text-fg sm:text-3xl">
            {t('home.whyTitle')}
          </h2>
          <p className="mt-2 text-sm text-fg-muted">{t('home.whySubtitle')}</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => {
            const Icon = f.icon
            return (
              <div
                key={i}
                className="flex flex-col rounded-2xl border border-line bg-surface p-6 transition-all duration-200 hover:-translate-y-1 hover:border-line-strong hover:shadow-card"
              >
                <div className={`mb-4 grid size-12 place-items-center rounded-xl border ${f.color}`}>
                  <Icon className="size-6 stroke-[2]" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-bold text-fg">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-2">{f.desc}</p>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
