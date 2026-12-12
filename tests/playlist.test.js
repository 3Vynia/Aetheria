import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { G, state, newHero } from './helpers.js'
import { TRACKS } from '../src/game/data/tracks.js'
import { TRACK_IDS, REPEATS, createPlaylist, shuffleBag, songsFor, toggleFav } from '../src/game/playlist.js'

const set = (o = {}) => ({ musicFavs: [], musicFavsOnly: false, musicShuffle: false, musicRepeat: 'all', musicLast: null, ...o })
const [A, B, C] = TRACK_IDS
const LAST = TRACK_IDS[TRACK_IDS.length - 1]

describe('the songs', () => {
  it('are twenty, each with its file, title, length and key', () => {
    expect(TRACKS).toHaveLength(20)
    expect(new Set(TRACK_IDS).size).toBe(20)
    for (const s of TRACKS) {
      expect(existsSync(new URL(`../public/music/${s.id}.mp3`, import.meta.url)), s.id).toBe(true)
      expect(s.title).toBeTruthy()
      expect(s.secs).toBeGreaterThan(120)
      expect(s.key).toBeGreaterThanOrEqual(0)
      expect(s.key).toBeLessThan(12)
    }
  })
})

describe('the playlist', () => {
  it('plays in order and starts over at the end', () => {
    const p = createPlaylist(), st = set()
    expect(p.first(st)).toBe(A)
    expect(p.next(st, A, true)).toBe(B)
    expect(p.next(st, LAST, true)).toBe(A)
    expect(p.prev(st, B)).toBe(A)
    expect(p.prev(st, A)).toBe(LAST)
  })

  it('stays on a song only until the player asks for the next', () => {
    const p = createPlaylist(), st = set({ musicRepeat: 'one' })
    expect(p.next(st, A, true)).toBe(A)
    expect(p.next(st, A)).toBe(B)
  })

  it('stops after the last song without repeating, in order and in shuffle', () => {
    expect(createPlaylist().next(set({ musicRepeat: 'off' }), LAST, true)).toBe(null)
    expect(createPlaylist().next(set({ musicRepeat: 'off' }), LAST)).toBe(A)
    const p = createPlaylist(), st = set({ musicRepeat: 'off', musicShuffle: true })
    const heard = [p.first(st)]
    for (let id; (id = p.next(st, heard[heard.length - 1], true)) && heard.length < 99;) heard.push(id)
    expect(heard).toHaveLength(20)
    expect(new Set(heard).size).toBe(20)
    expect(TRACK_IDS).toContain(p.restart(st, heard[19]))
    expect(createPlaylist().restart(set({ musicRepeat: 'off' }), LAST)).toBe(A)
  })

  it('shuffles through every song before one comes back, never twice in a row', () => {
    let last = null
    for (let round = 0; round < 20; round++) {
      const bag = shuffleBag(TRACK_IDS, last)
      expect(new Set(bag).size).toBe(20)
      expect(bag[0]).not.toBe(last)
      last = bag[19]
    }
    const p = createPlaylist(), st = set({ musicShuffle: true })
    let cur = p.first(st)
    for (let i = 0; i < 100; i++) { const n = p.next(st, cur, true); expect(n).not.toBe(cur); cur = n }
  })

  it('announces the song that really comes next', () => {
    const p = createPlaylist(), st = set({ musicShuffle: true })
    let cur = p.first(st)
    for (let i = 0; i < 45; i++) { const said = p.peek(st, cur); cur = p.next(st, cur, true); expect(cur).toBe(said) }
  })

  it('goes back through what was heard in shuffle, and forward again', () => {
    const p = createPlaylist(), st = set({ musicShuffle: true })
    const a = p.first(st), b = p.next(st, a), c = p.next(st, b)
    expect(p.prev(st, c)).toBe(b)
    expect(p.next(st, b)).toBe(c)
  })

  it('plays only the favourites when asked, and everything while there are none', () => {
    const p = createPlaylist(), st = set({ musicFavsOnly: true })
    expect(songsFor(st)).toEqual(TRACK_IDS)
    toggleFav(st, C); toggleFav(st, A)
    expect(songsFor(st)).toEqual([A, C])
    expect(p.next(st, A, true)).toBe(C)
    expect(p.next(st, C, true)).toBe(A)
    expect(p.next(st, B, true)).toBe(A) // a song that is not one of them gives way
    st.musicShuffle = true
    for (let i = 0, cur = B; i < 10; i++) { cur = p.next(st, cur, true); expect([A, C]).toContain(cur) }
    toggleFav(st, C)
    expect(p.next(st, A, true)).toBe(A) // a single favourite repeats
    toggleFav(st, A)
    expect(st.musicFavs).toEqual([])
  })

  it('picks up at the song of the last visit', () => {
    expect(createPlaylist().first(set({ musicLast: C, musicShuffle: true }))).toBe(C)
    expect(createPlaylist().first(set({ musicLast: 'gone' }))).toBe(A)
  })

  it('keeps the choices with the save, and gives older saves the defaults', () => {
    newHero()
    expect(REPEATS).toContain(state.settings.musicRepeat)
    toggleFav(state.settings, B)
    G.save()
    G.loadSlot(G.slot)
    expect(state.settings.musicFavs).toEqual([B])
    newHero()
    expect(state.settings.musicFavs).toEqual([])
    G.loadSave({ ...JSON.parse(JSON.stringify(state)), settings: { musicMode: 'locked', musicTheme: 'calm', palette: 'harp' } })
    expect(state.settings).toMatchObject({ musicFavs: [], musicFavsOnly: false, musicShuffle: true, musicRepeat: 'all' })
  })

  it('ignores a favourites list that is not one', () => {
    for (const bad of [null, 'x', { a: 1 }, ['nope', 4]]) expect(songsFor(set({ musicFavs: bad, musicFavsOnly: true }))).toEqual(TRACK_IDS)
  })
})
