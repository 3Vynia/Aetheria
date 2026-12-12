// A small studio in plain JavaScript: sample-accurate synthesis, buses, ping-pong delay, a plate-like reverb,
// sidechain pump, glue compression and a look-ahead limiter. Same API the songs use.
'use strict'
const TAU = Math.PI * 2
const hz = m => 440 * Math.pow(2, (m - 69) / 12)

// ---------- automation: setValueAtTime / linear / exponential ramps / setTarget, Web Audio style ----------
class Env {
  constructor(v = 0) { this.ev = [{ k: 0, t: -1, v }] }
  set(v, t) { this.ev.push({ k: 0, t, v }); return this }
  lin(v, t) { this.ev.push({ k: 1, t, v }); return this }
  exp(v, t) { this.ev.push({ k: 3, t, v: Math.max(v, 1e-5) }); return this }
  target(v, t, tau) { this.ev.push({ k: 2, t, v, tau }); return this }
  // Web Audio names, for the songs
  setValueAtTime(v, t) { return this.set(v, t) }
  linearRampToValueAtTime(v, t) { return this.lin(v, t) }
  exponentialRampToValueAtTime(v, t) { return this.exp(v, t) }
  setTargetAtTime(v, t, tau) { return this.target(v, t, tau) }
  // values for n samples from time t0, one every `step` samples
  render(t0, n, sr, step = 1) {
    const ev = this.ev.slice().sort((a, b) => a.t - b.t || 0)
    const out = new Float32Array(Math.ceil(n / step))
    let idx = 0, cur = ev[0].v, base = cur, baseT = ev[0].t
    for (let j = 0; j < out.length; j++) {
      const x = t0 + (j * step) / sr
      while (idx + 1 < ev.length && ev[idx + 1].t <= x) {
        idx++; const e = ev[idx]
        if (e.k === 0 || e.k === 1 || e.k === 3) cur = e.v
        base = cur; baseT = e.t
      }
      const e = ev[idx], nx = ev[idx + 1]
      if (nx && (nx.k === 1 || nx.k === 3)) {
        const p = (x - baseT) / Math.max(1e-9, nx.t - baseT)
        cur = nx.k === 1 ? base + (nx.v - base) * p : Math.max(base, 1e-5) * Math.pow(nx.v / Math.max(base, 1e-5), p)
      } else if (e.k === 2) {
        cur = e.v + (base - e.v) * Math.exp(-(x - baseT) / e.tau)
      }
      out[j] = cur
    }
    return out
  }
}

// ---------- filters ----------
class Biquad {
  constructor(type, f, q = 0.707, gain = 0, sr = 44100) { this.type = type; this.sr = sr; this.x1 = this.x2 = this.y1 = this.y2 = 0; this.set(f, q, gain) }
  set(f, q = this.q, gain = this.gain) {
    this.q = q; this.gain = gain
    f = Math.min(Math.max(f, 10), this.sr * 0.45)
    const w = TAU * f / this.sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = Math.pow(10, gain / 40)
    let b0, b1, b2, a0, a1, a2
    switch (this.type) {
      case 'lowpass': b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break
      case 'highpass': b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break
      case 'bandpass': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break
      case 'peaking': b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; break
      case 'highshelf': { const sq = 2 * Math.sqrt(A) * al
        b0 = A * ((A + 1) + (A - 1) * c + sq); b1 = -2 * A * ((A - 1) + (A + 1) * c); b2 = A * ((A + 1) + (A - 1) * c - sq)
        a0 = (A + 1) - (A - 1) * c + sq; a1 = 2 * ((A - 1) - (A + 1) * c); a2 = (A + 1) - (A - 1) * c - sq; break }
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0
  }
  p(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y
    return y
  }
}

// ---------- oscillators (band-limited with polyBLEP) ----------
const blep = (t, dt) => t < dt ? (t /= dt, t + t - t * t - 1) : t > 1 - dt ? (t = (t - 1) / dt, t * t + t + t + 1) : 0
class Osc {
  constructor(type, f, sr, detune = 0, phase = Math.random()) { this.type = type; this.sr = sr; this.f = f * Math.pow(2, detune / 1200); this.ph = phase }
  next(f = this.f) {
    const dt = f / this.sr, t = this.ph
    let y
    switch (this.type) {
      case 'sine': y = Math.sin(TAU * t); break
      case 'sawtooth': y = 2 * t - 1 - blep(t, dt); break
      case 'square': y = (t < 0.5 ? 1 : -1) + blep(t, dt) - blep((t + 0.5) % 1, dt); break
      case 'triangle': y = 1 - 4 * Math.abs(t - 0.5); break
    }
    this.ph += dt; if (this.ph >= 1) this.ph -= Math.floor(this.ph)
    return y
  }
}

// ---------- the reverb: a Freeverb-style network with pre-delay ----------
function reverb(inL, inR, sr, size, damp, out, level) {
  const sc = sr / 44100, combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], aps = [556, 441, 341, 225], spread = 23
  const fbk = size, dmp = damp, pre = Math.floor(0.025 * sr)
  const mk = (len) => ({ b: new Float32Array(Math.max(1, Math.floor(len * sc))), i: 0, s: 0 })
  const cl = combs.map(c => mk(c)), cr = combs.map(c => mk(c + spread)), al = aps.map(a => mk(a)), ar = aps.map(a => mk(a + spread))
  const hpL = new Biquad('highpass', 280, 0.7, 0, sr), hpR = new Biquad('highpass', 280, 0.7, 0, sr)
  const comb = (c, x) => { const y = c.b[c.i]; c.s = y * (1 - dmp) + c.s * dmp; c.b[c.i] = x + c.s * fbk; if (++c.i >= c.b.length) c.i = 0; return y }
  const ap = (a, x) => { const bo = a.b[a.i], y = -x + bo; a.b[a.i] = x + bo * 0.5; if (++a.i >= a.b.length) a.i = 0; return y }
  const n = inL.length
  for (let i = 0; i < n; i++) {
    const j = i - pre
    const x = j >= 0 ? (hpL.p(inL[j]) + hpR.p(inR[j])) * 0.015 : 0
    let l = 0, r = 0
    for (let k = 0; k < 8; k++) { l += comb(cl[k], x); r += comb(cr[k], x) }
    for (let k = 0; k < 4; k++) { l = ap(al[k], l); r = ap(ar[k], r) }
    out.L[i] += l * level; out.R[i] += r * level
  }
}

function createStudio(song, sr = 44100) {
  const spb = 60 / song.bpm, N = Math.ceil(song.length * sr)
  const bus = () => ({ L: new Float32Array(N), R: new Float32Array(N) })
  const plain = bus(), pumpG = bus(), bassPump = bus(), drums = bus(), verbIn = bus(), dIn = bus()
  const lpBuses = [], kicks = []
  const master = new Env(song.master ?? 0.9)
  const toneEnv = new Env(song.tone ?? 20000)

  // write a voice (mono or stereo) into a bus at a time, with sends
  function route(o, def, start, L, R, pan = 0) {
    const out = o.out || def, s0 = Math.floor(start * sr)
    const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4)
    const v = o.verb || 0, d = o.delay || 0
    const n = Math.min(L.length, N - s0)
    for (let i = 0; i < n; i++) {
      const j = s0 + i; if (j < 0) continue
      const l = R ? L[i] : L[i] * gl * 1.414, r = R ? R[i] : L[i] * gr * 1.414
      out.L[j] += l; out.R[j] += r
      if (v) { verbIn.L[j] += l * v; verbIn.R[j] += r * v }
      if (d) { dIn.L[j] += l * d; dIn.R[j] += r * d }
    }
  }
  const len = secs => Math.max(1, Math.ceil(secs * sr))
  const STEP = 16

  function lpBus(cut = 20000, to = pumpG, q = 0.7) {
    const b = bus(), f = new Env(cut)
    lpBuses.push({ b, f, to, q })
    return { in: b, f: { frequency: f }, gain: null }
  }

  const api = {
    spb, hz, lpBus, pumpG, bassPump, drums, plain,
    pump(t, depth = 0.45, bass = 0.3) { kicks.push([t, depth, bass]) },
    ep(t, m, vel = 0.6, dur = 1, o = {}) {
      const f = hz(m), n = len(dur + 1.6)
      const mg = new Env(0).set(f * (1.6 + vel * 1.4), t).target(f * 0.35, t, 0.4).render(t, n, sr)
      const tg = new Env(0).set(f * 1.2 * vel, t).target(0, t, 0.03).render(t, n, sr)
      const lvl = 0.16 * vel * (m > 76 ? 0.75 : 1)
      const a = new Env(0).set(0, t).lin(lvl, t + 0.004).target(lvl * 0.25, t + 0.004, 0.9 - Math.min(0.5, (m - 48) / 80)).target(0, t + dur, 0.18).render(t, n, sr)
      const lp = new Biquad('lowpass', 2600 + vel * 2500, 0.7, 0, sr), x = new Float32Array(n)
      let pc = Math.random(), pm = 0, pt = 0
      for (let i = 0; i < n; i++) {
        const fm = f + mg[i] * Math.sin(TAU * pm) + tg[i] * Math.sin(TAU * pt)
        x[i] = lp.p(Math.sin(TAU * pc) * a[i])
        pc += fm / sr; pm += f / sr; pt += f * 14 / sr
      }
      route({ verb: o.verb ?? 0.35, delay: o.delay ?? 0, out: o.out }, pumpG, t, x, null, o.pan ?? (m - 64) / 60)
    },
    bell(t, m, vel = 0.5, o = {}) {
      const f = hz(m), n = len(4)
      const mg = new Env(0).set(f * 2 * vel, t).target(0, t, 0.6).render(t, n, sr)
      const a = new Env(0).set(0, t).lin(0.09 * vel, t + 0.003).target(0, t + 0.003, 0.9).render(t, n, sr)
      const x = new Float32Array(n); let pc = 0, pm = 0
      for (let i = 0; i < n; i++) { x[i] = Math.sin(TAU * pc) * a[i]; pc += (f + mg[i] * Math.sin(TAU * pm)) / sr; pm += f * 3.5 / sr }
      route({ verb: o.verb ?? 0.7, delay: o.delay ?? 0.4, out: o.out }, plain, t, x, null, o.pan ?? 0)
    },
    pad(t, notes, dur, o = {}) {
      const att = o.att ?? 0.9, rel = o.rel ?? 1.8, n = len(dur + rel * 4), cut = o.cut ?? 1400, lvl = o.level ?? 0.05
      const a = new Env(0).set(0, t).lin(lvl, t + att).set(lvl, t + dur).target(0, t + dur, rel).render(t, n, sr)
      const oscs = []
      notes.forEach((m, i) => [-9, 0, 9].forEach((d, j) => oscs.push({ o: new Osc(o.wave || 'sawtooth', hz(m), sr, d + (i % 2 ? 3 : -3)), pan: (j - 1) * 0.6 })))
      const gn = 1 / Math.sqrt(notes.length)
      oscs.forEach(z => { z.gl = Math.cos((z.pan + 1) * Math.PI / 4) * 1.414 * gn; z.gr = Math.sin((z.pan + 1) * Math.PI / 4) * 1.414 * gn })
      const fl = new Biquad('lowpass', cut, o.q ?? 0.9, 0, sr), fr = new Biquad('lowpass', cut, o.q ?? 0.9, 0, sr)
      const vox = o.vox ? [700, 1150, 2600].map((f, k) => [new Biquad('bandpass', f, [4, 5, 6][k], 0, sr), new Biquad('bandpass', f, [4, 5, 6][k], 0, sr)]) : null
      const L = new Float32Array(n), R = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        if (i % STEP === 0) { const c = cut * (1 + 0.25 * Math.sin(TAU * 0.13 * (t + i / sr))); fl.set(c); fr.set(c) }
        let l = 0, r = 0
        for (const z of oscs) { const y = z.o.next(); l += y * z.gl; r += y * z.gr }
        l = fl.p(l); r = fr.p(r)
        if (vox) { let vl = 0, vr = 0; for (const [bl, br] of vox) { vl += bl.p(l); vr += br.p(r) } l = vl * 2.2; r = vr * 2.2 }
        L[i] = l * a[i]; R[i] = r * a[i]
      }
      route({ verb: o.verb ?? 0.55, delay: o.delay ?? 0, out: o.out }, pumpG, t, L, R)
    },
    sub(t, m, dur, vel = 0.8, o = {}) {
      const f = hz(m), n = len(dur + 0.4), lvl = 0.42 * vel
      const a = new Env(0).set(0, t).lin(lvl, t + 0.012).target(lvl * 0.78, t + 0.02, 0.3).set(lvl * 0.78, t + dur).target(0, t + dur, 0.06).render(t, n, sr)
      const s = new Osc('sine', f, sr, 0, 0), tr = new Osc('triangle', f, sr, 0, 0.25), lp = new Biquad('lowpass', o.cut ?? 520, 0.7, 0, sr)
      // the sine part is held fixed and the envelope smoothed, so the change of note stays click-free
      const x = new Float32Array(n)
      for (let i = 0; i < n; i++) x[i] = lp.p((s.next() + tr.next() * 0.35) * a[i])
      route({ out: o.out }, bassPump, t, x, null, 0)
    },
    sawBass(t, m, dur, vel = 0.8, o = {}) {
      const f = hz(m), n = len(dur + 0.25), lvl = 0.2 * vel
      const a = new Env(0).set(0, t).lin(lvl, t + 0.005).set(lvl, t + dur).target(0, t + dur, 0.03).render(t, n, sr)
      const fc = new Env(0).set(200 + (o.cut ?? 1600) * vel, t).target(220, t, o.tau ?? 0.09).render(t, n, sr, STEP)
      const s1 = new Osc('sawtooth', f, sr, -6), s2 = new Osc('sawtooth', f, sr, 6), sb = new Osc('sine', f / 2, sr, 0, 0)
      const lp = new Biquad('lowpass', 400, 4, 0, sr), x = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        if (i % STEP === 0) lp.set(fc[i / STEP | 0])
        x[i] = (lp.p(s1.next() + s2.next()) + sb.next() * 1.3) * a[i]
      }
      route({ out: o.out }, bassPump, t, x, null, 0)
    },
    pluck(t, m, vel = 0.6, o = {}) {
      const f = hz(m), dec = o.decay ?? 0.22, n = len(dec * 6 + 0.05), lvl = 0.085 * vel
      const a = new Env(0).set(0, t).lin(lvl, t + 0.003).target(0, t + 0.003, dec).render(t, n, sr)
      const fc = new Env(0).set(400 + (o.cut ?? 3800) * vel, t).target(350, t, dec * 0.6).render(t, n, sr, STEP)
      const s1 = new Osc('sawtooth', f, sr, -5), s2 = new Osc('square', f, sr, 5), lp = new Biquad('lowpass', 1000, 2.5, 0, sr)
      const x = new Float32Array(n)
      for (let i = 0; i < n; i++) { if (i % STEP === 0) lp.set(fc[i / STEP | 0]); x[i] = lp.p(s1.next() + s2.next() * 0.5) * a[i] }
      route({ verb: o.verb ?? 0.3, delay: o.delay ?? 0.35, out: o.out }, pumpG, t, x, null, o.pan ?? 0)
    },
    glass(t, m, dur, vel = 0.6, o = {}) {
      const f = hz(m), rel = o.rel ?? 0.25, n = len(dur + rel * 5), lvl = 0.11 * vel
      const a = new Env(0).set(0, t).lin(lvl, t + (o.att ?? 0.03)).target(lvl * 0.7, t + 0.05, 0.6).target(0, t + dur, rel)
      const av = a.render(t, n, sr)
      const vib = new Env(0).set(0, t).set(0, t + 0.25).lin(9, t + 0.8).render(t, n, sr, STEP)
      const s = new Osc('triangle', f, sr), s2 = new Osc('sine', f * 2, sr), s3 = new Osc('sine', f, sr, 7)
      const lp = new Biquad('lowpass', o.cut ?? 3600, 0.7, 0, sr), x = new Float32Array(n)
      let k = 1
      for (let i = 0; i < n; i++) {
        if (i % STEP === 0) k = Math.pow(2, vib[i / STEP | 0] * Math.sin(TAU * 5.2 * i / sr) / 1200)
        x[i] = lp.p((s.next(f * k) + s2.next(f * 2 * k) * 0.22 + s3.next(s3.f * k) * 0.5) * av[i])
      }
      route({ verb: o.verb ?? 0.45, delay: o.delay ?? 0.3, out: o.out }, plain, t, x, null, o.pan ?? 0.05)
    },
    saw(t, m, dur, vel = 0.7, o = {}) {
      const f = hz(m), n = len(dur + 0.6), lvl = 0.07 * vel, cut = o.cut ?? 4200
      const a = new Env(0).set(0, t).lin(lvl, t + 0.01).set(lvl, t + dur).target(0, t + dur, 0.12).render(t, n, sr)
      const fc = new Env(1200).set(1200, t).lin(cut, t + 0.08).target(cut * 0.6, t + 0.1, 0.4).render(t, n, sr, STEP)
      const vib = new Env(0).set(0, t).set(0, t + 0.3).lin(12, t + 0.9).render(t, n, sr, STEP)
      const s1 = new Osc('sawtooth', f, sr, -11), s2 = new Osc('sawtooth', f, sr, 11), s3 = new Osc('square', f / 2, sr)
      const lp = new Biquad('lowpass', 1200, 1.2, 0, sr), x = new Float32Array(n)
      let k = 1
      for (let i = 0; i < n; i++) {
        if (i % STEP === 0) { lp.set(fc[i / STEP | 0]); k = Math.pow(2, vib[i / STEP | 0] * Math.sin(TAU * 5.5 * i / sr) / 1200) }
        x[i] = lp.p(s1.next(s1.f * k) + s2.next(s2.f * k) + s3.next() * 0.35) * a[i]
      }
      route({ verb: o.verb ?? 0.35, delay: o.delay ?? 0.22, out: o.out }, plain, t, x, null, o.pan ?? 0)
    },
    stab(t, m, dur, vel = 0.6, o = {}) {
      const f = hz(m), n = len(dur + 0.3), lvl = 0.05 * vel
      const a = new Env(0).set(0, t).lin(lvl, t + 0.006).target(lvl * 0.4, t + 0.01, 0.07).target(0, t + dur, 0.05).render(t, n, sr)
      const os = [-12, -4, 4, 12].map(d => new Osc('sawtooth', f, sr, d)), lp = new Biquad('lowpass', o.cut ?? 2400, 0.8, 0, sr), x = new Float32Array(n)
      for (let i = 0; i < n; i++) { let y = 0; for (const z of os) y += z.next(); x[i] = lp.p(y) * a[i] }
      route({ verb: o.verb ?? 0.3, delay: o.delay ?? 0, out: o.out }, pumpG, t, x, null, o.pan ?? 0)
    },
    // ---- drums ----
    kick(t, vel = 1, o = {}) {
      const n = len(0.55), from = o.from ?? 150, to = o.to ?? 46, sw = o.sweep ?? 0.07, dec = o.decay ?? 0.11, x = new Float32Array(n)
      let ph = 0
      const hp = new Biquad('highpass', 2500, 0.7, 0, sr)
      for (let i = 0; i < n; i++) {
        const tt = i / sr, f = tt < sw ? from * Math.pow(to / from, tt / sw) : to
        const amp = 0.95 * vel * (tt < 0.02 ? 1 : Math.exp(-(tt - 0.02) / dec))
        const click = tt < 0.02 ? hp.p(Math.random() * 2 - 1) * 0.12 * vel * (o.click ?? 1) : 0
        x[i] = Math.sin(TAU * ph) * amp + click; ph += f / sr
      }
      route({}, drums, t, x, null, 0)
      if (o.pump !== false) api.pump(t, o.depth ?? 0.45, o.bassDepth ?? 0.3)
    },
    snare(t, vel = 0.7, o = {}) {
      const n = len(0.45), dec = o.decay ?? 0.06, bp = new Biquad('bandpass', o.f ?? 1900, 0.7, 0, sr), x = new Float32Array(n)
      let ph = 0
      for (let i = 0; i < n; i++) { const tt = i / sr; x[i] = bp.p(Math.random() * 2 - 1) * 0.34 * vel * Math.exp(-tt / dec) * 2.2 + (1 - 4 * Math.abs(ph - 0.5)) * 0.35 * vel * Math.exp(-tt / 0.035); ph = (ph + 190 / sr) % 1 }
      route({ verb: o.verb ?? 0.25 }, drums, t, x, null, o.pan ?? 0)
    },
    clap(t, vel = 0.7, o = {}) {
      const n = len(0.5), lvl = 0.42 * vel, bp = new Biquad('bandpass', 1300, 1.1, 0, sr), x = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        const tt = i / sr
        let e = 0
        for (const d of [0, 0.011, 0.023]) if (tt >= d && tt < d + 0.011) e = Math.max(e, lvl * Math.exp(-(tt - d) / 0.004))
        if (tt >= 0.034) e = Math.max(e, lvl * 0.8 * Math.exp(-(tt - 0.034) / (o.decay ?? 0.07)))
        x[i] = bp.p(Math.random() * 2 - 1) * e * 2.5
      }
      route({ verb: o.verb ?? 0.4 }, drums, t, x, null, o.pan ?? 0)
    },
    hat(t, vel = 0.5, open = false, o = {}) {
      const dec = open ? 0.12 : (o.decay ?? 0.018), n = len(dec * 7), hp = new Biquad('highpass', 7200, 0.7, 0, sr), bp = new Biquad('bandpass', 10500, 0.8, 0, sr), x = new Float32Array(n)
      for (let i = 0; i < n; i++) x[i] = bp.p(hp.p(Math.random() * 2 - 1)) * 0.16 * vel * Math.exp(-i / sr / dec) * 2.5
      route({ verb: o.verb ?? 0.1 }, drums, t, x, null, o.pan ?? 0.18)
    },
    shaker(t, vel = 0.4, o = {}) {
      const n = len(0.16), bp = new Biquad('bandpass', 6500, 1.2, 0, sr), x = new Float32Array(n)
      for (let i = 0; i < n; i++) { const tt = i / sr, e = tt < 0.012 ? tt / 0.012 : Math.exp(-(tt - 0.012) / 0.025); x[i] = bp.p(Math.random() * 2 - 1) * 0.09 * vel * e * 2.5 }
      route({ verb: 0.1 }, drums, t, x, null, o.pan ?? -0.3)
    },
    tick(t, vel = 0.4, o = {}) {
      const f = o.f ?? 1800, n = len(0.05), bp = new Biquad('bandpass', f, 6, 0, sr), s = new Osc('square', f, sr, 0, 0), x = new Float32Array(n)
      for (let i = 0; i < n; i++) x[i] = bp.p(s.next()) * 0.12 * vel * Math.exp(-i / sr / 0.008) * 3
      route({ verb: 0.2, delay: o.delay ?? 0 }, drums, t, x, null, o.pan ?? 0.35)
    },
    tom(t, m, vel = 0.7, o = {}) {
      const f = hz(m), n = len(0.7), x = new Float32Array(n); let ph = 0
      for (let i = 0; i < n; i++) { const tt = i / sr, ff = tt < 0.08 ? f * 1.6 * Math.pow(1 / 1.6, tt / 0.08) : f; x[i] = Math.sin(TAU * ph) * 0.6 * vel * Math.exp(-tt / 0.14); ph += ff / sr }
      route({ verb: 0.3 }, drums, t, x, null, o.pan ?? 0)
    },
    crash(t, vel = 0.6, o = {}) {
      const dec = o.decay ?? 0.7, n = len(dec * 6), hp = new Biquad('highpass', 4200, 0.7, 0, sr), x = new Float32Array(n)
      for (let i = 0; i < n; i++) x[i] = hp.p(Math.random() * 2 - 1) * 0.13 * vel * Math.exp(-i / sr / dec)
      route({ verb: 0.5 }, drums, t, x, null, o.pan ?? -0.2)
    },
    riser(t, dur, vel = 0.6, o = {}) {
      const n = len(dur + 0.15), from = o.from ?? 300, to = o.to ?? 9000, bp = new Biquad('bandpass', from, 2.5, 0, sr), x = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        const p = Math.min(1, i / sr / dur)
        if (i % STEP === 0) bp.set(from * Math.pow(to / from, p))
        const e = i / sr <= dur ? 0.22 * vel * Math.pow(1e-4, 1 - p) * 1 : 0.22 * vel * Math.exp(-(i / sr - dur) / 0.03)
        x[i] = bp.p(Math.random() * 2 - 1) * e * 3
      }
      route({ verb: 0.5 }, plain, t, x, null, 0)
    },
    impact(t, vel = 1) {
      const n = len(3.5), lp = new Biquad('lowpass', 900, 0.7, 0, sr), x = new Float32Array(n), y = new Float32Array(n); let ph = 0
      for (let i = 0; i < n; i++) {
        const tt = i / sr, f = tt < 1.6 ? 90 * Math.pow(28 / 90, tt / 1.6) : 28
        x[i] = Math.sin(TAU * ph) * 0.9 * vel * Math.exp(-tt / 0.6); ph += f / sr
        y[i] = lp.p(Math.random() * 2 - 1) * 0.4 * vel * Math.exp(-tt / 0.35)
      }
      route({}, drums, t, x, null, 0); route({ verb: 0.8 }, drums, t, y, null, 0)
      api.crash(t, vel, { decay: 1.4 })
    },
    air(t, dur, level = 0.02, o = {}) {
      const n = len(dur), cut = o.cut ?? 700, lp = new Biquad('lowpass', cut, 0.5, 0, sr), lp2 = new Biquad('lowpass', cut, 0.5, 0, sr)
      const L = new Float32Array(n), R = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        const tt = i / sr
        if (i % 64 === 0) { const c = cut * (1 + 0.6 * Math.sin(TAU * 0.07 * tt)); lp.set(c); lp2.set(c * 1.1) }
        const e = level * Math.min(1, tt / 4, (dur - tt) / 4) * 3
        L[i] = lp.p(Math.random() * 2 - 1) * e; R[i] = lp2.p(Math.random() * 2 - 1) * e
      }
      route({ verb: 0.3 }, plain, t, L, R)
    },
    fade(t, from, to, dur) { master.set(from, t).lin(to, t + dur) },
    // plucked nylon-ish guitar: Karplus-Strong string with a soft pick and a small body resonance
    guitar(t, m, vel = 0.6, dur = 2, o = {}) {
      const f = hz(m), n = len(dur + 1.2), P = sr / f, D = Math.floor(P), fr = P - D, line = new Float32Array(D + 2)
      const pick = new Biquad('lowpass', 1800 + vel * 2500, 0.7, 0, sr)
      for (let i = 0; i < line.length; i++) line[i] = pick.p(Math.random() * 2 - 1)
      const body = new Biquad('peaking', 220, 1.2, 4, sr), body2 = new Biquad('peaking', 1100, 1.5, 2, sr), x = new Float32Array(n)
      const damp = o.damp ?? 0.996, lvl = 0.22 * vel
      let p = 0, last = 0
      for (let i = 0; i < n; i++) {
        const a = line[p], b = line[(p + 1) % line.length]
        const y = (a * (1 - fr) + b * fr)
        const nv = (y + last) * 0.5 * damp; last = y
        line[p] = nv; p = (p + 1) % line.length
        const rel = i / sr > dur ? Math.exp(-(i / sr - dur) / 0.08) : 1
        x[i] = body2.p(body.p(y)) * lvl * rel
      }
      route({ verb: o.verb ?? 0.4, delay: o.delay ?? 0.15, out: o.out }, pumpG, t, x, null, o.pan ?? -0.25)
    },
    // a singing lead: a breathy vowel with slides between notes and a late vibrato
    voice(t, m, dur, vel = 0.6, o = {}) {
      const f = hz(m), f0 = o.from != null ? hz(o.from) : f, glide = o.glide ?? 0.09, n = len(dur + 0.8), lvl = 0.12 * vel
      const a = new Env(0).set(0, t).lin(lvl, t + 0.05).target(lvl * 0.8, t + 0.1, 0.5).target(0, t + dur, 0.18).render(t, n, sr)
      const vib = new Env(0).set(0, t).set(0, t + 0.35).lin(18, t + 0.9).render(t, n, sr, STEP)
      const s1 = new Osc('sawtooth', f, sr, 0, 0), s2 = new Osc('triangle', f, sr, 4, 0.3)
      const fm = [[800, 5, 1], [1150, 6, 0.6], [2900, 8, 0.25]].map(([ff, q, g]) => [new Biquad('bandpass', ff, q, 0, sr), g])
      const lp = new Biquad('lowpass', 3200, 0.7, 0, sr), x = new Float32Array(n)
      let k = 1
      for (let i = 0; i < n; i++) {
        const tt = i / sr, ff = tt < glide ? f0 * Math.pow(f / f0, tt / glide) : f
        if (i % STEP === 0) k = Math.pow(2, vib[i / STEP | 0] * Math.sin(TAU * 5 * tt) / 1200)
        const src = s1.next(ff * k) * 0.6 + s2.next(ff * k) + (Math.random() * 2 - 1) * 0.05
        let v = 0; for (const [b, g] of fm) v += b.p(src) * g
        x[i] = lp.p(v * 3 + src * 0.08) * a[i]
      }
      route({ verb: o.verb ?? 0.5, delay: o.delay ?? 0.3, out: o.out }, plain, t, x, null, o.pan ?? 0)
    },
    // 808: a long sine bass with a slight drive and optional slide from the previous note
    bass808(t, m, dur, vel = 0.8, o = {}) {
      const f = hz(m), f0 = o.from != null ? hz(o.from) : f, glide = o.glide ?? 0.07, n = len(dur + 0.3), lvl = 0.5 * vel
      const x = new Float32Array(n); let ph = 0
      for (let i = 0; i < n; i++) {
        const tt = i / sr, ff = tt < glide ? f0 * Math.pow(f / f0, tt / glide) : f
        const e = (tt < 0.004 ? tt / 0.004 : Math.exp(-(tt - 0.004) / (o.decay ?? 1.2))) * (tt > dur ? Math.exp(-(tt - dur) / 0.05) : 1)
        x[i] = Math.tanh(Math.sin(TAU * ph) * 1.6) / 1.2 * lvl * e; ph += ff / sr
      }
      route({ out: o.out }, bassPump, t, x, null, 0)
    },
    // master low-pass: the "muffled, then it opens" colour
    tone(t, from, to, dur) { toneEnv.set(from, t).exp(to, t + Math.max(0.01, dur)) },
    softKick(t, vel = 0.7) { api.kick(t, vel * 0.8, { from: 95, to: 42, sweep: 0.05, decay: 0.16, click: 0.15, depth: 0.25, bassDepth: 0.2 }) },
    snap(t, vel = 0.5, o = {}) {
      const n = len(0.3), bp = new Biquad('bandpass', 2400, 1.4, 0, sr), x = new Float32Array(n)
      for (let i = 0; i < n; i++) { const tt = i / sr; x[i] = bp.p(Math.random() * 2 - 1) * 0.35 * vel * (tt < 0.002 ? tt / 0.002 : Math.exp(-(tt - 0.002) / 0.03)) * 2 }
      route({ verb: o.verb ?? 0.55 }, drums, t, x, null, o.pan ?? 0.1)
    },
    crackle(t, dur, level = 0.05) {
      const n = len(dur), L = new Float32Array(n), R = new Float32Array(n), hp = new Biquad('highpass', 1500, 0.7, 0, sr), lp = new Biquad('lowpass', 500, 0.5, 0, sr)
      for (let i = 0; i < n; i++) {
        const hiss = lp.p(Math.random() * 2 - 1) * 0.25
        const pop = Math.random() < 6 / sr ? (Math.random() * 2 - 1) * (Math.random() < 0.1 ? 3 : 1) : 0
        const c = hp.p(pop) * level + hiss * level * 0.3
        if (Math.random() < 0.5) L[i] = c; else R[i] = c
      }
      route({}, plain, t, L, R)
    },
  }

  // ---------- mixdown ----------
  api.mixdown = () => {
    const mix = bus()
    const add = (src, g = 1, gain = null) => { for (let i = 0; i < N; i++) { const k = gain ? gain[i] * g : g; mix.L[i] += src.L[i] * k; mix.R[i] += src.R[i] * k } }
    // filtered buses into their targets (in order of creation, so a bus can feed another created before it)
    for (let k = lpBuses.length - 1; k >= 0; k--) {
      const { b, f, to, q } = lpBuses[k], fv = f.render(0, N, sr, STEP)
      const fl = new Biquad('lowpass', fv[0], q, 0, sr), fr = new Biquad('lowpass', fv[0], q, 0, sr)
      for (let i = 0; i < N; i++) {
        if (i % STEP === 0) { const c = fv[i / STEP | 0]; fl.set(c); fr.set(c) }
        to.L[i] += fl.p(b.L[i]); to.R[i] += fr.p(b.R[i])
      }
    }
    // sidechain gains
    const gp = new Float32Array(N).fill(1), gb = new Float32Array(N).fill(1), tau = spb * 0.16, taub = spb * 0.12
    for (const [t, d, db] of kicks) {
      const s0 = Math.floor(t * sr), hold = Math.floor(0.02 * sr), m = Math.floor(5 * tau * sr)
      for (let i = 0; i < m && s0 + i < N; i++) {
        const x = i < hold ? 0 : (i - hold) / sr
        gp[s0 + i] = Math.min(gp[s0 + i], 1 - d * Math.exp(-x / tau))
        if (db) gb[s0 + i] = Math.min(gb[s0 + i], 1 - db * Math.exp(-x / taub))
      }
    }
    add(pumpG, 1, gp); add(bassPump, 1, gb); add(drums, song.drumLevel ?? 1); add(plain)
    // ping-pong delay
    const D = Math.floor(spb * (song.delayBeats || 0.75) * sr), bl = new Float32Array(D), br = new Float32Array(D)
    const dhp = new Biquad('highpass', 350, 0.7, 0, sr), dlp = new Biquad('lowpass', 3200, 0.7, 0, sr), fb = song.delayFeedback ?? 0.42, dl = song.delayLevel ?? 0.32
    for (let i = 0, p = 0; i < N; i++) {
      const x = dhp.p((dIn.L[i] + dIn.R[i]) * 0.5), oL = bl[p], oR = br[p]
      bl[p] = x + dlp.p(oR) * fb; br[p] = oL; if (++p >= D) p = 0
      mix.L[i] += oL * dl; mix.R[i] += oR * dl; verbIn.L[i] += oL * dl * 0.5; verbIn.R[i] += oR * dl * 0.5
    }
    // reverb
    const secs = song.verbSecs || 3.4, size = Math.min(0.93, 0.62 + secs * 0.07)
    reverb(verbIn.L, verbIn.R, sr, size, 0.35, mix, (song.verbLevel ?? 0.5) * 1.6)
    // master: eq -> glue -> fade -> limiter
    const eq = [new Biquad('peaking', 320, 0.8, -2.5, sr), new Biquad('highshelf', 9000, 0.7, 2, sr)], eqR = [new Biquad('peaking', 320, 0.8, -2.5, sr), new Biquad('highshelf', 9000, 0.7, 2, sr)]
    const mg = master.render(0, N, sr, STEP)
    // tape: gentle wow (slow pitch drift), soft saturation and the master low-pass
    if (song.wobble || song.tone || song.warmth) {
      const W = song.wobble || 0, D = Math.floor(0.03 * sr), bL = new Float32Array(D), bR = new Float32Array(D)
      const tv = toneEnv.render(0, N, sr, STEP), tl = new Biquad('lowpass', tv[0], 0.6, 0, sr), tr = new Biquad('lowpass', tv[0], 0.6, 0, sr)
      const tl2 = new Biquad('lowpass', tv[0], 0.6, 0, sr), tr2 = new Biquad('lowpass', tv[0], 0.6, 0, sr)
      const drive = song.warmth || 0
      for (let i = 0, p = 0; i < N; i++) {
        bL[p] = mix.L[i]; bR[p] = mix.R[i]
        const tt = i / sr, dly = (0.012 + W * (0.0035 * Math.sin(TAU * 0.45 * tt) + 0.0012 * Math.sin(TAU * 2.9 * tt + 1))) * sr
        const rp = p - dly, i0 = Math.floor(rp), fr = rp - i0, a = ((i0 % D) + D) % D, b = (a + 1) % D
        let l = W ? bL[a] * (1 - fr) + bL[b] * fr : mix.L[i], r = W ? bR[a] * (1 - fr) + bR[b] * fr : mix.R[i]
        if (drive) { l = Math.tanh(l * (1 + drive * 3)) / (1 + drive * 1.5); r = Math.tanh(r * (1 + drive * 3)) / (1 + drive * 1.5) }
        if (i % STEP === 0) { const c = tv[i / STEP | 0]; tl.set(c); tr.set(c); tl2.set(c); tr2.set(c) }
        mix.L[i] = tl2.p(tl.p(l)); mix.R[i] = tr2.p(tr.p(r))
        if (++p >= D) p = 0
      }
    }
    const thr = Math.pow(10, -20 / 20), ratio = 2.2, atk = Math.exp(-1 / (0.03 * sr)), relc = Math.exp(-1 / (0.3 * sr))
    let env = 0
    const L = new Float32Array(N), R = new Float32Array(N)
    for (let i = 0; i < N; i++) {
      let l = eq[1].p(eq[0].p(mix.L[i])), r = eqR[1].p(eqR[0].p(mix.R[i]))
      const lev = Math.max(Math.abs(l), Math.abs(r))
      env = lev > env ? atk * env + (1 - atk) * lev : relc * env + (1 - relc) * lev
      const g = env > thr ? Math.pow(env / thr, 1 / ratio - 1) : 1
      const m = mg[i / STEP | 0]
      L[i] = l * g * m; R[i] = r * g * m
    }
    // look-ahead limiter at -1 dBFS (after a rough level match, so it only catches peaks)
    let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]))
    let rms = 0; for (let i = 0; i < N; i += 4) rms += L[i] * L[i] + R[i] * R[i]; rms = Math.sqrt(rms / (N / 2))
    const pre = 0.2 / Math.max(rms, 1e-6), ceil = 0.89, la = Math.floor(0.005 * sr), rel = Math.exp(-1 / (0.12 * sr))
    const need = new Float32Array(N)
    for (let i = 0; i < N; i++) { const p = Math.max(Math.abs(L[i]), Math.abs(R[i])) * pre; need[i] = p > ceil ? ceil / p : 1 }
    // minimum over the look-ahead window, then smooth release
    const gmin = new Float32Array(N); const dq = []
    for (let i = 0; i < N + la; i++) {
      if (i < N) { while (dq.length && need[dq[dq.length - 1]] >= need[i]) dq.pop(); dq.push(i) }
      const j = i - la
      if (j >= 0) { while (dq[0] < j) dq.shift(); gmin[j] = need[dq[0]] }
    }
    let gcur = 1
    for (let i = 0; i < N; i++) { gcur = gmin[i] < gcur ? gmin[i] : rel * gcur + (1 - rel) * gmin[i]; L[i] *= pre * gcur; R[i] *= pre * gcur }
    return { L, R }
  }
  return api
}

module.exports = { createStudio, hz }
