import { TRACKS } from './data/tracks.js'

/*
  PLAYLIST — which song comes next. No audio here: music.js plays what this decides.
  The player chooses, in the settings kept with the save:
  - musicFavsOnly: every song, or only the ones marked with a heart (musicFavs)
  - musicShuffle: in a random order, each once before any comes back, or in the order of the list
  - musicRepeat: 'all' starts over at the end, 'one' stays on a song, 'off' stops after the last
*/
export const TRACK_IDS = TRACKS.map(t => t.id)
export const TRACK_MAP = Object.fromEntries(TRACKS.map(t => [t.id, t]))
export const REPEATS = ['all', 'one', 'off']

const favsOf = st => (Array.isArray(st.musicFavs) ? st.musicFavs.filter(id => TRACK_MAP[id]) : [])
// The songs being played, in the order of the list. Without any favourite, all of them
export function songsFor(st) {
  const favs = new Set(favsOf(st))
  return st.musicFavsOnly && favs.size ? TRACK_IDS.filter(id => favs.has(id)) : TRACK_IDS
}
export function toggleFav(st, id) {
  const favs = favsOf(st)
  st.musicFavs = favs.includes(id) ? favs.filter(x => x !== id) : [...favs, id]
}

// Every song once, in a random order; never starting with the one that just played
export function shuffleBag(ids, last = null, rnd = Math.random) {
  const bag = [...ids]
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]] }
  if (bag.length > 1 && bag[0] === last) bag.push(bag.shift())
  return bag
}

const HISTORY = 50
export function createPlaylist(rnd = Math.random) {
  let bag = null, bagOf = '' // what is left of this round, and the songs it was made from
  const past = []

  function left(st, current) {
    const list = songsFor(st), key = list.join()
    if (!bag || key !== bagOf) { bag = shuffleBag(list.filter(id => id !== current), null, rnd); bagOf = key }
    return bag
  }
  // The song after `current`. byItself: the last one ended, rather than the player asking for the next;
  // only then do "repeat one" and "no repeat" count. null when there is nothing more to play
  function peek(st, current, byItself = true) {
    if (byItself && st.musicRepeat === 'one' && TRACK_MAP[current]) return current
    const list = songsFor(st), over = byItself && st.musicRepeat === 'off'
    if (!st.musicShuffle) {
      const i = list.indexOf(current)
      return i + 1 < list.length ? list[i + 1] : over ? null : list[0]
    }
    if (!left(st, current).length) {
      if (over) return null
      bag = shuffleBag(list, current, rnd)
    }
    return bag[0]
  }
  return {
    peek,
    next(st, current, byItself = false) {
      const id = peek(st, current, byItself)
      if (id && id !== current && TRACK_MAP[current]) { past.push(current); if (past.length > HISTORY) past.shift() }
      if (id) this.played(id)
      return id
    },
    prev(st, current) {
      if (!st.musicShuffle) {
        const list = songsFor(st), i = list.indexOf(current)
        return list[(i <= 0 ? list.length : i) - 1]
      }
      const id = past.pop() || current
      // Going forward again leads back to the song just left
      if (id !== current && bag && songsFor(st).includes(current)) bag = [current, ...bag.filter(x => x !== current)]
      return id
    },
    // A song picked by hand also counts as played in this round
    pick(id, current) {
      if (TRACK_MAP[current] && id !== current) past.push(current)
      this.played(id)
    },
    played(id) { if (bag) bag = bag.filter(x => x !== id) },
    // A new round from the beginning, after the last one ended without repeating
    restart(st, current) {
      bag = null
      return st.musicShuffle ? this.next(st, current) : songsFor(st)[0]
    },
    // Where to begin: the song of the last visit, or the first of the list
    first(st) {
      const list = songsFor(st)
      if (list.includes(st.musicLast)) return st.musicLast
      return st.musicShuffle ? list[Math.floor(rnd() * list.length)] : list[0]
    },
  }
}
