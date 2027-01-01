import { lazy, Suspense } from 'react'
import { useI18n } from '../../i18n/I18nProvider'
import { useReveal } from '../../hooks/useReveal'
import { decor, LazyViz } from '../originkit/LazyViz'
import { useTheme } from '../../theme/ThemeProvider'

const ReactiveLines = lazy(() => decor(import('../originkit/ReactiveLines')))

/* Composition: a strip, not a section. One sentence on who he is, with the
   result that backs it, between the first screen and the projects it leads to.
   It has no visible title, so the landmark is named for screen readers. */
export function About() {
  const { t } = useI18n()
  const ref = useReveal<HTMLDivElement>()
  const { theme } = useTheme()
  const light = theme === 'light'

  return (
    <section className="section about" id="about" aria-label={t.nav.about}>
      <div className="about__bg" aria-hidden="true">
        <LazyViz reducedFallback={<div className="lineflow" style={{ position: 'absolute', inset: 0 }} />}>
          <Suspense fallback={null}>
            <ReactiveLines
              key={theme}
              backgroundColor={light ? 'transparent' : '#0A0C10'}
              lineColor={light ? 'rgba(0, 121, 191, 0.42)' : 'rgba(87, 224, 216, 0.6)'}
              lineWidth={1}
              minLines={6}
              maxLines={30}
              fade
              fadeIntensity={12}
            />
          </Suspense>
        </LazyViz>
      </div>

      <div className="container" ref={ref}>
        <p className="about__text" data-reveal-item>
          {t.about.text.map((seg, i) => (seg.accent ? <strong key={i}>{seg.t}</strong> : seg.t))}
        </p>
      </div>
    </section>
  )
}
