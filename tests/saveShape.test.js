import { describe, it, expect } from 'vitest'
import { G, state, newHero } from './helpers.js'
import { SAVE_KEYS } from '../src/types/save.ts'

// The save's shape is written down in src/types/save.ts: a fresh save must have exactly those keys,
// so a new system cannot take a name another one already uses without the list saying so
describe('the shape of a save', () => {
  it('matches the keys written down in its type', () => {
    newHero()
    G.ensureGuilds(); G.ensureHunt(); G.ensureAetherTree()
    const keys = Object.keys(JSON.parse(JSON.stringify(state))).sort()
    expect(keys).toEqual([...SAVE_KEYS].sort())
  })
})
