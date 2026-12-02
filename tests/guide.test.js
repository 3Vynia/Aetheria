import { describe, it, expect } from 'vitest'
import { G, state, newHero } from './helpers.js'

describe('the guide', () => {
  it('puts a hero doing nothing first, and points at what is ready', () => {
    newHero()
    G.openAllScreens()
    state.activity = null
    const list = G.whatNow()
    expect(list[0].key).toBe('idle')
    expect(list.map(i => i.rank)).toEqual([...list.map(i => i.rank)].sort((a, b) => a - b))
  })

  it('suggests on the screen the hero is on, even before it is discovered', () => {
    newHero()
    state.unlocks = { open: {}, seen: {} }
    expect(G.whatNow().some(i => i.to === '/slayer')).toBe(false)
    expect(G.whatNow('/slayer').some(i => i.key === 'slayerTask')).toBe(true)
  })
})
