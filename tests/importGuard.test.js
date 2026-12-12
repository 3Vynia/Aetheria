import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { G, state, newHero } from './helpers.js'
import { decodeAny } from '../src/game/transfer.js'
import { tidyImported } from '../src/game/importGuard.js'

const DIR = new URL('./fixtures/saves/', import.meta.url)
const copy = v => JSON.parse(JSON.stringify(v))

function base() {
  newHero('Plain')
  G.save()
  return copy(state)
}
// Through the same door a file uses, and into the game
async function bring(save) {
  const s = await decodeAny(JSON.stringify({ game: 'aetheria', save }))
  G.loadSave(s)
  return s
}

describe('what an imported save may hold', () => {
  it('leaves real saves of every version exactly as they were', () => {
    const files = readdirSync(DIR).filter(f => f.endsWith('.json'))
    expect(files.length).toBeGreaterThan(10)
    for (const f of files) {
      const raw = JSON.parse(readFileSync(new URL(f, DIR), 'utf8'))
      const save = raw.save || raw
      expect(tidyImported(copy(save)), f).toEqual(save)
    }
    const now = base()
    expect(tidyImported(copy(now))).toEqual(now)
  })

  it('keeps good companions and mends the names of broken ones', async () => {
    const s = base()
    const good = { id: 'guardian', role: 'guardian', name: 'Miranora', she: true, lvl: 3, xp: 5, hurtUntil: 0 }
    s.company = { members: [good, null, 'x', { ...good, id: 'cleric', role: 'cleric', name: { a: 1 } }, { ...good, id: 'ranger', role: 'ranger', name: 'B'.repeat(90) }], party: ['guardian', 7] }
    const out = await bring(s)
    expect(out.company.members).toHaveLength(3)
    expect(out.company.members[0]).toEqual(good)
    for (const m of out.company.members) { expect(typeof m.name).toBe('string'); expect(m.name.length).toBeGreaterThan(0); expect(m.name.length).toBeLessThanOrEqual(24) }
    expect(out.company.party).toEqual(['guardian'])
  })

  it('keeps pet nicknames as short plain text', async () => {
    const s = base()
    s.companions.care = { rock_golem: { lvl: 2, xp: 0, bond: 0, full: 50, at: 1, patAt: 0, nick: ['x'], time: 0 }, beaver: 'broken', heron: { lvl: 1, xp: 0, bond: 0, full: 50, at: 1, patAt: 0, nick: 'N'.repeat(99), time: 0 } }
    const out = await bring(s)
    expect(out.companions.care.rock_golem.nick).toBe('')
    expect(out.companions.care.beaver).toBeUndefined()
    expect(out.companions.care.heron.nick).toHaveLength(20)
  })

  it('drops diary entries that are not entries and keeps the rest', async () => {
    const s = base()
    const ok = { t: 5, icon: 'trophy', key: 'log.levelUp', params: { skill: '@skill:mining', level: 3 } }
    s.log = [ok, null, 'text', { t: 1, icon: 'x', key: { a: 1 }, params: {} }, { t: 1, icon: 'x', key: 'log.levelUp', params: { skill: { deep: 1 }, level: 2 } }]
    const out = await bring(s)
    expect(out.log[0]).toEqual(ok)
    expect(out.log).toHaveLength(2)
    expect(out.log[1].params).toEqual({ level: 2 })
  })

  it('rolls new story names for the ones that are not names', async () => {
    const s = base()
    s.journal.names = { ...s.journal.names, king: '<b>x</b>', smith: 42, priest: 'Rosanor' }
    await bring(s)
    expect(state.journal.names.king).toMatch(/^\p{L}+$/u)
    expect(state.journal.names.smith).toMatch(/^\p{L}+$/u)
    expect(state.journal.names.priest).toBe('Rosanor')
  })

  it('starts a part afresh when it is not even the right shape', async () => {
    for (const part of ['company', 'companions', 'journal', 'guilds', 'tavern']) {
      for (const bad of ['x', null, [], 4]) {
        await expect(bring({ ...base(), [part]: bad }), `${part}: ${JSON.stringify(bad)}`).resolves.toBeTruthy()
      }
    }
  })
})
