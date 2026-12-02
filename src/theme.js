import { ref } from 'vue'

/* ================= light / dark mode ================= */
// The choice is per device, not per save: it also applies to the title screen
const STORAGE_KEY = 'aetheria-theme'
export const THEMES = ['system', 'dark', 'light']
const BAR_COLOR = { dark: '#0c0b14', light: '#f3ede1' }
const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null

function storedTheme() {
  try { const v = localStorage.getItem(STORAGE_KEY); return THEMES.includes(v) ? v : 'system' } catch { return 'system' }
}
export const themePref = ref(storedTheme())

export const resolvedTheme = () => (themePref.value === 'system' ? (media?.matches ? 'light' : 'dark') : themePref.value)

export function applyTheme() {
  const mode = resolvedTheme()
  const root = document.documentElement
  root.dataset.theme = mode
  root.classList.toggle('app-dark', mode === 'dark')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[mode])
}

export function setTheme(v) {
  if (!THEMES.includes(v)) return
  themePref.value = v
  try { localStorage.setItem(STORAGE_KEY, v) } catch { /* storage unavailable */ }
  applyTheme()
}

media?.addEventListener?.('change', () => { if (themePref.value === 'system') applyTheme() })

/* ================= the arcane look and its effects ================= */
// How much the arcane look moves and blurs, per device: full, reduced (nothing that moves all the time)
// or minimal (no blur either). Phones and small machines start reduced
const FX_KEY = 'aetheria-fx'
export const FX_LEVELS = ['full', 'reduced', 'minimal']
const lowEnd = () => (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || (navigator.hardwareConcurrency || 8) <= 4
function storedFx() {
  try { const v = localStorage.getItem(FX_KEY); if (FX_LEVELS.includes(v)) return v } catch { /* storage unavailable */ }
  return lowEnd() ? 'reduced' : 'full'
}
export const fxPref = ref(storedFx())
export function applyLook() {
  const b = document.body
  b.classList.add('arcane')
  FX_LEVELS.forEach(l => b.classList.toggle('fx-' + l, l === fxPref.value && l !== 'full'))
}
export function setFx(v) {
  if (!FX_LEVELS.includes(v)) return
  fxPref.value = v
  try { localStorage.setItem(FX_KEY, v) } catch { /* storage unavailable */ }
  applyLook()
}
