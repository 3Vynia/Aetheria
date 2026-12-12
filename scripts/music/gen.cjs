// The song generator: turns a short description (key, chords, tempo, instruments, where it opens up)
// into a full arrangement for studio.cjs. Every song is deterministic for its seed.
'use strict'
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10] }
// melody rhythms per bar: [beat, length]; sparse, sung phrasing
const RHYTHMS4 = [
  [[1, 0.5], [1.5, 0.5], [2, 1.5], [3.5, 0.5]], [[0, 2.5], [2.5, 1]], [[1, 0.5], [1.5, 0.5], [2, 1], [3, 1]], [[0, 3]],
  [[0.5, 1], [1.5, 0.5], [2, 2]], [[2, 2]], [[1, 1.5], [2.5, 1.5]], [[0, 1], [1, 1], [2, 1.5]], [[0.5, 0.5], [1, 0.5], [1.5, 2]],
]
const RHYTHMS3 = [[[0, 1.5], [1.5, 0.5], [2, 1]], [[0, 3]], [[1, 0.5], [1.5, 0.5], [2, 1]], [[0, 1], [1, 2]], [[0.5, 1], [1.5, 1.5]]]

// A melody for a section: a 4-bar phrase and its answer, on the given chords
function melody(spec, chords, bars, r) {
  const sc = SCALES[spec.scale || 'minor'], root = spec.root, center = spec.center ?? 70, R = spec.meter === 3 ? RHYTHMS3 : RHYTHMS4
  const inScale = m => sc.includes(((m - root) % 12 + 12) % 12)
  const snapScale = m => { for (let d = 0; d < 6; d++) { if (inScale(m + d)) return m + d; if (inScale(m - d)) return m - d } return m }
  const chordTone = (m, c) => { let best = m, bd = 99; for (const n of c) for (let o = -24; o <= 24; o += 12) { const v = n + o, d = Math.abs(v - m); if (d < bd) { bd = d; best = v } } return best }
  const phraseR = [0, 1, 2, 3].map(() => R[Math.floor(r() * R.length)])
  phraseR[3] = R.find(x => x.length <= 2) || phraseR[3] // phrases end on a held note
  const out = []
  let prev = center
  for (let bar = 0; bar < bars; bar++) {
    const pb = bar % 8, inPhrase = pb % 4, answer = pb >= 4
    // the answer keeps the rhythm of the first two bars and finds a new ending
    const rh = answer && inPhrase < 2 ? phraseR[inPhrase] : answer ? R[Math.floor(r() * R.length)] : phraseR[inPhrase]
    const c = chords[bar].c
    const notes = []
    // contour: rise through the phrase, fall at its end
    const goal = center + (inPhrase === 0 ? 0 : inPhrase === 1 ? 3 : inPhrase === 2 ? 5 : -2) + (answer && inPhrase === 2 ? 2 : 0)
    rh.forEach(([b, d], k) => {
      let m = prev + Math.round((goal - prev) * 0.5 + (r() - 0.5) * 5)
      m = Math.max(center - 7, Math.min(center + 10, m))
      const strong = b % 1 === 0 && (b === 0 || b === 2 || d >= 1.5 || k === rh.length - 1)
      m = strong ? chordTone(m, c) : snapScale(m)
      if (m === prev && r() < 0.5) m = snapScale(m + (r() < 0.5 ? 2 : -2))
      notes.push([b, m, d, Math.abs(m - prev) <= 4 && r() < 0.45 ? prev : null])
      prev = m
    })
    out.push(notes)
  }
  return out
}

function makeSong(spec) {
  const meter = spec.meter || 4
  const B = spec.bars // { intro, soft, open, outro }
  const total = B.intro + B.soft + B.open + B.outro
  const song = {
    title: spec.title, root: spec.root, scale: spec.scale || 'minor', bpm: spec.bpm, loudness: spec.loudness ?? -15, verbSecs: spec.verbSecs ?? 4, verbLevel: spec.verbLevel ?? 0.55,
    delayBeats: spec.delayBeats ?? 0.75, delayFeedback: spec.delayFeedback ?? 0.35, delayLevel: spec.delayLevel ?? 0.2,
    wobble: spec.wobble ?? 0.8, warmth: spec.warmth ?? 0.3, tone: spec.tone?.[0] ?? 1800, drumLevel: spec.drumLevel ?? 0.9,
    length: 0.5 + total * meter * 60 / spec.bpm + 7,
    render(api) {
      const r = rng(spec.seed || 1), spb = api.spb, s16 = spb / 4
      const T = (bar, beat = 0) => 0.5 + (bar * meter + beat) * spb
      const S0 = B.intro, O0 = B.intro + B.soft, E0 = O0 + B.open
      const seq = (list, n, from) => Array.from({ length: n }, (_, i) => spec.chords[list[(from + i) % list.length]])
      const chords = [...seq(spec.soft, S0, 0), ...seq(spec.soft, B.soft, S0), ...seq(spec.open || spec.soft, B.open, 0), ...seq(spec.soft, B.outro, 0)]
      const drop = spec.drums && spec.drums !== 'none' && spec.drums !== 'snap'
      const [tStart, tSoft, tOpen, tEnd] = spec.tone || [1800, 2800, 9000, 1600]
      // colour and level arcs
      api.tone(T(0), tStart, tSoft, T(O0 - 1) - T(0)); api.tone(T(O0 - 1, meter - 1), tSoft, tOpen, spb); api.tone(T(E0), tOpen, tEnd, T(total) - T(E0))
      const softLv = spec.softLevel ?? (drop ? 0.66 : 0.8)
      api.fade(T(0), softLv, softLv, 0.01); api.fade(T(O0 - 1, meter - 1), softLv, 0.97, spb); api.fade(T(E0 + 1), 0.97, 0, T(total) + 5 - T(E0 + 1))
      if (drop) { api.riser(T(O0 - 2), 2 * meter * spb - spb * 0.5, 0.3); api.fade(T(O0, -0.5), softLv * 0.9, 0.2, 0.05); api.fade(T(O0), 0.97, 0.97, 0.01) }
      api.air(T(0), T(total) + 6, spec.air ?? 0.009, { cut: 800 })
      api.crackle(T(0), T(total) + 6, spec.crackle ?? 0.012)
      if (spec.rain) api.air(T(0), T(total) + 6, spec.rain, { cut: 3500 })

      // melody for the soft part (from leadIn) and the open part
      const leadIn = spec.leadIn ?? 4
      const melSoft = melody(spec, chords.slice(S0 + leadIn, O0), B.soft - leadIn, r)
      const melOpen = melody({ ...spec, center: (spec.center ?? 70) + (spec.openLift ?? 0) }, chords.slice(O0, E0), B.open, r)
      let prev808 = null

      for (let bar = 0; bar < total; bar++) {
        const ch = chords[bar], t = T(bar)
        const part = bar < S0 ? 'intro' : bar < O0 ? 'soft' : bar < E0 ? 'open' : 'outro'
        const open = part === 'open'
        // ---- keys ----
        const kv = (part === 'intro' ? 0.36 : open ? 0.5 : part === 'outro' ? 0.34 : 0.44) * (spec.keysLevel ?? 1)
        if (spec.keys === 'ep' || spec.keys === 'both') {
          if (spec.comp === 'arp') {
            const order = [0, 1, 2, 3, 2, 1, 3, 2], n = part === 'intro' ? meter : meter * 2
            for (let k = 0; k < n; k++) api.ep(T(bar, k * (part === 'intro' ? 1 : 0.5)), ch.c[order[k] % ch.c.length] + (k >= meter ? 12 : 0), kv * (k % 2 ? 0.8 : 1), 2 * spb, { verb: 0.55, delay: 0.12 })
          } else {
            ch.c.forEach((m, i) => api.ep(T(bar, i * 0.025), m, kv, (meter === 3 ? 1.4 : 1.8) * spb, { verb: 0.45 }))
            if (part !== 'intro') ch.c.forEach((m, i) => api.ep(T(bar, (meter === 3 ? 1.5 : 2.5) + i * 0.025), m, kv * 0.7, 1.3 * spb, { verb: 0.45 }))
          }
        }
        if (spec.keys === 'guitar' || spec.keys === 'both') {
          if (!open || bar % 2 === 0 || spec.keys === 'guitar') {
            const tones = [ch.c[0] - 12, ch.c[1], ch.c[2], ch.c[3] ?? ch.c[2] + 5, ch.c[2] + 12, ch.c[3] ?? ch.c[1] + 12, ch.c[1], ch.c[2]]
            const steps = meter === 3 ? [0, 2, 4, 6, 8, 10] : (spec.strum ? [0, 1, 2, 3, 8, 9, 10, 11] : [0, 3, 6, 8, 10, 12, 13, 14])
            const gv = (spec.keys === 'guitar' ? 1 : 0.85) * (open && spec.keys === 'both' ? 0.8 : 1) * (spec.guitarLevel ?? 1)
            steps.forEach((st, k) => api.guitar(T(bar, st / 4), tones[k % tones.length], (k === 0 ? 0.7 : 0.5) * gv, 1.6, { pan: -0.3 + k * 0.05, delay: 0.12 }))
          }
        }
        // ---- pad ----
        if (spec.pad !== false && (open || spec.padAlways)) api.pad(t, ch.c.map(m => m + (spec.padOctave ?? 12)), meter * spb, { level: spec.padLevel ?? 0.022, cut: 2000, att: 0.9, rel: 1.6, verb: 0.65, vox: spec.choir })
        if (spec.padAlways && !open) api.pad(t, ch.c.map(m => m - 12), meter * spb, { level: 0.026, cut: 900, att: 1.4, rel: 2.4, verb: 0.7 })
        // ---- sparkles ----
        if ((part === 'intro' || part === 'outro' || (part === 'soft' && spec.bells)) && r() < (spec.bells ?? 0.6)) {
          const top = ch.c.map(m => m + 24).concat(ch.c.map(m => m + 12)).filter(m => m >= 72 && m <= 91)
          if (top.length) api.bell(T(bar, Math.floor(r() * meter * 2) / 2), top[Math.floor(r() * top.length)], 0.28, { delay: 0.5, pan: r() * 1.2 - 0.6 })
        }
        // ---- lead ----
        const lead = spec.lead || 'voice'
        const playNotes = (notes, vel) => notes.forEach(([b, m, d, from]) => {
          if (lead === 'voice') api.voice(T(bar, b), m, d * spb, vel, { from: from ?? m, glide: from != null ? 0.12 : 0.05 })
          else if (lead === 'glass') api.glass(T(bar, b), m, d * spb, vel * 0.85, { delay: 0.35, verb: 0.6, cut: 2600, att: 0.08 })
          else if (lead === 'bell') api.bell(T(bar, b), m + 12, vel * 0.6, { delay: 0.45 })
          else if (lead === 'guitar') api.guitar(T(bar, b), m, vel, d * spb + 0.6, { pan: 0.2, delay: 0.25, verb: 0.5 })
        })
        if (part === 'soft' && bar >= S0 + leadIn) playNotes(melSoft[bar - S0 - leadIn], 0.6)
        if (open && bar >= O0 + (spec.openLeadIn ?? 0)) playNotes(melOpen[bar - O0], 0.72)
        // ---- soft percussion before the drop ----
        if ((spec.drums === 'snap' && (part === 'soft' || open)) || (drop && part === 'soft' && bar >= S0 + (spec.snapIn ?? 8))) api.snap(T(bar, meter === 3 ? 1 : 2), 0.38, { verb: 0.75 })
        // ---- bass ----
        if (part === 'soft' && bar >= S0 + (spec.bassIn ?? 8)) api.sub(t, ch.b + 12, (meter - 0.2) * spb, 0.42)
        if (open && spec.drums !== 'trap') {
          if (meter === 3) { api.sub(t, ch.b + 12, 1.8 * spb, 0.65); api.sub(T(bar, 2), ch.b + 19, 0.9 * spb, 0.45) }
          else { api.sub(t, ch.b + 12, 1.4 * spb, 0.68); api.sub(T(bar, 1.5), ch.b + 12, 0.4 * spb, 0.42); api.sub(T(bar, 2.5), ch.b + 19, 0.9 * spb, 0.5); api.sub(T(bar, 3.5), ch.b + 22, 0.45 * spb, 0.38) }
        }
        if (part === 'outro' && bar < E0 + 2) api.sub(t, ch.b + 12, (meter - 0.2) * spb, 0.35)
        // ---- drums in the open part ----
        if (open && spec.drums === 'trap') {
          const varB = bar % 2 === 1, kicks = varB ? [0, 3, 10] : [0, 7, 10, 11]
          kicks.forEach(st => api.kick(T(bar, st / 4), st === 0 ? 0.95 : 0.75, { from: 170, to: 48, decay: 0.1, depth: 0.3, bassDepth: 0 }))
          kicks.forEach((st, k) => {
            const nx = k + 1 < kicks.length ? kicks[k + 1] : 16, m = ch.b + (st === 11 ? 12 : 0)
            api.bass808(T(bar, st / 4), m, (nx - st) * s16 * 0.95, st === 0 ? 0.9 : 0.7, { from: prev808 ?? m, glide: prev808 != null && prev808 !== m ? 0.08 : 0.001 })
            prev808 = m
          })
          api.clap(T(bar, 2), 0.58, { verb: 0.45 }); api.snare(T(bar, 2), 0.32, { verb: 0.3 })
          for (let k = 0; k < 8; k++) api.hat(T(bar, k / 2), k % 2 ? 0.26 : 0.36, false, { pan: 0.2 })
          if (varB) for (let k = 0; k < 6; k++) api.hat(T(bar, 3 + k / 6), 0.17 + k * 0.03, false, { pan: 0.2 })
          if (bar % 4 === 3) api.hat(T(bar, 3.5), 0.33, true, { pan: 0.25 })
        }
        if (open && spec.drums === 'soft') {
          if (meter === 3) { api.softKick(t, 0.75); api.snap(T(bar, 1), 0.4, { verb: 0.6 }); api.snap(T(bar, 2), 0.3, { verb: 0.6 }); for (let k = 0; k < 3; k++) api.shaker(T(bar, k + 0.5), 0.2) }
          else {
            api.softKick(t, 0.75); api.softKick(T(bar, 2.5), 0.5); if (bar % 2) api.softKick(T(bar, 1.75), 0.35)
            api.snap(T(bar, 2), 0.45, { verb: 0.6 })
            for (let k = 0; k < 4; k++) api.shaker(T(bar, k + 0.5), 0.22, { pan: -0.25 })
          }
        }
        if (open && spec.drums === 'brush') {
          api.softKick(t, 0.6); if (meter === 4) api.softKick(T(bar, 2.5), 0.4)
          for (let k = 0; k < meter; k++) api.shaker(T(bar, k), k % 2 ? 0.35 : 0.2, { pan: 0.15 })
          api.snare(T(bar, meter === 3 ? 1 : 1), 0.18, { decay: 0.12, verb: 0.5 }); if (meter === 4) api.snare(T(bar, 3), 0.2, { decay: 0.12, verb: 0.5 })
        }
        if (open && (bar === O0 || bar === O0 + 16) && drop) api.crash(t, 0.35, { decay: 1.2 })
        if (part === 'outro' && bar < E0 + 2) ch.c.forEach(m => api.ep(T(bar, 0.1), m + 12, 0.24, 3 * spb, { delay: 0.3 }))
      }
    },
  }
  return song
}
module.exports = { makeSong }
