// 服務：播放器。合成旋律與伴奏，或播放使用者自己的音檔。畫面透過 hooks 得知進度。
let ac = null, noise = null;

export class Player {
  /** hooks: tick(位置) 每格畫面；state() 播放或暫停；cue(c) 到了該朗讀的地方；ended() 音檔播完；failed() 音檔放不出來 */
  constructor(hooks) {
    this.hooks = hooks; this.score = null; this.on = false; this.beat = 0; this.rate = 1; this.loop = "off"; this.guide = true; this.read = false;
    this.audio = new Audio(); this.url = this.file = null; this.spinning = false;
    for (const e of ["play", "pause", "ended"]) this.audio.addEventListener(e, () => { this.hooks.state(); if (!this.audio.paused) this.spin(); });
    this.audio.addEventListener("ended", () => this.hooks.ended?.());
    this.audio.addEventListener("timeupdate", () => { if (this.url) this.step(); });   // 分頁在背景時畫面不更新，靠這個維持單句循環
  }
  load(score) { this.clear(); this.score = score; this.beat = 0; }
  clear() { this.pause(); if (this.url) { this.audio.removeAttribute("src"); this.audio.load(); URL.revokeObjectURL(this.url); this.url = this.file = null; } this.timing = false; }
  useFile(file) { this.pause(); if (this.url) URL.revokeObjectURL(this.url); this.file = file; this.url = URL.createObjectURL(file); this.audio.src = this.url; this.audio.playbackRate = this.rate; }

  get playing() { return this.url ? !this.audio.paused : this.on; }
  get spb() { return 60 / (this.score.bpm * this.rate); }
  get pos() { return this.url ? this.audio.currentTime : this.on ? Math.max(this.from, this.from + (ac.currentTime - this.t0) / this.spb) : this.beat; }
  lineAt(b) { const L = this.score.lines; let i = L.length - 1; while (i > 0 && L[i].b > b + 1e-6) i--; return Math.max(0, i); }

  play(from) {
    if (this.url) { if (from != null) this.audio.currentTime = from; this.audio.playbackRate = this.timing ? 1 : this.rate; this.audio.play().catch(e => { if (e?.name !== "AbortError") this.hooks.failed?.(); }); return; }
    if (!this.score?.total) return;
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* 內嵌頁可能不准設定 */ }   // iPhone 靜音模式也能出聲
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); this.silence();
    if (from == null) from = this.beat; if (from >= this.score.total - .05) from = 0;
    const L = this.score.lines[this.lineAt(from)]; [this.a, this.b] = this.loop === "line" ? [L.b, L.b + L.beats] : [0, this.score.total];
    this.bus = ac.createGain(); this.bus.gain.value = .9; this.bus.connect(ac.destination);
    this.from = from; this.t0 = ac.currentTime + .1; this.on = true; this.last = from - .01;
    this.next = this.score.events.findIndex(e => e.b >= from - 1e-6); if (this.next < 0) this.next = this.score.events.length;
    this.timer = setInterval(() => { this.schedule(); this.step(); }, 150); this.schedule(); this.spin(); this.hooks.state();
  }
  pause() { if (this.url) { this.audio.pause(); return; } if (!this.on) return; this.beat = this.pos; this.on = false; this.silence(); this.hooks.state(); }
  stop() { this.pause(); if (this.url) this.audio.currentTime = 0; this.beat = 0; this.hooks.tick(0); }
  /** 改速度或循環時，從現在的位置接著播 */
  refresh() { if (this.url) this.audio.playbackRate = this.rate; else if (this.on) this.play(this.pos); }
  setRate(r) { const at = this.pos, on = this.on; this.rate = r; if (this.url) this.audio.playbackRate = r; else if (on) { this.on = false; this.play(at); } }

  silence() { clearInterval(this.timer); if (!this.bus) return; const b = this.bus; b.gain.cancelScheduledValues(ac.currentTime); b.gain.setTargetAtTime(0, ac.currentTime, .02); setTimeout(() => b.disconnect(), 200); this.bus = null; }
  duck(down) { if (this.bus) this.bus.gain.setTargetAtTime(down ? .3 : .9, ac.currentTime, down ? .05 : .1); }

  spin() { if (this.spinning) return; this.spinning = true; const f = () => { if (!this.playing) { this.spinning = false; return; } this.step(); requestAnimationFrame(f); }; requestAnimationFrame(f); }
  step() {
    if (this.url) return this.hooks.tick(this.audio.currentTime);
    if (!this.on) return; const b = this.pos;
    if (b >= this.b - .002) { if (this.loop === "off") { this.on = false; this.silence(); this.beat = 0; this.hooks.state(); this.hooks.tick(0); } else this.play(this.a); return; }
    if (this.read) for (const c of this.score.cues) if (c.b > this.last && c.b <= b) this.hooks.cue(c);
    this.last = b; this.hooks.tick(b);
  }
  schedule() {
    if (!this.on) return; const until = ac.currentTime + 1.2, ev = this.score.events;
    while (this.next < ev.length) { const e = ev[this.next]; if (e.b >= this.b - 1e-6) break; const t = this.t0 + (e.b - this.from) * this.spb; if (t > until) break; this.fire(e, Math.max(t, ac.currentTime)); this.next++; }
  }
  fire(e, t) {
    const d = (e.d || 0) * this.spb;
    if (e.k === "lead") { if (this.guide) { this.tone(e.m, t, d, "triangle", .3); this.tone(e.m + 12, t, d * .6, "sine", .07); } }
    else if (e.k === "bass") this.tone(e.m, t, d, "triangle", .2);
    else if (e.k === "arp") this.tone(e.m, t, d, "sine", .08);
    else this.hat(t, e.v);
  }
  tone(m, t, d, type, vol) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = 440 * 2 ** ((m - 69) / 12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(vol * .45, t + .013 + Math.min(.3, d * .7)); g.gain.setTargetAtTime(.0001, t + d * .9 + .02, .05);
    o.connect(g).connect(this.bus); o.start(t); o.stop(t + d + .35);
  }
  hat(t, v) {
    if (!noise) { noise = ac.createBuffer(1, 2400, ac.sampleRate); const a = noise.getChannelData(0); for (let i = 0; i < 2400; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / 2400) ** 4; }
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 6000; s.buffer = noise; g.gain.value = .09 * v; s.connect(f).connect(g).connect(this.bus); s.start(t);
  }
}
