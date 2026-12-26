/** 音效與音樂全部用 Web Audio 即時合成，沒有外部音檔，也就沒有授權問題 */
export type Sfx = 'build' | 'del' | 'got' | 'order' | 'err' | 'tick' | 'floor'
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
/** 八小節循環：和弦根音與旋律（MIDI 音高，0 是休止） */
const BASS = [48, 45, 41, 43, 48, 45, 50, 43], CH = [[60, 64, 67], [57, 60, 64], [57, 60, 65], [59, 62, 67], [60, 64, 67], [57, 60, 64], [57, 62, 65], [59, 62, 67]]
const TUNE = [76, 0, 74, 72, 0, 67, 0, 0, 72, 0, 69, 67, 0, 64, 0, 0, 69, 0, 72, 74, 0, 72, 0, 0, 74, 0, 71, 0, 67, 0, 0, 0, 76, 0, 79, 76, 0, 72, 0, 0, 72, 0, 76, 72, 0, 69, 0, 0, 74, 0, 77, 74, 0, 72, 69, 0, 71, 0, 74, 0, 79, 0, 0, 0]
export class Sound {
  music = true; sfx = true; private c: AudioContext | null = null; private mg!: GainNode; private sg!: GainNode; private at = 0; private step = 0; private last = new Map<Sfx, number>(); private id = 0
  /** 瀏覽器規定要先有操作才能發聲 */
  wake() { try { if (!this.c) { const c = (this.c = new AudioContext()), out = c.createDynamicsCompressor(); out.connect(c.destination); this.mg = c.createGain(); this.sg = c.createGain(); this.mg.connect(out); this.sg.connect(out); this.id = window.setInterval(() => this.tune(), 200); this.apply() } if (this.c.state === 'suspended' && !document.hidden) void this.c.resume() } catch { this.c = null } }
  apply() { if (!this.c) return; const t = this.c.currentTime; this.mg.gain.setTargetAtTime(this.music ? 0.32 : 0, t, 0.03); this.sg.gain.setTargetAtTime(this.sfx ? 0.55 : 0, t, 0.02) }
  /** 切到背景或播廣告時整個停下來 */
  hold(on: boolean) { if (!this.c) return; if (on) void this.c.suspend(); else void this.c.resume() }
  get state() { return this.c ? { ctx: this.c.state, music: this.music, sfx: this.sfx, played: [...this.last.keys()] } : null }
  private note(to: GainNode, f: number, t: number, len: number, vol: number, type: OscillatorType = 'sine', f2 = f) { const c = this.c!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + 0.02) }
  private noise(t: number, len: number, vol: number, fq: number) { const c = this.c!, n = Math.ceil(c.sampleRate * len), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = fq; g.gain.value = vol; s.connect(f).connect(g).connect(this.sg); s.start(t) }
  play(k: Sfx) {
    const now = performance.now(), gap = k === 'got' ? 350 : 60; if (now - (this.last.get(k) ?? -1e9) < gap) return; this.last.set(k, now); const c = this.c; if (!c || !this.sfx || c.state !== 'running') return; const t = c.currentTime + 0.01, N = (n: number, d: number, l: number, v: number, w: OscillatorType = 'triangle') => this.note(this.sg, hz(n), t + d, l, v, w)
    if (k === 'build') { this.note(this.sg, 170, t, 0.16, 0.7, 'sine', 70); this.noise(t, 0.16, 0.5, 900); N(76, 0.09, 0.18, 0.18) } else if (k === 'floor') { this.note(this.sg, 150, t, 0.15, 0.6, 'sine', 70); for (const [i, n] of [67, 72, 76].entries()) N(n, 0.06 + i * 0.07, 0.2, 0.2) }
    else if (k === 'del') { this.noise(t, 0.32, 0.7, 600); this.note(this.sg, 130, t, 0.28, 0.4, 'triangle', 48) } else if (k === 'got') { N(79, 0, 0.12, 0.14); N(84, 0.06, 0.16, 0.12) } else if (k === 'err') { N(58, 0, 0.12, 0.2, 'square'); N(53, 0.11, 0.18, 0.2, 'square') } else if (k === 'tick') N(84, 0, 0.05, 0.12)
    else for (const [i, n] of [60, 64, 67, 72, 76, 79, 84].entries()) { N(n, i * 0.09, 0.5, 0.26); if (i > 3) N(n - 12, i * 0.09, 0.6, 0.12, 'sine') }
  }
  private tune() {
    const c = this.c; if (!c || c.state !== 'running') return; const d = 60 / 96 / 2; if (this.at < c.currentTime) this.at = c.currentTime + 0.1; if (!this.music) { this.at = 0; return }
    while (this.at < c.currentTime + 0.7) { const s = this.step % 64, bar = s >> 3, b = s & 7, q = CH[bar]!, sw = b % 2 ? d * 0.12 : 0, t = this.at + sw; if (b === 0 || b === 5) this.note(this.mg, hz(BASS[bar]!), t, 0.5, 0.34, 'triangle'); if (b % 2) this.note(this.mg, hz(q[(b >> 1) % 3]!), t, 0.32, 0.13, 'sine'); const m = TUNE[s]!; if (m && Math.floor(this.step / 64) % 3 !== 2) { this.note(this.mg, hz(m), t, 0.55, 0.2, 'sine'); this.note(this.mg, hz(m + 12), t, 0.16, 0.05, 'sine') } this.at += d; this.step++ }
  }
}
export const sound = new Sound()
