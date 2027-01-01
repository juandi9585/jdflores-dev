import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider'
import { useReveal } from '../../hooks/useReveal'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useWideViewport } from '../../hooks/useMediaQuery'
import type { Project } from '../../i18n/content'
import { ArrowLeft, ArrowRight, ArrowUpRight, Close, Expand } from '../ui/Icon'

/* Composition: the reel. One carousel at every size: the active frame in the
   middle, its neighbours receding at both sides, its caption below. On a desktop
   a leader (title, sentence, counter, transport) stands beside it; on a phone it
   becomes a title-and-counter row, with the transport under the thumb.

   It is a closed ring that scrolls natively. The track is LAPS turns of empty
   pages to snap to, and it opens in the middle one; every project is drawn on
   whichever lap puts it nearest the active page. A project changes lap half a ring
   away, out of sight, so no video is cloned and the scroll position never jumps.

   Video: only the active frame plays, and only while the section is on screen;
   the others rest on their poster. Two videos decoding at once halved the frame
   rate on a desktop GPU (60 → 30 fps), so this is a measured limit, not taste.
   A video's source is attached when its frame is within one item of the
   active one, never before.
   The poster is a plain <img> under the video, so a missing mp4 leaves the
   poster and a missing poster leaves a neutral frame, never a broken icon. */

const BASE = import.meta.env.BASE_URL
const media = (slug: string, ext: 'mp4' | 'jpg') => `${BASE}projects/${slug}.${ext}`

/* Android's in-app browsers (LinkedIn, the Claude app...) cover a video that has not played
   yet with a grey play icon of their own, unless it has a poster. Only there: elsewhere a
   poster would hide the first frame, which a neighbour shows so it does not jump on arrival. */
const IN_APP = /; wv\)/.test(navigator.userAgent)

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

/* ponytail: a long ring, not an endless one. It opens with 20 whole turns either way;
   if anyone ever gets to the end, jump back a whole number of turns while it rests. */
const LAPS = 40
/** measured on a page, not on the track: a fraction of a pixel adds up over the laps */
const pageWidth = (tr: HTMLElement) => tr.querySelector('.reel__page')!.getBoundingClientRect().width

/* The neighbours stand beside the active frame. Each page of the carousel still
   scrolls as usual; only its frame is drawn nearer. The browser itself ties the
   frames to the scroll (ScrollTimeline), and only the few that can be seen: nothing
   here runs per frame. Moving them from a scroll event lands a frame late and the
   cards shake; that path is only the fallback. */
function fanOut(tr: HTMLElement, wide: boolean) {
  const w = pageWidth(tr)
  const frames = [...tr.querySelectorAll<HTMLElement>('.reel__frame')]
  const widths = frames.map((f) => f.offsetWidth)
  const n = frames.length
  const last = n * LAPS - 1
  const reach = wide ? 2 : 1
  const step = Math.min(w * 0.36, 260)
  const size = (far: number) => 1 - Math.min(far, reach) * 0.14
  const width = (i: number) => widths[((i % n) + n) % n]

  /** how far from the middle a frame stands when it is `near` pages away */
  const offset = (i: number, near: number) => {
    const far = Math.abs(near)
    const side = Math.sign(near)
    if (wide) {
      // room for every card: one gap apart, so they never cross
      const stop = (pages: number) => {
        let x = 0
        for (let k = 0; k < pages; k++) {
          const inner = width(i - side * (pages - k)) * size(k)
          const outer = width(i - side * (pages - k - 1)) * size(k + 1)
          x += (inner + outer) / 2 + 24
        }
        return x
      }
      const k = Math.floor(far)
      return side * (stop(k) + (stop(k + 1) - stop(k)) * (far - k))
    }
    // a phone tucks them behind; halfway, where they trade places, the two cards stand just clear of each other
    const k = Math.min(1, far)
    const part = Math.max(0, ((width(i) + width(i - side)) * 0.465 + 8 - step) / 2) * 4 * k * (1 - k)
    return near * step + side * part
  }
  const pose = (i: number, near: number) => {
    const far = Math.abs(near)
    return {
      transform: `translateX(${offset(i, near) - near * w}px) scale(${size(far)})`,
      opacity: Math.max(0, Math.min(1, 1 + 2 * (reach - far))), // gone half a page past the last one that shows
    }
  }

  const Timeline = (window as unknown as { ScrollTimeline?: new (o: object) => AnimationTimeline }).ScrollTimeline
  const timeline = Timeline && new Timeline({ source: tr, axis: 'x' })
  const runs: ({ page: number; a: Animation } | undefined)[] = []
  let pages: number[] = []
  const place = () => {
    const at = tr.scrollLeft / w
    frames.forEach((f, i) => Object.assign(f.style, pose(i, pages[i] - at)))
  }
  if (!timeline) tr.addEventListener('scroll', place, { passive: true })
  return {
    /** the active page changed: keep only the frames that can show before it changes again */
    near(at: number) {
      pages = frames.map((_, i) => at + ring(i, at, n))
      if (!timeline) return place()
      frames.forEach((f, i) => {
        const page = pages[i]
        const on = Math.abs(page - at) <= reach
        if (on && runs[i]?.page === page) return
        runs[i]?.a.cancel()
        runs[i] = undefined
        if (!on) return
        // from one end of its visible stretch to the other, held still over the rest of the track
        const keys: Keyframe[] = []
        for (let s = -10 * (reach + 1); s <= 10 * (reach + 1); s++) {
          const offset = (page + s / 10) / last
          if (offset >= 0 && offset <= 1) keys.push({ ...pose(i, -s / 10), offset })
        }
        if (keys[0].offset) keys.unshift({ ...keys[0], offset: 0 })
        if (keys[keys.length - 1].offset !== 1) keys.push({ ...keys[keys.length - 1], offset: 1 })
        runs[i] = { page, a: f.animate(keys, { timeline, fill: 'both' }) }
      })
    },
    stop() {
      tr.removeEventListener('scroll', place)
      runs.forEach((r) => r?.a.cancel())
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
            poster={IN_APP ? media(p.clip || p.slug, 'jpg') : undefined}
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

  // the page the track rests on, counted over every lap; the project is its place on the ring
  const [at, setAt] = useState((n * LAPS) / 2)
  const active = at % n
  const [onScreen, setOnScreen] = useState(false)
  const [zoomed, setZoomed] = useState<number | null>(null)
  const [everZoomed, setEverZoomed] = useState(false)

  const linksOf = (p: Project): Link[] => {
    const out: Link[] = []
    if (p.live) out.push({ href: p.live, label: p.demo ? pr.demo : pr.open, kind: 'live' })
    if (p.code) out.push({ href: p.code, label: pr.code, kind: 'code' })
    return out
  }

  // every project is one page: crossing half of one is what changes the active page
  useEffect(() => {
    const tr = track.current
    if (!tr) return
    const io = new IntersectionObserver(() => setAt(Math.round(tr.scrollLeft / pageWidth(tr))), {
      root: tr,
      threshold: 0.5,
    })
    tr.querySelectorAll('.reel__item').forEach((c) => io.observe(c))
    return () => io.disconnect()
  }, [])

  // on a phone the bubbles and the code rain hold still during a swipe and leave it the whole frame
  useEffect(() => {
    const tr = track.current
    if (!tr || wide) return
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
      tr.removeEventListener('scroll', onScroll)
      clearTimeout(idle)
      rest()
    }
  }, [wide])

  const fan = useRef<ReturnType<typeof fanOut> | null>(null)
  const atNow = useRef(at)
  atNow.current = at
  useLayoutEffect(() => {
    const tr = track.current
    if (!tr) return
    const build = () => {
      fan.current?.stop()
      // a page changed width, so the same page is somewhere else
      tr.scrollLeft = atNow.current * pageWidth(tr)
      fan.current = fanOut(tr, wide)
      fan.current.near(atNow.current)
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
  useLayoutEffect(() => fan.current?.near(at), [at])

  // is the reel on screen at all (against the viewport, not the track)
  useEffect(() => {
    const tr = track.current
    if (!tr) return
    // entries can arrive batched (out, then in): only the last one is current
    const io = new IntersectionObserver((es) => setOnScreen(es[es.length - 1].isIntersecting), { threshold: 0.25 })
    io.observe(tr)
    return () => io.disconnect()
  }, [wide])

  const go = (page: number) => {
    const tr = track.current
    tr?.scrollTo({ left: page * pageWidth(tr), behavior: reduced ? 'auto' : 'smooth' })
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      go(at + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      go(at - 1)
    }
  }

  const prevBtn = (
    <button type="button" className="reel__ctrl" onClick={() => go(at - 1)} aria-label={pr.prev}>
      <ArrowLeft />
    </button>
  )
  const nextBtn = (
    <button type="button" className="reel__ctrl" onClick={() => go(at + 1)} aria-label={pr.next}>
      <ArrowRight />
    </button>
  )

  const dots = (
    <div className="reel__dots" aria-hidden="true">
      {items.map((p, i) => (
        <span key={p.slug} data-on={i === active || undefined} />
      ))}
    </div>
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
                {dots}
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
            data-reveal-item
          >
            <div className="reel__strip" style={{ '--pages': n * LAPS } as React.CSSProperties}>
            {Array.from({ length: n * LAPS }, (_, i) => (
              <i className="reel__page" key={i} style={{ gridColumn: i + 1 }} />
            ))}
            {items.map((p, i) => {
              const links = linksOf(p)
              const near = ring(i, at, n)
              const shownLinks = wide ? links : links.filter((l) => l !== links[0])
              return (
                <article
                  className="reel__item"
                  key={p.slug}
                  data-frame={p.frame}
                  data-active={i === active || undefined}
                  /* too far from the active one: faded out, and not there to be tapped */
                  data-far={Math.abs(near) > (wide ? 2 : 1) || undefined}
                  style={{ translate: `${(at + near) * 100}%`, zIndex: n - Math.abs(near) }}
                >
                  <Frame
                    key={p.clip} /* a language switch swaps the clip: start again from its poster */
                    p={p}
                    load={Math.abs(near) <= 1 || i === zoomed}
                    preload={onScreen && !reduced}
                    /* under reduced motion nothing plays until the visitor enlarges it */
                    play={zoomed === null ? onScreen && !reduced && i === active : i === zoomed}
                    open={i === zoomed}
                    hint={!everZoomed && onScreen && i === active}
                    peek={i !== active}
                    reduced={reduced}
                    labels={pr}
                    onOpen={() => {
                      if (i !== active) return go(at + near)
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
              {dots}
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
