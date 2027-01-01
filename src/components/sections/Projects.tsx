import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider'
import { useReveal } from '../../hooks/useReveal'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useWideViewport } from '../../hooks/useMediaQuery'
import type { Project } from '../../i18n/content'
import { ArrowLeft, ArrowRight, ArrowUpRight, Close, Expand } from '../ui/Icon'

/* Composition: the reel. The section opens the way a film does, with a leader
   (title, one sentence, a counter and the transport) ahead of the frames. On a
   desktop the leader sits still while one horizontal track of frames runs off
   the right edge, the next one cut so it reads as more. On a phone the leader
   becomes a single title-and-counter row and the track becomes a carousel that
   still swipes, one slide per swipe, with the transport under the thumb.

   Video: only the active frame plays, and only while the section is on screen;
   the others rest on their poster. Two videos decoding at once halved the frame
   rate on a desktop GPU (60 → 30 fps), so this is a measured limit, not taste.
   A video's source is attached when its frame is within one item of the
   active one, never before.
   The poster is a plain <img> under the video, so a missing mp4 leaves the
   poster and a missing poster leaves a neutral frame, never a broken icon. */

const BASE = import.meta.env.BASE_URL
const media = (slug: string, ext: 'mp4' | 'jpg') => `${BASE}projects/${slug}.${ext}`

type Link = { href: string; label: string; kind: 'live' | 'code' }

/** Where the small frame sits, as seen from the enlarged clip: what the flight starts from and lands on. */
function poseOf(frame: HTMLElement, clip: HTMLElement): Keyframe {
  const f = frame.getBoundingClientRect()
  const c = clip.getBoundingClientRect()
  const scale = frame.clientWidth / clip.offsetWidth
  return {
    translate: `${f.left + f.width / 2 - c.left - c.width / 2}px ${f.top + f.height / 2 - c.top - c.height / 2}px`,
    rotate: '0deg',
    scale: String(scale),
    borderRadius: `${parseFloat(getComputedStyle(frame).borderTopLeftRadius) / scale}px`,
  }
}
const restOf = (clip: HTMLElement): Keyframe => {
  const s = getComputedStyle(clip)
  return { translate: '0px 0px', rotate: s.rotate === 'none' ? '0deg' : s.rotate, scale: '1', borderRadius: s.borderRadius }
}
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'

/** pages between two frames on the closed ring: the first has the last one at its left */
const ring = (i: number, at: number, n: number) => i - at - n * Math.round((i - at) / n)

/* On a phone the neighbours stand behind the active frame, at both sides. Each
   page of the carousel still scrolls as usual; only its frame is drawn nearer.
   The browser itself ties the frames to the scroll (ScrollTimeline), and only the
   few that can be seen: nothing here runs per frame. Moving them from a scroll
   event lands a frame late and the cards shake; that path is only the fallback. */
function fanOut(tr: HTMLElement) {
  const w = tr.clientWidth
  const frames = [...tr.querySelectorAll<HTMLElement>('.reel__frame')]
  const widths = frames.map((f) => f.offsetWidth)
  const n = frames.length
  const step = Math.min(w * 0.36, 260)
  const pose = (i: number, at: number) => {
    const near = ring(i, at, n)
    const far = Math.abs(near)
    const k = Math.min(1, far)
    // halfway, where they trade places, the two cards stand just clear of each other
    const other = widths[(i + (near > 0 ? n - 1 : 1)) % n]
    const part = Math.max(0, ((widths[i] + other) * 0.465 + 8 - step) / 2) * 4 * k * (1 - k)
    return {
      transform: `translateX(${near * step + Math.sign(near) * part - (i - at) * w}px) scale(${1 - k * 0.14})`,
      opacity: Math.max(0, Math.min(1, 3 - 2 * far)), // one neighbour per side: gone at 1.5, when the active one changes
    }
  }

  const Timeline = (window as unknown as { ScrollTimeline?: new (o: object) => AnimationTimeline }).ScrollTimeline
  const timeline = Timeline && new Timeline({ source: tr, axis: 'x' })
  const runs: (Animation | undefined)[] = []
  const place = () => {
    const at = tr.scrollLeft / w
    frames.forEach((f, i) => Object.assign(f.style, pose(i, at)))
  }
  if (!timeline) {
    place()
    tr.addEventListener('scroll', place, { passive: true })
  }
  return {
    /** keep only the frames that can show before the active one changes again */
    near(active: number) {
      if (!timeline) return
      frames.forEach((f, i) => {
        const on = Math.abs(ring(i, active, n)) <= 1
        if (on === !!runs[i]) return
        runs[i]?.cancel()
        runs[i] = on
          ? f.animate(Array.from({ length: (n - 1) * 10 + 1 }, (_, s) => pose(i, s / 10)), { timeline, fill: 'both' })
          : undefined
      })
    },
    stop() {
      tr.removeEventListener('scroll', place)
      runs.forEach((r) => r?.cancel())
      frames.forEach((f) => f.removeAttribute('style'))
    },
  }
}

/* The dialog is always rendered: closed, it sits inside the frame as the small
   video; showModal() lifts that same element into the top layer, so the video
   enlarges without stopping or reloading. Escape, Android's back gesture, the
   focus trap and returning the focus all come from <dialog>. */
function Frame({
  p,
  load,
  preload,
  play,
  open,
  hint,
  peek,
  reduced,
  labels,
  onOpen,
  onClosed,
}: {
  p: Project
  load: boolean
  /** fetch it before its turn, so it arrives showing its first frame and not a still from later on */
  preload: boolean
  play: boolean
  open: boolean
  /** spell out what the corner button does, while nobody has used it */
  hint: boolean
  /** standing behind the active frame: a tap brings it forward instead of enlarging it */
  peek: boolean
  reduced: boolean
  labels: { expand: string; close: string }
  onOpen: () => void
  onClosed: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const dlg = useRef<HTMLDialogElement>(null)
  const clip = useRef<HTMLDivElement>(null)
  const vid = useRef<HTMLVideoElement>(null)
  const flight = useRef<Animation | null>(null)
  const [shown, setShown] = useState(false)
  const [posterOk, setPosterOk] = useState(true)
  const [told, setTold] = useState(false)
  const what = p.shows || p.name

  // the word unfolds once the card has settled, never during the swipe
  useEffect(() => {
    if (!hint) return
    const on = setTimeout(() => setTold(true), 1000)
    const off = setTimeout(() => setTold(false), 4000)
    return () => {
      clearTimeout(on)
      clearTimeout(off)
      setTold(false)
    }
  }, [hint])

  useEffect(() => {
    const v = vid.current
    if (!v || !load) return
    if (play) v.play().catch(() => {}) // refused or missing: the poster stays
    else v.pause()
  }, [play, load])

  useLayoutEffect(() => {
    const d = dlg.current
    if (!open || !d || d.open) return
    d.showModal()
    if (reduced || !box.current || !clip.current) return
    flight.current = clip.current.animate([poseOf(box.current, clip.current), restOf(clip.current)], {
      duration: 480,
      easing: EASE,
      fill: 'backwards',
    })
  }, [open, reduced])

  const shut = () => {
    const d = dlg.current
    if (!d?.open || d.dataset.closing !== undefined) return
    if (reduced || !box.current || !clip.current) return d.close()
    d.dataset.closing = ''
    const a = flight.current
    if (a?.playState === 'running') a.reverse() // closed halfway: fly back from where it is
    else
      flight.current = clip.current.animate([restOf(clip.current), poseOf(box.current, clip.current)], {
        duration: 340,
        easing: EASE,
        fill: 'forwards',
      })
    const done = () => d.close()
    flight.current?.finished.then(done, done)
  }

  return (
    <div className="reel__frame" data-frame={p.frame} ref={box}>
      <dialog
        ref={dlg}
        className="reel__screen"
        aria-label={what}
        aria-hidden={!open || undefined}
        onClick={shut}
        onKeyDown={(e) => e.stopPropagation()} /* the arrows move the reel, not what is over it */
        onCancel={(e) => {
          e.preventDefault()
          shut()
        }}
        onClose={() => {
          delete dlg.current?.dataset.closing
          flight.current?.cancel()
          flight.current = null
          onClosed()
        }}
      >
        <div className="reel__clip" ref={clip}>
          {posterOk && (
            <img
              className="reel__poster"
              src={media(p.clip || p.slug, 'jpg')}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setPosterOk(false)}
            />
          )}
          <video
            ref={vid}
            className="reel__video"
            data-shown={shown || undefined}
            src={load ? media(p.clip || p.slug, 'mp4') : undefined}
            muted
            playsInline
            loop
            preload={preload ? 'auto' : 'none'}
            aria-hidden="true"
            tabIndex={-1}
            onLoadedData={() => setShown(true)}
            onPlaying={() => setShown(true)}
          />
        </div>
        {open && (
          <button type="button" className="reel__close" aria-label={labels.close}>
            <Close />
          </button>
        )}
      </dialog>
      <button type="button" className="reel__zoom" aria-label={peek ? p.name : `${labels.expand}. ${what}`} aria-haspopup={peek ? undefined : 'dialog'} onClick={onOpen}>
        <span className="reel__badge" data-hint={told || undefined}>
          <span className="reel__badge-text">
            <span>{labels.expand}</span>
          </span>
          <Expand />
        </span>
      </button>
    </div>
  )
}

function ExtLink({ l }: { l: Link }) {
  return (
    <a className="reel__link" href={l.href} target="_blank" rel="noopener">
      {l.label}
      <ArrowUpRight className="reel__link-icon" />
    </a>
  )
}

export function Projects() {
  const { t } = useI18n()
  const pr = t.projects
  const items = pr.items
  const n = items.length
  const wide = useWideViewport()
  const reduced = useReducedMotion()
  const root = useReveal<HTMLDivElement>({ stagger: true })
  const track = useRef<HTMLDivElement>(null)

  const [active, setActive] = useState(0)
  const [onScreen, setOnScreen] = useState(false)
  const [zoomed, setZoomed] = useState<number | null>(null)
  const [everZoomed, setEverZoomed] = useState(false)

  const linksOf = (p: Project): Link[] => {
    const out: Link[] = []
    if (p.live) out.push({ href: p.live, label: p.demo ? pr.demo : pr.open, kind: 'live' })
    if (p.code) out.push({ href: p.code, label: pr.code, kind: 'code' })
    return out
  }

  // The most-visible item: the first one at least 60% in view, or the widest
  // overlap when none is. The ends are pinned so the last frame can be reached
  // even when the frame before it is already fully on screen.
  const measure = useCallback(() => {
    const tr = track.current
    if (!tr) return
    const cells = tr.querySelectorAll<HTMLElement>('.reel__item')
    const box = tr.getBoundingClientRect()
    let first = -1
    let best = 0
    let widest = 0
    cells.forEach((c, i) => {
      const r = c.getBoundingClientRect()
      const ratio = Math.max(0, Math.min(r.right, box.right) - Math.max(r.left, box.left)) / r.width
      if (first < 0 && ratio >= 0.6) first = i
      if (ratio > best) {
        best = ratio
        widest = i
      }
    })
    let next = first < 0 ? widest : first
    if (tr.scrollLeft <= 2) next = 0
    else if (tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 2) next = cells.length - 1
    setActive(next)
  }, [])

  useEffect(() => {
    const tr = track.current
    if (!tr || !wide) return
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        measure()
      })
    }
    measure()
    tr.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      tr.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [measure, wide])

  // on a phone every project is one page: the active one is whichever fills over half of it
  useEffect(() => {
    const tr = track.current
    if (!tr || wide) return
    const cells = [...tr.querySelectorAll('.reel__item')]
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.intersectionRatio >= 0.5 && setActive(cells.indexOf(e.target))),
      { root: tr, threshold: 0.5 },
    )
    cells.forEach((c) => io.observe(c))
    // the bubbles and the code rain hold still during a swipe and leave it the whole frame
    const root = document.documentElement
    let idle = 0
    const rest = () => root.removeAttribute('data-reel-moving')
    const onScroll = () => {
      if (!root.hasAttribute('data-reel-moving')) root.setAttribute('data-reel-moving', '')
      clearTimeout(idle)
      idle = window.setTimeout(rest, 150)
    }
    tr.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      io.disconnect()
      tr.removeEventListener('scroll', onScroll)
      clearTimeout(idle)
      rest()
    }
  }, [wide])

  const fan = useRef<ReturnType<typeof fanOut> | null>(null)
  const activeNow = useRef(active)
  activeNow.current = active
  useLayoutEffect(() => {
    const tr = track.current
    if (!tr || wide) return
    const build = () => {
      fan.current?.stop()
      fan.current = fanOut(tr)
      fan.current.near(activeNow.current)
    }
    build()
    // the observer sees real size changes, not the address bar sliding away
    let first = true
    const ro = new ResizeObserver(() => {
      if (first) first = false
      else build()
    })
    ro.observe(tr)
    return () => {
      ro.disconnect()
      fan.current?.stop()
      fan.current = null
    }
  }, [wide, items]) // items: a language switch mounts new frames
  useLayoutEffect(() => fan.current?.near(active), [active])

  // is the reel on screen at all (against the viewport, not the track)
  useEffect(() => {
    const tr = track.current
    if (!tr) return
    // entries can arrive batched (out, then in): only the last one is current
    const io = new IntersectionObserver((es) => setOnScreen(es[es.length - 1].isIntersecting), { threshold: 0.25 })
    io.observe(tr)
    return () => io.disconnect()
  }, [wide])

  const go = (i: number) => {
    const tr = track.current
    if (!tr) return
    const cell = tr.querySelectorAll<HTMLElement>('.reel__item')[Math.max(0, Math.min(n - 1, i))]
    if (!cell) return
    const pad = parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0
    tr.scrollTo({ left: cell.offsetLeft - pad, behavior: reduced ? 'auto' : 'smooth' })
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      go(active + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      go(active - 1)
    }
  }

  const prevBtn = (
    <button type="button" className="reel__ctrl" onClick={() => go(active - 1)} disabled={active <= 0} aria-label={pr.prev}>
      <ArrowLeft />
    </button>
  )
  const nextBtn = (
    <button type="button" className="reel__ctrl" onClick={() => go(active + 1)} disabled={active >= n - 1} aria-label={pr.next}>
      <ArrowRight />
    </button>
  )

  const cur = items[active] ?? items[0]
  const curLinks = linksOf(cur)
  const cta = curLinks[0]

  return (
    <section className="section projects" id="projects">
      <div className="container" ref={root}>
        <div className={`reel ${wide ? 'reel--wide' : 'reel--narrow'}`}>
          {wide ? (
            <div className="reel__leader">
              <div className="reel__lead-top" data-reveal-item>
                <h2 className="reel__title">{pr.title}</h2>
                <p className="reel__body">{pr.body}</p>
              </div>
              <div className="reel__transport" data-reveal-item>
                <div className="reel__progress" aria-hidden="true">
                  <span style={{ transform: `scaleX(${(active + 1) / n})` }} />
                </div>
                <div className="reel__row">
                  <p className="reel__count label tnum">
                    {active + 1} / {n}
                  </p>
                  <div className="reel__ctrls">
                    {prevBtn}
                    {nextBtn}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="reel__head" data-reveal-item>
                <h2 className="reel__title">{pr.title}</h2>
                <p className="reel__count label tnum">
                  {active + 1} {pr.of} {n}
                </p>
              </div>
            </>
          )}

          <div
            className="reel__track"
            ref={track}
            role="region"
            aria-label={pr.title}
            tabIndex={0}
            onKeyDown={onKey}
          >
            <div className="reel__strip" style={{ width: wide ? undefined : `${n * 100}%` }}>
            {items.map((p, i) => {
              const links = linksOf(p)
              const shownLinks = wide ? links : links.filter((l) => l !== links[0])
              return (
                <article
                  className="reel__item"
                  key={p.slug}
                  data-frame={p.frame}
                  data-active={i === active || undefined}
                  /* not beside the active one: faded out, and not there to be tapped */
                  data-far={(!wide && Math.abs(ring(i, active, n)) > 1) || undefined}
                  style={wide ? undefined : { zIndex: n - Math.abs(ring(i, active, n)) }}
                  data-reveal-item
                >
                  <Frame
                    key={p.clip} /* a language switch swaps the clip: start again from its poster */
                    p={p}
                    load={Math.abs(i - active) <= 1 || i === zoomed}
                    preload={!wide && onScreen && !reduced}
                    /* under reduced motion nothing plays until the visitor enlarges it */
                    play={zoomed === null ? onScreen && !reduced && i === active : i === zoomed}
                    open={i === zoomed}
                    hint={!everZoomed && onScreen && i === active}
                    peek={!wide && i !== active}
                    reduced={reduced}
                    labels={pr}
                    onOpen={() => {
                      if (!wide && i !== active) return go(i)
                      setZoomed(i)
                      setEverZoomed(true)
                    }}
                    onClosed={() => setZoomed(null)}
                  />
                  <div className="reel__cap">
                    <h3 className="reel__name">{p.name}</h3>
                    <p className="reel__line">{p.line}</p>
                    <p className="reel__stack label">{p.stack}</p>
                    {shownLinks.length > 0 && (
                      <p className="reel__links">
                        {shownLinks.map((l) => (
                          <ExtLink key={l.kind} l={l} />
                        ))}
                      </p>
                    )}
                  </div>
                </article>
              )
            })}
            </div>
          </div>

          {!wide && (
            <>
              <div className="reel__bar" data-reveal-item>
                {prevBtn}
                {cta ? (
                  <a className="btn btn--primary reel__cta" href={cta.href} target="_blank" rel="noopener">
                    <span>{cta.label}</span>
                    <ArrowUpRight className="btn__arrow" />
                  </a>
                ) : (
                  <span className="reel__cta" /> /* no link: an empty slot keeps the arrows at the ends */
                )}
                {nextBtn}
              </div>
              <div className="reel__dots" aria-hidden="true">
                {items.map((p, i) => (
                  <span key={p.slug} data-on={i === active || undefined} />
                ))}
              </div>
              {/* after the reel: the first screen is for the clip, its name and its line */}
              <p className="reel__body" data-reveal-item>
                {pr.body}
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
