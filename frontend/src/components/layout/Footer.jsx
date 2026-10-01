import { useQuery } from '@tanstack/react-query'
import { Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router'
import { fetchSite } from '../../api/public.js'
import { t } from '../../lang/bn.js'
import { BrandLink } from './Brand.jsx'

export default function Footer() {
  const { data: site } = useQuery({
    queryKey: ['site'],
    queryFn: fetchSite,
    staleTime: 1000 * 60 * 5,
  })

  const contact = site?.contact ?? {}
  const social = site?.social ?? {}
  const categories = site?.footer_categories ?? []
  const paymentMethods = site?.payment_methods ?? []

  return (
    <footer className="relative mt-auto border-t border-line bg-surface text-fg-2">
      {/* 2px Gradient Top Line */}
      <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-primary-500 via-secondary-500 to-accent-500" />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Col 1: Brand & Social */}
          <div className="space-y-4">
            <BrandLink size="size-9" />
            <p className="text-xs font-semibold uppercase tracking-wider text-accent-400">
              {t('brand.tagline')}
            </p>
            <p className="text-sm leading-relaxed text-fg-muted">
              {t('brand.audience')}
            </p>

            {/* Social Links */}
            {(social.facebook_page || social.youtube) && (
              <div className="flex items-center gap-3 pt-2">
                {social.facebook_page && (
                  <a
                    href={social.facebook_page}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex size-9 items-center justify-center rounded-lg border border-line-strong bg-surface-2 text-fg hover:border-secondary-400 hover:text-secondary-400 transition-colors"
                    aria-label="ফেসবুক পেজ"
                  >
                    <svg className="size-4 fill-current" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  </a>
                )}
                {social.youtube && (
                  <a
                    href={social.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex size-9 items-center justify-center rounded-lg border border-line-strong bg-surface-2 text-fg hover:border-danger hover:text-danger transition-colors"
                    aria-label="ইউটিউব চ্যানেল"
                  >
                    <svg className="size-4 fill-current" viewBox="0 0 24 24">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h4 className="font-display text-base font-bold text-fg">
              {t('footer.quickLinks')}
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/courses" className="hover:text-primary-400 transition-colors">
                  {t('nav.allCourses')}
                </Link>
              </li>
              <li>
                <Link to="/courses?free=1" className="hover:text-primary-400 transition-colors">
                  {t('nav.freeClasses')}
                </Link>
              </li>
              <li>
                <Link to="/my-courses" className="hover:text-primary-400 transition-colors">
                  {t('nav.myCourses')}
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-primary-400 transition-colors">
                  {t('auth.submit')}
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-primary-400 transition-colors">
                  {t('auth.signupLink')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Categories */}
          <div>
            <h4 className="font-display text-base font-bold text-fg">
              {t('footer.categories')}
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.map((category) => (
                <li key={category.id}>
                  <Link
                    to={`/courses?category=${category.slug}`}
                    className="hover:text-primary-400 transition-colors"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
              {categories.length === 0 && (
                <li className="text-fg-muted">{t('common.loading')}</li>
              )}
            </ul>
          </div>

          {/* Col 4: Contact & Payments */}
          <div className="space-y-4">
            <h4 className="font-display text-base font-bold text-fg">
              {t('footer.contact')}
            </h4>
            <ul className="space-y-2.5 text-sm">
              {contact.email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 size-4 shrink-0 text-secondary-400" aria-hidden="true" />
                  <a href={`mailto:${contact.email}`} className="hover:text-primary-400 transition-colors">
                    {contact.email}
                  </a>
                </li>
              )}
              {contact.phone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 size-4 shrink-0 text-secondary-400" aria-hidden="true" />
                  <a href={`tel:${contact.phone}`} className="hover:text-primary-400 transition-colors">
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.address && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-secondary-400" aria-hidden="true" />
                  <span>{contact.address}</span>
                </li>
              )}
            </ul>

            {/* Payment Method Badges */}
            {paymentMethods.length > 0 && (
              <div className="pt-2">
                <span className="text-xs text-fg-muted block mb-2">
                  {t('footer.paymentMethods')}:
                </span>
                <div className="flex flex-wrap gap-2">
                  {paymentMethods.map((method) => (
                    <span
                      key={method.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2.5 py-1 text-xs font-semibold text-fg"
                    >
                      {method.logo_url && (
                        <img src={method.logo_url} alt="" className="size-4 object-contain" />
                      )}
                      <span>{method.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-line/60 pt-6 text-xs text-fg-muted sm:flex-row">
          <p>{t('footer.rights')}</p>
          <div className="flex gap-4">
            <Link to="/privacy" className="hover:text-fg transition-colors">
              {t('footer.privacy')}
            </Link>
            <span>·</span>
            <Link to="/terms" className="hover:text-fg transition-colors">
              {t('footer.terms')}
            </Link>
            <span>·</span>
            <Link to="/refund" className="hover:text-fg transition-colors">
              {t('footer.refund')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
