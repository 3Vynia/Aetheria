/*
  v-tooltip: the hints of the game, without PrimeVue. One bubble serves every element: it appears while the
  pointer or focus is on an element and follows that element's latest value while it shows.
  The value is a text; or { value, escape, class, disabled } (rich hints from src/ui/tips.js pass escaped HTML
  with `escape: false`); or a function returning either, worked out only when the hint is about to show —
  item cards are costly to build and most are never hovered.
  The modifier (.top, .bottom, .left, .right) picks the side; a hint that does not fit there moves to where it fits.
  The bubble keeps PrimeVue's class names (p-tooltip, p-tooltip-text) so its look in main.css still applies.
*/
import type { Directive, DirectiveBinding } from 'vue'

type TipObject = { value?: string, escape?: boolean, class?: string, disabled?: boolean }
type TipValue = string | TipObject | null | undefined | false
export type TipInput = TipValue | (() => TipValue)
type Side = 'top' | 'bottom' | 'left' | 'right'
type TipEl = HTMLElement & { $_tip?: { value: TipInput, modifiers: Partial<Record<string, boolean>> }, $_tipOn?: (e?: Event) => void, $_tipOff?: () => void }

const GAP = 8
let bubble: HTMLDivElement | null = null, text: HTMLDivElement | null = null, owner: TipEl | null = null

const valueOf = (el: TipEl): TipValue => { const v = el.$_tip?.value; return typeof v === 'function' ? v() : v }
const textOf = (v: TipValue): string => (typeof v === 'string' ? v : v && typeof v === 'object' ? v.value : '') || ''
const SIDES: Side[] = ['top', 'bottom', 'left', 'right']
const sideOf = (el: TipEl): Side => SIDES.find(s => el.$_tip?.modifiers?.[s]) || 'right'
// A wrapped input (a field with an icon) takes the hint on its input
const target = (el: TipEl): HTMLElement => (el.classList?.contains('p-inputwrapper') && el.querySelector('input')) || el

function ensureBubble(): void {
  if (bubble) return
  bubble = document.createElement('div')
  bubble.className = 'p-tooltip p-component'
  bubble.setAttribute('role', 'tooltip')
  bubble.id = 'a-tooltip'
  text = document.createElement('div')
  text.className = 'p-tooltip-text'
  bubble.appendChild(text)
}
// Fills the bubble from the element's value; false when there is nothing to show
function fill(el: TipEl): boolean {
  const v = valueOf(el)
  const t = textOf(v)
  if (!t.trim() || (v && typeof v === 'object' && v.disabled)) return false
  ensureBubble()
  bubble!.className = 'p-tooltip p-component' + (v && typeof v === 'object' && v.class ? ' ' + v.class : '')
  if (v && typeof v === 'object' && v.escape === false) text!.innerHTML = t
  else text!.textContent = t
  return true
}
// Places the bubble on the chosen side of the element, or wherever it fits in the window
function place(el: TipEl): void {
  if (!bubble) return
  const h = el.getBoundingClientRect(), b = bubble.getBoundingClientRect(), vw = innerWidth, vh = innerHeight
  const spots: Record<Side, [number, number]> = {
    top: [h.left + h.width / 2 - b.width / 2, h.top - GAP - b.height],
    bottom: [h.left + h.width / 2 - b.width / 2, h.bottom + GAP],
    left: [h.left - GAP - b.width, h.top + h.height / 2 - b.height / 2],
    right: [h.right + GAP, h.top + h.height / 2 - b.height / 2],
  }
  const fits = ([x, y]: [number, number]) => x >= 4 && y >= 4 && x + b.width <= vw - 4 && y + b.height <= vh - 4
  const want = sideOf(el)
  const opposite: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }
  const order: Side[] = [want, opposite[want], 'top', 'bottom', 'right', 'left']
  const side = order.find(s => fits(spots[s])) || want
  let [x, y] = spots[side]
  x = Math.max(4, Math.min(vw - b.width - 4, x))
  y = Math.max(4, Math.min(vh - b.height - 4, y))
  bubble.classList.add('p-tooltip-' + side)
  // Where the point of the bubble goes, so it still aims at the element when the bubble was pushed inside the window
  bubble.style.setProperty('--tip-at', side === 'top' || side === 'bottom'
    ? Math.max(14, Math.min(b.width - 14, h.left + h.width / 2 - x)) + 'px'
    : Math.max(12, Math.min(b.height - 12, h.top + h.height / 2 - y)) + 'px')
  bubble.style.left = x + scrollX + 'px'
  bubble.style.top = y + scrollY + 'px'
}
function show(el: TipEl): void {
  if (!fill(el) || !bubble) { hide(); return }
  owner = el
  if (!bubble.isConnected) document.body.appendChild(bubble)
  bubble.style.left = '-9999px'
  place(el)
  target(el).setAttribute('aria-describedby', 'a-tooltip')
}
function hide(): void {
  if (owner) target(owner).removeAttribute('aria-describedby')
  owner = null
  bubble?.remove()
}

function bind(el: TipEl): void {
  const t = target(el)
  el.$_tipOn = (e?: Event) => {
    // Focus from a click is not a reason to show the hint again over what the click opened: only keyboard focus is
    if (e?.type === 'focus' && !target(el).matches?.(':focus-visible')) return
    show(el)
  }
  el.$_tipOff = () => { if (owner === el) hide() }
  t.addEventListener('mouseenter', el.$_tipOn)
  t.addEventListener('focus', el.$_tipOn)
  t.addEventListener('mouseleave', el.$_tipOff)
  t.addEventListener('blur', el.$_tipOff)
  t.addEventListener('pointerdown', el.$_tipOff)
}
function unbind(el: TipEl): void {
  const t = target(el)
  if (!el.$_tipOn || !el.$_tipOff) return
  t.removeEventListener('mouseenter', el.$_tipOn)
  t.removeEventListener('focus', el.$_tipOn)
  t.removeEventListener('mouseleave', el.$_tipOff)
  t.removeEventListener('blur', el.$_tipOff)
  t.removeEventListener('pointerdown', el.$_tipOff)
  if (owner === el) hide()
}
// Scrolling moves the element away from its hint: the hint goes
if (typeof window !== 'undefined') window.addEventListener('scroll', () => hide(), true)

const tooltip: Directive<TipEl, TipInput> = {
  mounted(el, binding: DirectiveBinding<TipInput>) { el.$_tip = { value: binding.value, modifiers: binding.modifiers }; bind(el) },
  updated(el, binding: DirectiveBinding<TipInput>) {
    el.$_tip = { value: binding.value, modifiers: binding.modifiers }
    // A hint on screen follows its element's latest value
    if (owner === el) { if (fill(el)) place(el); else hide() }
  },
  beforeUnmount(el) { unbind(el) },
}
export default tooltip
