import { NICK_MAX } from './data/companions.js'
import { rollName } from './data/journal.js'
import { isStoryName } from '../i18n/index.js'

/*
  IMPORT GUARD — what a save brought in from outside may hold.
  A file, a code or a link can come from anyone, so before it replaces a game its texts are held to what
  the game itself would have written: names are short plain text, lists hold the entries they should,
  and a part that is not even the right shape starts afresh. A save made by the game, of any version,
  goes through unchanged. (Text is escaped where it is shown: ui/escape.js.)
*/
export const NAME_MAX = 24
// Longer than anything the game writes (an expedition crew is the longest), short enough to do no harm
const TEXT_MAX = 400
// Parts of the save that are always a group of values
const PARTS = ['company', 'companions', 'journal', 'guilds', 'tavern']

const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v)
const isPlain = v => v === null || ['string', 'number', 'boolean'].includes(typeof v)
const cleanName = (v, max) => v.replace(/\s+/g, ' ').trim().slice(0, max)
// Only what breaks the rules is touched
const fitName = (v, max = NAME_MAX) => (v.length > max ? cleanName(v, max) : v)
const isName = v => typeof v === 'string' && v.trim() !== ''

function cutTexts(v) {
  for (const k of Object.keys(v)) {
    if (typeof v[k] === 'string') { if (v[k].length > TEXT_MAX) v[k] = v[k].slice(0, TEXT_MAX) }
    else if (v[k] && typeof v[k] === 'object') cutTexts(v[k])
  }
}

// People hired by the hero: each needs a name that can be shown
function tidyPeople(list) {
  const people = list.filter(isObject)
  for (const p of people) {
    // Companions met along the way have no name of their own here: the texts give it
    if (p.unique && p.name == null) continue
    p.name = isName(p.name) ? fitName(p.name) : rollName(Math.random, p.she ? 'she' : 'he')
  }
  return people
}

function tidyLog(list) {
  const kept = list.filter(e => isObject(e) && (typeof e.key === 'string' || typeof e.text === 'string'))
  for (const e of kept) {
    if (e.icon != null && typeof e.icon !== 'string') e.icon = ''
    if (e.params == null) continue
    if (!isObject(e.params)) e.params = {}
    for (const k of Object.keys(e.params)) if (!isPlain(e.params[k])) delete e.params[k]
  }
  return kept
}

export function tidyImported(s) {
  if (!isObject(s)) return s
  // Anything but text stays as it is, for the check that follows (isSave) to refuse
  if (typeof s.name === 'string') s.name = fitName(s.name)
  for (const part of PARTS) if (part in s && !isObject(s[part])) delete s[part]
  cutTexts(s)

  const { company, companions, journal, tavern } = s
  if (company) {
    company.members = Array.isArray(company.members) ? tidyPeople(company.members) : []
    company.party = Array.isArray(company.party) ? company.party.filter(id => typeof id === 'string') : []
  }
  if (tavern) for (const k of ['workers', 'board']) if (Array.isArray(tavern[k])) tavern[k] = tidyPeople(tavern[k])
  if (companions) {
    if (!isObject(companions.care)) companions.care = {}
    for (const [id, c] of Object.entries(companions.care)) {
      if (!isObject(c)) delete companions.care[id]
      else if (c.nick != null) c.nick = typeof c.nick === 'string' ? fitName(c.nick, NICK_MAX) : ''
    }
  }
  // A name taken out is rolled again when the game loads
  if (isObject(journal?.names)) { for (const [id, n] of Object.entries(journal.names)) if (!isStoryName(n)) delete journal.names[id] }
  else if (journal?.names != null) journal.names = null
  if (Array.isArray(s.log)) s.log = tidyLog(s.log)
  return s
}
