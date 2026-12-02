/*
  v-tooltip: the hints of the game, without PrimeVue. One bubble serves every element: it appears while the
  pointer or focus is on an element and follows that element's latest value while it shows.
  The value is a text; or { value, escape, class, disabled } (rich hints from src/ui/tips.js pass escaped HTML
  with `escape: false`); or a function returning either, worked out only when the hint is about to show —
  item cards are costly to build and most are never hovered.
  The modifier (.top, .bottom, .left, .right) picks the side; a hint that does not fit there moves to where it fits.
  The bubble keeps PrimeVue's class names (p-tooltip, p-tooltip-text) so its look in main.css still applies.
*/
const GAP = 8
let bubble = null, text = null, owner = null

const valueOf = el => { const v = el.$_tip?.value; return typeof v === 'function' ? v() : v }
const textOf = v => (typeof v === 'string' ? v : v && typeof v === 'object' ? v.value : '') || ''
const sideOf = el => ['top', 'bottom', 'left', 'right'].find(s => el.$_tip?.modifiers?.[s]) || 'right'
// A wrapped input (a field with an icon) takes the hint on its input
const target = el => (el.classList?.contains('p-inputwrapper') && el.querySelector('input')) || el

function ensureBubble() {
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
function fill(el) {
  const v = valueOf(el)
  const t = textOf(v)
  if (!t.trim() || (v && typeof v === 'object' && v.disabled)) return false
  ensureBubble()
  bubble.className = 'p-tooltip p-component' + (v && typeof v === 'object' && v.class ? ' ' + v.class : '')
  if (v && typeof v === 'object' && v.escape === false) text.innerHTML = t
  else text.textContent = t
  return true
}
// Places the bubble on the chosen side of the element, or wherever it fits in the window
function place(el) {
  const h = el.getBoundingClientRect(), b = bubble.getBoundingClientRect(), vw = innerWidth, vh = innerHeight
  const spots = {
    top: [h.left + h.width / 2 - b.width / 2, h.top - GAP - b.height],
    bottom: [h.left + h.width / 2 - b.width / 2, h.bottom + GAP],
    left: [h.left - GAP - b.width, h.top + h.height / 2 - b.height / 2],
    right: [h.right + GAP, h.top + h.height / 2 - b.height / 2],
  }
  const fits = ([x, y]) => x >= 4 && y >= 4 && x + b.width <= vw - 4 && y + b.height <= vh - 4
  const want = sideOf(el)
  const order = [want, { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[want], 'top', 'bottom', 'right', 'left']
  const side = order.find(s => fits(spots[s])) || want
  let [x, y] = spots[side]
  x = Math.max(4, Math.min(vw - b.width - 4, x))
  y = Math.max(4, Math.min(vh - b.height - 4, y))
  bubble.classList.add('p-tooltip-' + side)
  bubble.style.left = x + scrollX + 'px'
  bubble.style.top = y + scrollY + 'px'
}
function show(el) {
  if (!fill(el)) return hide()
  owner = el
  if (!bubble.isConnected) document.body.appendChild(bubble)
  bubble.style.left = '-9999px'
  place(el)
  target(el).setAttribute('aria-describedby', 'a-tooltip')
}
function hide() {
  if (owner) target(owner).removeAttribute('aria-describedby')
  owner = null
  bubble?.remove()
}

function bind(el) {
  const t = target(el)
  el.$_tipOn = e => {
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
function unbind(el) {
  const t = target(el)
  t.removeEventListener('mouseenter', el.$_tipOn)
  t.removeEventListener('focus', el.$_tipOn)
  t.removeEventListener('mouseleave', el.$_tipOff)
  t.removeEventListener('blur', el.$_tipOff)
  t.removeEventListener('pointerdown', el.$_tipOff)
  if (owner === el) hide()
}
// Scrolling moves the element away from its hint: the hint goes
if (typeof window !== 'undefined') window.addEventListener('scroll', () => hide(), true)

export default {
  mounted(el, binding) { el.$_tip = { value: binding.value, modifiers: binding.modifiers }; bind(el) },
  updated(el, binding) {
    el.$_tip = { value: binding.value, modifiers: binding.modifiers }
    // A hint on screen follows its element's latest value
    if (owner === el) { if (fill(el)) place(el); else hide() }
  },
  beforeUnmount(el) { unbind(el) },
}
