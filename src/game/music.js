import { reactive } from 'vue'
import { state } from './engine.js'
import { AREAS } from './data/combat.js'
import { STINGERS, AREA_AMBIENCE, DUNGEON_AMBIENCE } from './data/audio.js'
import { buildGraph } from './audio/mixer.js'
import { playNote } from './audio/instruments.js'
import { createPlaylist, TRACK_MAP } from './playlist.js'

/*
  Music and ambient sound.
  - The music is a list of songs (data/tracks.js), one file each in public/music, made by
    scripts/music. They play one after another whatever screen is open, the way the player chose:
    playlist.js decides what comes next. Files are only fetched when their turn comes.
  - Ambience is synthesised with WebAudio. It follows the weather (rain, wind, thunder, birds, crickets,
    snow, fog) and the region being fought in (brooks, dripping caves, frogs, wind chimes, a dragon
    breathing…).
  - Big moments play a short phrase over the song, in its key.
  Effects and alerts (sound.js) and voices (voices.js) share the same context and master chain.
  Browsers only allow audio after the player has clicked or pressed a key, so nothing starts before.
*/

/* ================= scenes ================= */
const AREA_OF = {}
AREAS.forEach(a => a.monsters.forEach(m => (AREA_OF[m.id] = a.id)))
// The region being fought in, for its ambience
export function areaFor(s = state) {
  const a = s.activity
  if (a?.type !== 'combat') return null
  if (a.kind === 'area') return AREA_OF[a.target] || null
  if (a.kind === 'dungeon') return 'dungeon'
  return null
}

// Which ambient layers each weather uses (levels 0-1)
const AMBIENCE = {
  clear: { birds: 0.6 }, clearNight: { crickets: 0.7 }, cloudy: { wind: 0.25 }, rain: { rain: 0.8, wind: 0.15 },
  fog: { wind: 0.2, hum: 0.6 }, wind: { wind: 0.8 }, snow: { wind: 0.3, snow: 0.5 }, storm: { rain: 1, wind: 0.5, thunder: 1 },
  heatwave: { insects: 0.6 }, blizzard: { wind: 1, snow: 1 },
}
export const ambienceFor = (weather, night) => AMBIENCE[weather === 'clear' && night ? 'clearNight' : weather] || {}
export const areaAmbienceFor = area => (area === 'dungeon' ? DUNGEON_AMBIENCE : AREA_AMBIENCE[area] || {})

// What is playing, for the settings screen. at, secs: where the song is and how long it lasts ·
// ended: the list finished without repeating · offline: the songs cannot be fetched right now
export const nowPlaying = reactive({ id: null, at: 0, secs: 0, playing: false, ended: false, offline: false, next: null })

/* ================= the audio graph ================= */
let ctx = null, graph = null, ambBus, noise
let unlocked = false, running = false, timer = null
let scene = { weather: 'clear', night: false, area: null }
const layers = {}
let captionFn = null
const captionAt = {}

const midiHz = n => 440 * 2 ** ((n - 69) / 12)
const level = v => Math.max(0, Math.min(100, v ?? 0)) / 100
const curve = v => v * v // volume sliders feel even to the ear
const settings = () => state.settings || {}
const hiddenTab = () => typeof document !== 'undefined' && document.hidden
// With the tab hidden and "silence in the background" on, only the alerts allowed there still sound
export const hiddenQuiet = () => hiddenTab() && settings().muteHidden !== false

export function audioContext() {
  if (ctx) return ctx
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!AC) return null
  ctx = new AC({ latencyHint: 'playback' })
  graph = buildGraph(ctx)
  ambBus = graph.amb
  noise = graph.noise
  graph.setRoom('hall', 0.1)
  applyAudioSettings()
  return ctx
}
// Where sound effects go, so they follow the effects and master volume
export const sfxOut = () => (audioContext() ? graph.sfx : null)
// Where the characters' voices go, with their own volume
export const voiceOut = () => (audioContext() ? graph.voice : null)
// The output analyser, for the sound screen's visuals
export const audioAnalyser = () => (ctx ? graph.analyser : null)

export function applyAudioSettings() {
  if (!ctx) return
  const st = settings(), t = ctx.currentTime
  const quiet = hiddenQuiet()
  graph.master.gain.setTargetAtTime(st.muted ? 0 : curve(level(st.masterVol ?? 80)), t, 0.3)
  const musicOn = st.music !== false && !quiet
  graph.musicVol.gain.setTargetAtTime(musicOn ? curve(level(st.musicVol ?? 45)) * 0.75 : 0, t, 0.5)
  graph.amb.gain.setTargetAtTime(st.ambience !== false && !quiet ? curve(level(st.ambienceVol ?? 50)) * 0.7 : 0, t, 0.5)
  graph.sfx.gain.setTargetAtTime(st.sound !== false ? curve(level(st.sfxVol ?? 70)) : 0, t, 0.05)
  graph.voice.gain.setTargetAtTime(st.voices !== false ? curve(level(st.voiceVol ?? 60)) : 0, t, 0.05)
  // Accessibility: softer treble and mono sound
  graph.tone.frequency.setTargetAtTime(st.softTone ? 4200 : 20000, t, 0.2)
  graph.mono.channelCount = st.mono ? 1 : 2
  graph.mono.channelCountMode = st.mono ? 'explicit' : 'max'
  // Nothing to play at all: the context rests, and wakes again when something is turned back on
  const silentAll = st.muted || (st.music === false && st.ambience === false && st.sound === false && st.voices === false)
  if (silentAll && ctx.state === 'running') ctx.suspend?.()
  else if (!silentAll && ctx.state === 'suspended' && unlocked) ctx.resume?.()
  syncMusic()
}

// Every node is let go of once its sound has ended
function release(src, ...nodes) { src.onended = () => { src.disconnect(); nodes.forEach(n => n.disconnect()) } }

/* ================= music ================= */
// The single-file build has no files beside it, so its songs come from the published game
const MUSIC_URL = import.meta.env?.MODE === 'single' ? 'https://3vynia.github.io/Aetheria/music/' : './music/'
const GIVE_UP = 3 // songs in a row that fail to load before waiting for the connection
const playlist = createPlaylist()
let el = null, failures = 0, pausing = null

function player() {
  if (el || !audioContext()) return el
  el = new Audio()
  // Without this the browser would play songs from another address as silence through the mixer
  el.crossOrigin = 'anonymous'
  el.preload = 'auto'
  ctx.createMediaElementSource(el).connect(graph.song)
  el.addEventListener('timeupdate', () => { nowPlaying.at = el.currentTime })
  el.addEventListener('durationchange', () => { if (Number.isFinite(el.duration)) nowPlaying.secs = el.duration })
  el.addEventListener('playing', () => { failures = 0; nowPlaying.offline = false; nowPlaying.playing = true })
  el.addEventListener('pause', () => { nowPlaying.playing = false })
  el.addEventListener('ended', () => advance())
  el.addEventListener('error', () => {
    nowPlaying.playing = false
    if (++failures < GIVE_UP) advance(true)
    else nowPlaying.offline = true
  })
  window.addEventListener('online', () => { if (nowPlaying.offline) { failures = 0; load(nowPlaying.id) } })
  mediaKeys()
  return el
}
const wantsMusic = () => running && settings().music !== false && !settings().muted && !hiddenQuiet() && !nowPlaying.ended

// The player follows the settings: it plays, or pauses once the volume has faded out
function syncMusic() {
  nowPlaying.next = nowPlaying.id ? playlist.peek(settings(), nowPlaying.id) : null
  if (!running && !el) return
  clearTimeout(pausing)
  if (!wantsMusic()) {
    if (el && !el.paused) pausing = setTimeout(() => { if (!wantsMusic()) el.pause() }, 900)
    return
  }
  if (!player()) return
  if (!el.src) return load(TRACK_MAP[nowPlaying.id] ? nowPlaying.id : playlist.first(settings()))
  // Refused before the first click, or when another song took its place: the next change tries again
  if (el.paused && !el.error) el.play().catch(() => {})
}
function load(id) {
  if (!TRACK_MAP[id]) return
  const st = settings()
  Object.assign(nowPlaying, { id, at: 0, secs: TRACK_MAP[id].secs, ended: false, offline: false })
  if (st.musicLast !== id) st.musicLast = id
  if (!player()) return
  el.src = MUSIC_URL + id + '.mp3'
  if (navigator.mediaSession && typeof MediaMetadata !== 'undefined') navigator.mediaSession.metadata = new MediaMetadata({ title: TRACK_MAP[id].title, artist: 'Aetheria' })
  syncMusic()
}
// A song ended (or could not be loaded): on to the one after it, or the end of the list
function advance(skip = false) {
  const id = playlist.next(settings(), nowPlaying.id, !skip)
  if (id) return load(id)
  nowPlaying.ended = true
  nowPlaying.playing = false
  nowPlaying.at = 0
}

/* What the player can do. Playing anything turns the music on */
function wake() {
  unlockNow()
  failures = 0
  const st = settings()
  st.music = true
  st.muted = false
  nowPlaying.ended = false
}
export function playSong(id) {
  if (!TRACK_MAP[id]) return
  wake()
  playlist.pick(id, nowPlaying.id)
  load(id)
  applyAudioSettings()
}
export function nextSong() {
  wake()
  load(playlist.next(settings(), nowPlaying.id) || playlist.first(settings()))
  applyAudioSettings()
}
// Back to the start of the song, or to the one before when it has barely begun
export function prevSong() {
  wake()
  if (el && el.currentTime > 4) el.currentTime = 0
  else load(playlist.prev(settings(), nowPlaying.id) || playlist.first(settings()))
  applyAudioSettings()
}
export function toggleMusic() {
  if (musicWanted()) { settings().music = false; return applyAudioSettings() }
  const { ended, offline, id } = nowPlaying
  wake()
  if (ended) load(playlist.restart(settings(), id))
  else if (offline) load(id)
  applyAudioSettings()
}
// Whether the player wants music now, even while a song is still loading
export const musicWanted = (st = settings()) => st.music !== false && !st.muted && !nowPlaying.ended && !nowPlaying.offline
export function seekSong(at) {
  if (!el || !Number.isFinite(at)) return
  el.currentTime = Math.max(0, Math.min(at, (el.duration || nowPlaying.secs) - 0.5))
  nowPlaying.at = el.currentTime
}
// The play, pause and skip keys of keyboards, headphones and phones
function mediaKeys() {
  const ms = navigator.mediaSession
  if (!ms) return
  const on = (action, fn) => { try { ms.setActionHandler(action, fn) } catch { /* not known to this browser */ } }
  on('play', () => { if (!musicWanted()) toggleMusic() })
  on('pause', () => { if (musicWanted()) toggleMusic() })
  on('nexttrack', nextSong)
  on('previoustrack', prevSong)
}

// Short phrases for big moments, in the key of the song: bells over a held chord, drums for a victory
const STINGER_BEAT = 0.24
export function playStinger(kind, vol = 1) {
  if (!musicPlaying()) return false
  const notes = STINGERS[kind]
  if (!notes) return false
  const { key = 0, minor = false } = TRACK_MAP[nowPlaying.id] || {}
  const root = key > 6 ? 48 + key : 60 + key // kept near the middle, so it never sounds shrill
  const at = ctx.currentTime + 0.03, last = notes[notes.length - 1][1] * STINGER_BEAT
  // The phrases are written in major; over a minor song their thirds come down
  const inKey = deg => (minor && (deg === 4 || deg === 16) ? deg - 1 : deg)
  for (const [deg, b] of notes) playNote(graph, { part: 'lead', instr: 'bell', midi: root + inKey(deg) + 12, t: 0, dur: 1.4, vel: 0.9 * vol }, at + b * STINGER_BEAT)
  const third = minor || kind === 'fall' ? 3 : 4
  for (const iv of [0, third, 7]) playNote(graph, { part: 'pad', instr: kind === 'fall' ? 'choir' : 'strings', midi: root + iv - 12, t: 0, dur: last + 1.2, vel: 0.9 * vol }, at)
  if (kind === 'victory') for (const [midi, b, v] of [[root - 24, 0, 1], [root - 17, last, 0.8]]) playNote(graph, { part: 'perc', instr: 'timpani', midi, t: 0, dur: 1, vel: v * vol }, at + b)
  return true
}
// Big alerts lower the music for a moment
export function duckMusic() {
  if (!ctx) return
  const t = ctx.currentTime
  graph.duck.gain.cancelScheduledValues(t)
  graph.duck.gain.setTargetAtTime(0.7, t, 0.04)
  graph.duck.gain.setTargetAtTime(1, t + 0.4, 0.25)
}
// The music steps back while a character speaks, and comes back when every voice is done
let holds = 0
export function holdDuck(on) {
  holds = Math.max(0, holds + (on ? 1 : -1))
  if (!ctx) return
  const t = ctx.currentTime
  graph.duck.gain.cancelScheduledValues(t)
  graph.duck.gain.setTargetAtTime(holds ? 0.55 : 1, t, holds ? 0.15 : 0.6)
}
export const musicPlaying = () => !!(running && ctx && ctx.state === 'running' && settings().music !== false && !hiddenQuiet())
/* ================= ambience ================= */
function noiseLayer(id, build) {
  if (layers[id]) return layers[id]
  const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true
  const g = ctx.createGain(); g.gain.value = 0
  const tail = build(src)
  tail.connect(g).connect(ambBus)
  src.start()
  return (layers[id] = { g })
}
function toneLayer(id, freqs) {
  if (layers[id]) return layers[id]
  const g = ctx.createGain(); g.gain.value = 0
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220
  lp.connect(g).connect(ambBus)
  for (const f of freqs) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(lp); o.start() }
  return (layers[id] = { g })
}
const LAYER_LEVEL = { rain: 0.22, wind: 0.3, snow: 0.12, hum: 0.05, brook: 0.08, drone: 0.07 }
function ensureLayers() {
  noiseLayer('rain', src => {
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000
    src.connect(hp).connect(lp); return lp
  })
  noiseLayer('wind', src => {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.8
    // The wind rises and falls on its own
    const lfo = ctx.createOscillator(), depth = ctx.createGain()
    lfo.frequency.value = 0.07; depth.gain.value = 260
    lfo.connect(depth).connect(bp.frequency); lfo.start()
    src.connect(bp); return bp
  })
  // Snow and blizzards hiss softly; fog hums low
  noiseLayer('snow', src => { const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000; src.connect(hp); return hp })
  toneLayer('hum', [62, 93])
  // Regions: a brook in the meadows, a deep drone in the Abyss and the Void
  noiseLayer('brook', src => {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 0.6
    const lfo = ctx.createOscillator(), depth = ctx.createGain()
    lfo.frequency.value = 0.31; depth.gain.value = 300
    lfo.connect(depth).connect(bp.frequency); lfo.start()
    src.connect(bp); return bp
  })
  toneLayer('drone', [41, 55.2, 61.7])
}
function wantedAmbience() {
  const want = { ...ambienceFor(scene.weather, scene.night) }
  if (settings().areaAmbience !== false) Object.assign(want, areaAmbienceFor(scene.area))
  return want
}
function setLayers() {
  const want = wantedAmbience(), t = ctx.currentTime
  for (const id in LAYER_LEVEL) layers[id]?.g.gain.setTargetAtTime((want[id] || 0) * LAYER_LEVEL[id], t, 2)
}
function chirp(at, from, to, dur, gain, type = 'sine') {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + dur)
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.connect(g).connect(ambBus); release(o, g); o.start(at); o.stop(at + dur + 0.02)
}
function noiseBurst(at, dur, freq, q, gain, rise = 0.2) {
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  src.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + dur * rise); g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  src.connect(f).connect(g).connect(ambBus); release(src, f, g); src.start(at, Math.random()); src.stop(at + dur + 0.05)
}
// Thunder at a random distance: the further away, the duller, the later and with more echo
function thunder(at) {
  const far = Math.random()
  for (const [delay, share] of [[0, 1], [0.6 + far * 0.8, 0.35]]) {
    const src = ctx.createBufferSource(); src.buffer = noise
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260 - far * 140
    const g = ctx.createGain(), t = at + far * 0.8 + delay
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((0.9 - far * 0.4) * share, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5)
    src.connect(lp).connect(g).connect(ambBus); release(src, lp, g); src.start(t); src.stop(t + 3.6)
  }
  caption('thunder')
}
// Sound captions, at most one of a kind every few seconds
export function setCaptionHandler(fn) { captionFn = fn }
function caption(key) {
  if (!settings().subtitles || !captionFn) return
  const now = Date.now()
  if (now - (captionAt[key] || 0) < 12000) return
  captionAt[key] = now
  captionFn(key)
}
const PENTA = [0, 2, 4, 7, 9]
// Little sounds that come and go: birds, crickets, insects, thunder, and each region's own
function ambientEvents(t) {
  const want = wantedAmbience()
  const r = Math.random
  if (want.birds && r() < 0.05 * want.birds) {
    const base = 2200 + r() * 1600, n = 2 + Math.floor(r() * 3)
    for (let i = 0; i < n; i++) chirp(t + i * 0.13, base, base * (1.2 + r() * 0.3), 0.09, 0.05)
  }
  if (want.crickets && r() < 0.18 * want.crickets) for (let i = 0; i < 3; i++) chirp(t + i * 0.06, 4300, 4250, 0.035, 0.02)
  if (want.insects && r() < 0.12 * want.insects) for (let i = 0; i < 6; i++) chirp(t + i * 0.03, 5200, 5000, 0.025, 0.012)
  if (want.thunder && r() < 0.012 * want.thunder) thunder(t + 0.1)
  if (want.bees && r() < 0.03 * want.bees) chirp(t, 210 + r() * 40, 230 + r() * 40, 0.9, 0.012, 'sawtooth')
  if (want.leaves && r() < 0.05 * want.leaves) noiseBurst(t, 0.5, 3200, 0.7, 0.05, 0.4)
  if (want.owl && scene.night && r() < 0.012 * want.owl) { chirp(t, 390, 350, 0.35, 0.05); chirp(t + 0.5, 390, 340, 0.5, 0.05); caption('owl') }
  if (want.drip && r() < 0.07 * want.drip) { const f = 1400 + r() * 900; chirp(t, f, f * 0.55, 0.08, 0.04); chirp(t + 0.28, f, f * 0.55, 0.08, 0.012) }
  if (want.frogs && r() < 0.05 * want.frogs) for (let i = 0; i < 3; i++) chirp(t + i * 0.09, 170, 150, 0.06, 0.03, 'square')
  if (want.bubbles && r() < 0.05 * want.bubbles) chirp(t, 280 + r() * 120, 900, 0.07, 0.025)
  if (want.whisper && r() < 0.02 * want.whisper) { noiseBurst(t, 1.6, 1500, 4, 0.04, 0.5); caption('whisper') }
  if (want.chimes && r() < 0.04 * want.chimes) for (let i = 0; i < 2 + Math.floor(r() * 3); i++) chirp(t + i * 0.18, midiHz(84 + PENTA[Math.floor(r() * 5)]), midiHz(84 + PENTA[0]) * 1.001, 1.8, 0.02)
  if (want.breath && r() < 0.015 * want.breath) { noiseBurst(t, 3, 280, 0.8, 0.12, 0.5); caption('breath') }
  if (want.shimmer && r() < 0.05 * want.shimmer) chirp(t, 3000 + r() * 2000, 3100 + r() * 2000, 1.2, 0.012)
}

/* ================= running ================= */
function tick() {
  if (!ctx || ctx.state !== 'running') return
  const t = ctx.currentTime
  if (settings().ambience !== false && !hiddenQuiet() && Math.random() < 0.4) ambientEvents(t)
}
function start() {
  if (running || !unlocked || !audioContext()) return
  running = true
  ensureLayers(); setLayers()
  if (ctx.state === 'suspended') ctx.resume?.()
  timer = setInterval(tick, 100)
  syncMusic()
}
export function stopAmbient() {
  running = false
  wantRunning = false
  clearInterval(timer)
  if (ctx) for (const id in layers) layers[id].g.gain.setTargetAtTime(0, ctx.currentTime, 0.4)
  syncMusic()
}
function unlockNow() {
  if (unlocked) return
  unlocked = true
  if (typeof window !== 'undefined') { window.removeEventListener('pointerdown', onUnlock); window.removeEventListener('keydown', onUnlock) }
  audioContext()?.resume?.()
}
let wantRunning = false
function onUnlock() { unlockNow(); if (wantRunning) start() }
export function startAmbient() {
  if (typeof window === 'undefined') return
  wantRunning = true
  if (unlocked) return start()
  // Wait for the first click or key press, as browsers require
  window.addEventListener('pointerdown', onUnlock); window.addEventListener('keydown', onUnlock)
}
// The game tells where the hero is, for the ambience
export function setScene(next) {
  scene = { ...scene, ...next }
  if (running && ctx) setLayers()
}
export const audioUnlocked = () => unlocked
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', applyAudioSettings)
