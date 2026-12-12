'use strict'
// The first three songs, arranged by hand (the generator in gen.cjs grew out of them)
const SONGS = {}
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

/* ============ GLASS LANTERNS — slow R&B, 72 bpm with double-time hats, F minor ============ */
SONGS['Glass Lanterns'] = {
  bpm: 72, loudness: -14, verbSecs: 3.8, verbLevel: 0.5, delayBeats: 0.75, delayFeedback: 0.33, delayLevel: 0.2,
  wobble: 0.6, warmth: 0.25, tone: 2400, drumLevel: 0.9,
  render(api) {
    const spb = api.spb, s16 = spb / 4, T = (bar, beat = 0) => 0.4 + (bar * 4 + beat) * spb
    const CH = {
      Fm9: { c: [56, 60, 63, 67], b: 29 }, Db9: { c: [53, 56, 60, 63], b: 37 }, Bbm9: { c: [56, 60, 61, 65], b: 34 },
      Ab9: { c: [55, 60, 63, 70], b: 32 }, Gb7: { c: [53, 58, 61, 65], b: 30 }, Eb: { c: [55, 58, 63, 65], b: 39 }, Cm7: { c: [55, 58, 62, 63], b: 36 },
    }
    // soft part: a slow two-chord sway; open part: a wider turn
    const SOFT = ['Fm9', 'Fm9', 'Db9', 'Db9', 'Fm9', 'Fm9', 'Db9', 'Bbm9']
    const OPEN = ['Ab9', 'Bbm9', 'Fm9', 'Fm9', 'Gb7', 'Bbm9', 'Fm9', 'Eb']
    const BARS = 56, DROP = 24, END = 50
    const chordAt = bar => CH[bar < DROP ? SOFT[bar % 8] : bar < END ? OPEN[(bar - DROP) % 8] : SOFT[bar % 8]]
    // the singing line: a few phrases, answered by space
    const PH = [
      [[1, 72, 0.5], [1.5, 75, 0.5], [2, 77, 1.5, 75], [3.5, 75, 0.5]],
      [[0, 72, 2.5, 75], [2.5, 70, 1]],
      [[1, 68, 0.5], [1.5, 70, 0.5], [2, 72, 1], [3, 75, 1, 72]],
      [[0, 72, 3, 70]],
      [[1, 77, 0.5], [1.5, 79, 0.5], [2, 80, 1.5, 79], [3.5, 79, 0.5]],
      [[0, 77, 1, 79], [1, 75, 2], [3, 72, 0.5], [3.5, 75, 0.5]],
      [[0, 72, 1], [1, 70, 1], [2, 68, 1.5, 70]],
      [[0, 67, 3, 68]],
    ]
    api.crackle(T(0), T(BARS) + 6, 0.012)
    api.air(T(0), T(BARS) + 6, 0.008, { cut: 900 })
    // colour and level: soft and veiled, then bright and full at the drop, then it fades
    api.tone(T(0), 2400, 3400, T(DROP - 1) - T(0)); api.tone(T(DROP), 12000, 12000, 0.01); api.tone(T(END), 12000, 2200, T(BARS) - T(END))
    api.fade(T(0), 0.62, 0.62, 0.01); api.fade(T(DROP - 1), 0.62, 0.55, 3.5 * spb); api.fade(T(DROP), 1, 1, 0.01); api.fade(T(END + 2), 1, 0, T(BARS) + 5 - T(END + 2))
    let prevVox = null, prev808 = null
    for (let bar = 0; bar < BARS; bar++) {
      const ch = chordAt(bar), t = T(bar), open = bar >= DROP && bar < END, intro = bar < 4, outro = bar >= END
      // electric piano: held chords, a gentle push on the and of 2
      const v = open ? 0.5 : 0.42
      ch.c.forEach((m, i) => api.ep(T(bar, i * 0.025), m, v, 1.8 * spb, { verb: 0.45 }))
      if (!intro) ch.c.forEach((m, i) => api.ep(T(bar, 2.5 + i * 0.025), m, v * 0.7, 1.4 * spb, { verb: 0.45 }))
      // guitar: rolling arpeggio across the chord, the heart of the soft part
      if (!open || bar % 2 === 0) {
        const tones = [ch.c[0] - 12, ch.c[1], ch.c[2], ch.c[3], ch.c[2] + 12, ch.c[3], ch.c[1], ch.c[2]]
        const steps = [0, 3, 6, 8, 10, 12, 13, 14]
        steps.forEach((st, k) => api.guitar(T(bar, st / 4), tones[k], (k === 0 ? 0.7 : 0.5) * (open ? 0.8 : 1), 1.6, { pan: -0.3 + k * 0.05, delay: 0.12 }))
      }
      // a warm pad, only once the song opens
      if (open) api.pad(t, ch.c.map(m => m + 12), 4 * spb, { level: 0.022, cut: 2200, att: 0.8, rel: 1.5, verb: 0.6 })
      // the singing line: from bar 8 in the soft part, and again in the open part
      if ((bar >= 8 && bar < DROP) || (open && bar >= DROP + 8)) {
        PH[bar % 8].forEach(([b, m, d, from]) => { api.voice(T(bar, b), m, d * spb, open ? 0.75 : 0.62, { from: from ?? prevVox ?? m, glide: from != null ? 0.12 : 0.07 }); prevVox = m })
      }
      // soft part: just a finger snap with a long tail from bar 12
      if (bar >= 12 && bar < DROP) api.snap(T(bar, 2), 0.4, { verb: 0.75 })
      if (bar >= 16 && bar < DROP) api.sub(t, ch.b + 12, 3.8 * spb, 0.4)
      // the drop
      if (open) {
        const varB = bar % 2 === 1
        const kickSteps = varB ? [0, 3, 10] : [0, 7, 10, 11]
        kickSteps.forEach(st => api.kick(T(bar, st / 4), st === 0 ? 0.95 : 0.75, { from: 170, to: 48, decay: 0.1, depth: 0.3, bassDepth: 0 }))
        // 808 follows the kick, sliding into each new root
        kickSteps.forEach((st, k) => {
          const nx = k + 1 < kickSteps.length ? kickSteps[k + 1] : 16, m = ch.b + (st === 11 ? 12 : 0)
          api.bass808(T(bar, st / 4), m, (nx - st) * s16 * 0.95, st === 0 ? 0.9 : 0.7, { from: prev808 ?? m, glide: prev808 != null && prev808 !== m ? 0.08 : 0.001 })
          prev808 = m
        })
        api.clap(T(bar, 2), 0.6, { verb: 0.45 }); api.snare(T(bar, 2), 0.35, { verb: 0.3 })
        // hats in double time, with a little roll every other bar
        for (let k = 0; k < 8; k++) api.hat(T(bar, k / 2), k % 2 ? 0.28 : 0.38, false, { pan: 0.2 })
        if (varB) { for (let k = 0; k < 6; k++) api.hat(T(bar, 3 + k / 6), 0.18 + k * 0.03, false, { pan: 0.2 }) }
        if (bar % 4 === 3) api.hat(T(bar, 3.5), 0.35, true, { pan: 0.25 })
        if (bar === DROP || bar === DROP + 16) api.crash(t, 0.4, { decay: 1.2 })
      }
      if (outro && bar < END + 2) ch.c.forEach(m => api.ep(T(bar, 0.1), m + 12, 0.25, 3 * spb, { delay: 0.3 }))
    }
    // into the drop: a breath of silence after a short rise
    api.riser(T(DROP - 2), 2 * 4 * spb - spb * 0.5, 0.35)
    api.fade(T(DROP, -0.5), 0.55, 0.15, 0.05)
  },
}
SONGS['Glass Lanterns'].length = 0.4 + 56 * 4 * 60 / 72 + 7

/* ============ VELVET DUSK — 72 bpm, Ab major / F minor, soul chords; opens up halfway ============ */
SONGS['Velvet Dusk'] = {
  bpm: 72, loudness: -16, verbSecs: 4.4, verbLevel: 0.6, delayBeats: 1.5, delayFeedback: 0.35, delayLevel: 0.22,
  wobble: 1, warmth: 0.35, tone: 1500,
  render(api) {
    const spb = api.spb, T = (bar, beat = 0) => 0.5 + (bar * 4 + beat) * spb, r = rng(5)
    // Dbmaj9 | Cm7 | Fm9 | Bbm9 -> Eb7sus
    const P = [
      { c: [53, 56, 60, 63], b: 37 }, { c: [51, 55, 58, 62], b: 36 }, { c: [56, 60, 63, 67], b: 41 },
      { c: [56, 60, 61, 65], b: 46, c2: [56, 58, 61, 63], b2: 39 },
    ]
    // a few notes over the chords, lots of air between them
    const MEL = [
      [[1, 72, 1.5], [2.5, 75, 1.5]], [[1, 74, 2.5]], [[0.5, 72, 1], [1.5, 70, 0.5], [2, 72, 2]], [[2, 68, 2]],
      [[1, 72, 1.5], [2.5, 75, 1]], [[0, 79, 1.5], [2, 77, 0.5], [2.5, 75, 1.5]], [[0.5, 77, 1], [1.5, 75, 0.5], [2, 72, 2]], [[1.5, 70, 0.5], [2, 68, 2]],
    ]
    const BARS = 52, sec = b => b < 4 ? 'intro' : b < 24 ? 'a' : b < 44 ? 'b' : 'outro'
    api.air(T(0), T(BARS) + 6, 0.01, { cut: 800 })
    api.crackle(T(0), T(BARS) + 6, 0.015)
    // muffled at first, opening slowly; the room fully opens when the groove starts
    api.tone(T(0), 1500, 2600, T(23) - T(0)); api.tone(T(23, 3), 2600, 9000, 1.5 * spb); api.tone(T(44), 9000, 1800, T(BARS) - T(44))
    api.fade(T(0), 0.78, 0.78, 0.01); api.fade(T(23, 3), 0.78, 0.95, spb); api.fade(T(46), 0.95, 0, T(BARS) + 5 - T(46))
    for (let bar = 0; bar < BARS; bar++) {
      const s = sec(bar), ch = P[bar % 4], t = T(bar), mi = bar % 8, half = !!ch.c2
      // soft pad under everything
      api.pad(t, ch.c.map(m => m - 12), 4 * spb, { level: 0.03, cut: 900, att: 1.5, rel: 2.5, verb: 0.7 })
      // electric piano: a soul comp, held chords on 1 and a push on the and of 2
      const vel = s === 'intro' ? 0.38 : s === 'outro' ? 0.4 : s === 'a' ? 0.48 : 0.55
      if (half) { ch.c.forEach((m, i) => api.ep(T(bar, i * 0.03), m, vel, 1.9 * spb, { verb: 0.5 })); ch.c2.forEach((m, i) => api.ep(T(bar, 2 + i * 0.03), m, vel * 0.9, 1.9 * spb, { verb: 0.5 })) }
      else {
        ch.c.forEach((m, i) => api.ep(T(bar, i * 0.03), m, vel, 1.4 * spb, { verb: 0.5 }))
        if (s !== 'intro') ch.c.forEach((m, i) => api.ep(T(bar, 1.5 + i * 0.03), m, vel * 0.75, 2.3 * spb, { verb: 0.5 }))
      }
      // melody, sparse, on a glassy soft lead with long echoes
      if ((s === 'a' && bar >= 8) || s === 'b') MEL[mi].forEach(([b, m, d]) => api.glass(T(bar, b), m, d * spb, s === 'b' ? 0.55 : 0.45, { delay: 0.35, verb: 0.6, cut: 2600, att: 0.08 }))
      if (s === 'outro' && bar < 48) MEL[mi].forEach(([b, m]) => api.bell(T(bar, b), m + 12, 0.3, { delay: 0.5 }))
      if (s === 'intro' && r() < 0.8) api.bell(T(bar, 2 + Math.floor(r() * 4) / 2), [72, 75, 77, 79, 84][Math.floor(r() * 5)], 0.28, { delay: 0.5 })
      // bass: long notes, then a gentle walk in the open part
      if (s === 'a' && bar >= 8) { api.sub(t, ch.b, (half ? 1.9 : 3.8) * spb, 0.5); if (half) api.sub(T(bar, 2), ch.b2, 1.9 * spb, 0.5) }
      if (s === 'b') {
        api.sub(t, ch.b, 1.4 * spb, 0.7); api.sub(T(bar, 1.5), ch.b, 0.4 * spb, 0.45)
        if (half) api.sub(T(bar, 2), ch.b2, 1.9 * spb, 0.65); else { api.sub(T(bar, 2.5), ch.b + 7, 0.9 * spb, 0.5); api.sub(T(bar, 3.5), ch.b + 10, 0.45 * spb, 0.4) }
      }
      // drums only in the open part: soft, far back, half-time
      if (s === 'b') {
        api.softKick(t, 0.75); api.softKick(T(bar, 2.5), 0.5)
        api.snap(T(bar, 2), 0.45, { verb: 0.6 })
        for (let k = 0; k < 4; k++) api.shaker(T(bar, k + 0.5), 0.22, { pan: -0.25 })
      }
    }
    this.length = T(BARS) + 7
  },
}
SONGS['Velvet Dusk'].length = 0.5 + 52 * 4 * 60 / 72 + 7

/* ============ SLOW EMBERS — 58 bpm, Eb major, dreamy and muffled; it opens but never gets busy ============ */
SONGS['Slow Embers'] = {
  bpm: 58, loudness: -17, verbSecs: 5, verbLevel: 0.7, delayBeats: 1, delayFeedback: 0.38, delayLevel: 0.2,
  wobble: 1.4, warmth: 0.3, tone: 900,
  render(api) {
    const spb = api.spb, T = (bar, beat = 0) => 0.5 + (bar * 4 + beat) * spb, r = rng(23)
    // Ebmaj9 | Gm7 | Cm9 | Abmaj7#11
    const P = [{ c: [55, 58, 62, 65], b: 39 }, { c: [53, 58, 62, 65], b: 43 }, { c: [55, 58, 62, 63, 67], b: 36 }, { c: [55, 60, 62, 63], b: 44 }]
    const BARS = 42, sec = b => b < 4 ? 'intro' : b < 20 ? 'a' : b < 36 ? 'b' : 'outro'
    const MEL = [[[2, 70, 2]], [[0, 69, 1], [1, 67, 3]], [[2, 70, 1], [3, 72, 1]], [[0, 74, 4]], [[2, 77, 2]], [[0, 74, 2], [2, 72, 2]], [[1, 70, 3]], [[0, 67, 4]]]
    api.air(T(0), T(BARS) + 6, 0.012, { cut: 600 })
    api.crackle(T(0), T(BARS) + 6, 0.02)
    api.tone(T(0), 900, 1700, T(19) - T(0)); api.tone(T(19, 3), 1700, 7000, spb); api.tone(T(36), 7000, 1100, T(BARS) - T(36))
    api.fade(T(0), 0.8, 0.8, 0.01); api.fade(T(19, 3), 0.8, 0.95, spb); api.fade(T(38), 0.95, 0, T(BARS) + 5 - T(38))
    for (let bar = 0; bar < BARS; bar++) {
      const s = sec(bar), ch = P[bar % 4], t = T(bar), mi = bar % 8
      api.pad(t, ch.c, 4 * spb, { level: s === 'b' ? 0.045 : 0.04, cut: s === 'b' ? 1600 : 1000, att: 2, rel: 3, verb: 0.8 })
      // slow broken chords on the electric piano
      const v = s === 'intro' ? 0.35 : 0.45
      const order = [0, 1, 2, 3, 2, 1, 3, 2]
      for (let k = 0; k < (s === 'intro' ? 4 : 8); k++) api.ep(T(bar, k * (s === 'intro' ? 1 : 0.5)), ch.c[order[k] % ch.c.length] + (k > 3 ? 12 : 0), v * (k % 2 ? 0.8 : 1), 2 * spb, { verb: 0.6, delay: 0.15 })
      if (s !== 'intro' && s !== 'outro') api.sub(t, ch.b, 3.8 * spb, s === 'b' ? 0.65 : 0.5)
      if (s === 'outro') api.sub(t, ch.b, 3.8 * spb, 0.4 * (1 - (bar - 36) / 6))
      // melody: long notes, only once it opens up
      if (s === 'b') MEL[mi].forEach(([b, m, d]) => api.glass(T(bar, b), m, d * spb, 0.5, { delay: 0.3, verb: 0.7, cut: 2400, att: 0.15, rel: 0.6 }))
      if (s === 'a' && bar % 2 === 1) api.bell(T(bar, 2 + Math.floor(r() * 3)), [70, 74, 77, 79, 82][Math.floor(r() * 5)], 0.3, { delay: 0.5 })
      // a heartbeat of a beat in the open part
      if (s === 'b') { api.softKick(t, 0.6); api.snap(T(bar, 2), 0.35, { verb: 0.7 }); if (bar % 2) api.softKick(T(bar, 3.5), 0.35) }
    }
  },
}
SONGS['Slow Embers'].length = 0.5 + 42 * 4 * 60 / 58 + 7
// Their keys, for the short phrases the game plays over them
Object.assign(SONGS['Glass Lanterns'], { root: 53, scale: 'minor' })
Object.assign(SONGS['Velvet Dusk'], { root: 53, scale: 'minor' })
Object.assign(SONGS['Slow Embers'], { root: 51, scale: 'major' })
module.exports = SONGS
