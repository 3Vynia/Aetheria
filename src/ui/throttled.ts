import { effect, shallowRef, getCurrentScope, onScopeDispose, type ShallowRef } from 'vue'
import { G } from '../game/engine.js'

// Runners due together are refreshed in one go, so they share the engine's modifier cache
const due = new Map<number, Set<() => void>>()
function schedule(run: () => void, ms: number): void {
  let batch = due.get(ms)
  if (!batch) {
    due.set(ms, (batch = new Set()))
    const runs = batch
    setTimeout(() => { due.delete(ms); G.withCache(() => runs.forEach(r => r())) }, ms)
  }
  batch.add(run)
}

// A value worked out from the game state and refreshed at most once every `ms` after something it
// reads changes. For panels that read state the loop touches ten times a second (timers, HP, XP)
// but only need to look current to a person, so they are not rebuilt on every tick
export function throttled<T>(fn: () => T, ms = 1000): ShallowRef<T | undefined> {
  const value = shallowRef<T>()
  let stopped = false
  const run = () => { if (!stopped) runner() }
  const runner = effect(() => { value.value = G.withCache(fn) }, { scheduler: () => schedule(run, ms) })
  if (getCurrentScope()) onScopeDispose(() => { stopped = true; runner.effect.stop() })
  return value
}
