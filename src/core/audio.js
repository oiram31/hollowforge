// Sons synthétisés en Web Audio (aucun fichier). Démarre au premier appui.
const SFX = {
  hit: [['square', 180, 90, 0.08, 0.25]], crit: [['square', 300, 80, 0.12, 0.3]], trap: [['sawtooth', 120, 60, 0.15, 0.3]],
  spell: [['sine', 600, 200, 0.3, 0.3], ['triangle', 900, 300, 0.3, 0.15]], possess: [['sine', 220, 880, 0.35, 0.3]],
  soul: [['sine', 660, 1320, 0.4, 0.25]], ui: [['triangle', 500, 500, 0.05, 0.15]], alarm: [['square', 440, 330, 0.25, 0.25]],
  loot_common: [['triangle', 400, 500, 0.1, 0.15]], loot_magic: [['triangle', 500, 700, 0.15, 0.2]], loot_rare: [['triangle', 600, 900, 0.2, 0.25]],
  loot_legendary: [['sawtooth', 220, 880, 0.6, 0.3], ['sine', 440, 1760, 0.8, 0.25], ['triangle', 330, 1320, 0.7, 0.2]],
  win: [['triangle', 392, 784, 0.5, 0.3]], lose: [['sawtooth', 200, 60, 0.8, 0.3]],
};

export const audio = {
  ctx: null, sfxGain: null, musicGain: null, vol: { music: 0.5, sfx: 0.7 }, drone: null, intensity: 0, last: {},
  unlock() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    this.ctx = new AudioContext();
    this.sfxGain = this.ctx.createGain(); this.sfxGain.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain(); this.musicGain.connect(this.ctx.destination);
    this.setVolumes(this.vol.music, this.vol.sfx);
    this.startMusic();
  },
  setVolumes(m, s) { this.vol = { music: m, sfx: s }; if (this.ctx) { this.musicGain.gain.value = m * 0.25; this.sfxGain.gain.value = s * 0.5; } },
  play(name) {
    if (!this.ctx || !SFX[name]) return;
    const now = this.ctx.currentTime;
    if (this.last[name] && now - this.last[name] < 0.05) return; // anti-cacophonie
    this.last[name] = now;
    for (const [type, f0, f1, dur, vol] of SFX[name]) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
      g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g); g.connect(this.sfxGain); o.start(now); o.stop(now + dur + 0.02);
    }
  },
  startMusic() {
    const c = this.ctx;
    // bourdon grave
    for (const f of [55, 82.4]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; o.connect(lp); lp.connect(this.musicGain); o.start(); }
    // quelques notes en boucle (gamme mineure), plus serrées en raid
    const notes = [220, 261.6, 293.7, 329.6, 349.2, 392];
    let k = 0;
    const tick = () => {
      const now = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.value = notes[(k * 5 + (k >> 2)) % notes.length] / (k % 3 ? 1 : 2); k++;
      g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.25 + this.intensity * 0.2, now + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      o.connect(g); g.connect(this.musicGain); o.start(now); o.stop(now + 1.3);
      setTimeout(tick, this.intensity ? 450 : 1100);
    };
    tick();
  },
  vibrate(ms) { if (navigator.vibrate && this.vibrateOn) navigator.vibrate(ms); },
};
