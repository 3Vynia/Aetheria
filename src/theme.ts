import { ref } from 'vue'

/* ================= light / dark mode ================= */
// The choice is per device, not per save: it also applies to the title screen
const STORAGE_KEY = 'aetheria-theme'
export const THEMES = ['system', 'dark', 'light'] as const
export type Theme = typeof THEMES[number]
const BAR_COLOR: Record<'dark' | 'light', string> = { dark: '#0c0b14', light: '#f3ede1' }
const isTheme = (v: unknown): v is Theme => (THEMES as readonly unknown[]).includes(v)
const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null

function storedTheme(): Theme {
  try { const v = localStorage.getItem(STORAGE_KEY); return isTheme(v) ? v : 'system' } catch { return 'system' }
}
export const themePref = ref(storedTheme())

export const resolvedTheme = (): 'dark' | 'light' => (themePref.value === 'system' ? (media?.matches ? 'light' : 'dark') : themePref.value)

export function applyTheme(): void {
  const mode = resolvedTheme()
  const root = document.documentElement
  root.dataset.theme = mode
  root.classList.toggle('app-dark', mode === 'dark')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[mode])
}

export function setTheme(v: string): void {
  if (!isTheme(v)) return
  themePref.value = v
  try { localStorage.setItem(STORAGE_KEY, v) } catch { /* storage unavailable */ }
  applyTheme()
}

media?.addEventListener?.('change', () => { if (themePref.value === 'system') applyTheme() })

/* ================= the arcane look and its effects ================= */
// How much the arcane look blurs and moves, per device: full, reduced (no glass blur, the costly part without a
// graphics card, but everything still moves) or minimal (no blur and nothing moving). Phones and small machines start reduced
const FX_KEY = 'aetheria-fx'
export const FX_LEVELS = ['full', 'reduced', 'minimal'] as const
export type FxLevel = typeof FX_LEVELS[number]
const isFx = (v: unknown): v is FxLevel => (FX_LEVELS as readonly unknown[]).includes(v)
const lowEnd = () => (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || (navigator.hardwareConcurrency || 8) <= 4
// Set when the game itself lowered the effects on a device that could not keep up (see watchFx)
const FX_AUTO_KEY = 'aetheria-fx-auto'
const chosenFx = (): FxLevel | null => { try { const v = localStorage.getItem(FX_KEY); return isFx(v) ? v : null } catch { return null } }
function storedFx(): FxLevel {
  const v = chosenFx()
  if (v) return v
  // A device the game lowered by itself gets reduced (older versions stored minimal there)
  try { if (localStorage.getItem(FX_AUTO_KEY)) return 'reduced' } catch { /* storage unavailable */ }
  return lowEnd() ? 'reduced' : 'full'
}
export const fxPref = ref<FxLevel>(storedFx())
export function applyLook(): void {
  const b = document.body
  b.classList.add('arcane')
  FX_LEVELS.forEach(l => b.classList.toggle('fx-' + l, l === fxPref.value && l !== 'full'))
}
export function setFx(v: string): void {
  if (!isFx(v)) return
  fxPref.value = v
  try { localStorage.setItem(FX_KEY, v) } catch { /* storage unavailable */ }
  applyLook()
}

/* Frosted glass is cheap with a graphics card and very costly without one (common on Linux, and in browsers drawing
   in software). Until the player picks a level, the game counts its frames for a few seconds after it starts:
   when it cannot hold FX_MIN_FPS, the glass blur goes (reduced), the device is remembered and onLowered is called */
const FX_MIN_FPS = 40
export function watchFx(onLowered?: () => void): void {
  if (chosenFx() || fxPref.value !== 'full' || typeof requestAnimationFrame !== 'function') return
  setTimeout(() => {
    if (document.hidden) return
    let frames = 0, away = false
    const leave = () => { away = true }
    document.addEventListener('visibilitychange', leave, { once: true })
    const t0 = performance.now()
    const count = (now: number): void => {
      frames++
      if (now - t0 < 3000) { requestAnimationFrame(count); return }
      document.removeEventListener('visibilitychange', leave)
      const fps = frames / ((now - t0) / 1000)
      if (away || fps >= FX_MIN_FPS || chosenFx() || document.hidden) return
      fxPref.value = 'reduced'
      try { localStorage.setItem(FX_AUTO_KEY, 'reduced') } catch { /* storage unavailable */ }
      applyLook()
      onLowered?.()
    }
    requestAnimationFrame(count)
  }, 4000)
}
