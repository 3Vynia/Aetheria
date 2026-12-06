/*
  The spot of light that follows the pointer over glass panels: tells the panel under the pointer where it is, as
  --mx and --my, and motion.css draws the light there. One listener for the whole page, at most once a frame.
*/
const GLASS = '.panel, .card, .banner, .group-head, .guild, .member'

export function installSpotlight(): void {
  if (typeof window === 'undefined' || !window.matchMedia('(hover: hover)').matches) return
  let frame = 0
  let last: PointerEvent | null = null
  const paint = () => {
    frame = 0
    const e = last
    if (!e) return
    const el = (e.target as Element | null)?.closest?.(GLASS) as HTMLElement | null
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${e.clientX - r.left}px`)
    el.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  document.addEventListener('pointermove', e => {
    last = e
    if (!frame) frame = requestAnimationFrame(paint)
  }, { passive: true })
}
