/*
  Everything the sound settings are made of, as plain data: the alerts the game can play, the sound
  packs, the ambience of each region and the quick profiles. The songs are listed in tracks.js. The sound
  itself lives in music.js (music and ambience) and sound.js (effects and the alert manager).
*/

/* ---------------- alerts ---------------- */
// cat: where it is listed · sound: which effect it plays · prio: high alerts duck the music and win a
// crowded moment, low ones give way · gap: shortest time between two of them (ms) · group: a burst
// becomes a single sound · bg: heard with the tab hidden by default · stinger: a short musical phrase
// played instead of the effect while the music is on · caption: a line for sound captions
export const CUE_CATS = ['progress', 'loot', 'combat', 'world', 'town', 'system']
const cue = (id, cat, sound, o = {}) => ({ id, cat, sound, prio: 'normal', gap: 250, group: false, bg: false, ...o })
export const CUES = [
  cue('levelUp', 'progress', 'level', { prio: 'low', gap: 600, group: true }),
  cue('heroLevel', 'progress', 'quest', { prio: 'high', bg: true, stinger: 'rise' }),
  cue('achievement', 'progress', 'quest', { gap: 800 }),
  cue('quest', 'progress', 'quest'),
  cue('chapter', 'progress', 'quest', { prio: 'high', stinger: 'chapter' }),
  cue('dailyStreak', 'progress', 'quest'),
  cue('guildRank', 'progress', 'level'),
  cue('shard', 'progress', 'rare', { prio: 'high', bg: true, stinger: 'chapter' }),
  cue('rareDrop', 'loot', 'rare', { gap: 400, group: true }),
  cue('masterwork', 'loot', 'rare'),
  cue('hybrid', 'loot', 'rare'),
  cue('pet', 'loot', 'rare', { prio: 'high', bg: true, stinger: 'rise' }),
  cue('petEgg', 'loot', 'rare', { prio: 'high', bg: true }),
  cue('petLevel', 'loot', 'level', { prio: 'low', gap: 800 }),
  cue('elite', 'combat', 'rare', { gap: 600 }),
  cue('huntStreak', 'combat', 'quest', { prio: 'low' }),
  cue('death', 'combat', 'bad', { prio: 'high', stinger: 'fall' }),
  cue('retreat', 'combat', 'bad'),
  cue('dungeon', 'combat', 'rare', { stinger: 'victory' }),
  cue('guardian', 'combat', 'rare', { stinger: 'victory' }),
  cue('weeklyKill', 'combat', 'quest', { prio: 'high', bg: true, stinger: 'victory' }),
  cue('jailed', 'combat', 'bad'),
  cue('omen', 'world', 'rare', { prio: 'high', bg: true }),
  cue('boon', 'world', 'quest'),
  cue('wish', 'world', 'rare'),
  cue('expedition', 'town', 'quest', { bg: true }),
  cue('unpaid', 'town', 'bad', { bg: true }),
  cue('queueDone', 'system', 'coin', { bg: true }),
  cue('weather', 'system', 'coin', { prio: 'low', gap: 5000 }),
  // Buttons and small actions on screen: buying, claiming, hiring…
  cue('ui', 'system', 'tick', { prio: 'low', gap: 60 }),
]
export const CUE_MAP = Object.fromEntries(CUES.map(c => [c.id, c]))
export const CUE_LIMIT = { desktop: 48, mobile: 24 } // effect voices playing at once
export const GROUP_WINDOW = 700 // ms in which a burst of the same alert counts as one

/* ---------------- packs ---------------- */
export const PACKS = ['classic', 'crystal', 'minimal']

/* ---------------- short phrases ---------------- */
// The space they are heard in (see roomImpulse in audio/dsp.js); wet: how much of it reaches the ear
export const ROOMS = { hall: { decay: 2.6, predelay: 22, damp: 0.55, early: 0.4, wet: 0.32 } }
// Short phrases over the current key: degrees from the root, in beats
export const STINGERS = {
  rise: [[0, 0], [4, 0.5], [7, 1], [12, 1.5]],
  victory: [[0, 0], [7, 0.33], [12, 0.66], [16, 1], [19, 1.5]],
  chapter: [[0, 0], [7, 0.75], [5, 1.5], [12, 2.25]],
  fall: [[7, 0], [3, 0.5], [0, 1], [-5, 1.6]],
}

/* ---------------- ambience by area ---------------- */
// What each region of the realm sounds like, on top of the weather
export const AREA_AMBIENCE = {
  meadow: { brook: 0.5, bees: 0.4 }, forest: { leaves: 0.6, owl: 0.5 }, caves: { drip: 0.8 }, swamp: { frogs: 0.7, bubbles: 0.5 },
  ruins: { whisper: 0.5 }, peaks: { chimes: 0.6 }, lair: { breath: 0.7 }, abyss: { drone: 0.7 }, void: { drone: 0.9 },
  celestial: { shimmer: 0.7 },
}
export const DUNGEON_AMBIENCE = { drip: 0.6, whisper: 0.3 }

/* ---------------- profiles ---------------- */
// Quick sets of sound settings; `cues` turns off whole kinds of alerts
const quiet = ['levelUp', 'petLevel', 'huntStreak', 'weather', 'ui', 'achievement', 'rareDrop']
export const PROFILES = {
  classic: { masterVol: 80, music: true, musicVol: 45, ambience: true, ambienceVol: 50, sound: true, sfxVol: 70, sfxPack: 'classic', softTone: false, cuesOff: [] },
  night: { masterVol: 45, music: true, musicVol: 30, ambience: true, ambienceVol: 40, sound: true, sfxVol: 45, sfxPack: 'minimal', softTone: true, cuesOff: ['ui', 'weather'] },
  focus: { masterVol: 70, music: true, musicVol: 35, ambience: true, ambienceVol: 45, sound: true, sfxVol: 55, sfxPack: 'minimal', softTone: false, cuesOff: quiet },
  alerts: { masterVol: 80, music: false, musicVol: 45, ambience: false, ambienceVol: 50, sound: true, sfxVol: 75, sfxPack: 'classic', softTone: false, cuesOff: ['ui', 'weather'] },
  cinematic: { masterVol: 85, music: true, musicVol: 65, ambience: true, ambienceVol: 60, sound: true, sfxVol: 70, sfxPack: 'crystal', softTone: false, cuesOff: [] },
  minimal: { masterVol: 70, music: false, musicVol: 45, ambience: true, ambienceVol: 30, sound: true, sfxVol: 50, sfxPack: 'minimal', softTone: false, cuesOff: quiet },
}
export const PROFILE_IDS = Object.keys(PROFILES)

// Sound settings and their defaults; older saves get them on load
export const AUDIO_DEFAULTS = {
  sfxPack: 'classic',
  musicFavs: [], musicFavsOnly: false, musicShuffle: true, musicRepeat: 'all', musicLast: null,
  areaAmbience: true,
  subtitles: false, visualCues: true, softTone: false, mono: false, cues: {}, audioProfile: 'classic', customProfile: null,
}
// The settings a profile is made of, so a custom one can be saved and compared
export const PROFILE_KEYS = Object.keys(PROFILES.classic).filter(k => k !== 'cuesOff')
