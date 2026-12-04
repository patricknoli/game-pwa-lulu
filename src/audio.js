// Web Audio API kid-friendly sound effects + gentle melody + pt-BR Web Speech narrator

class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = true;
    this.voiceOn = true;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration = 0.14, type = 'sine', volume = 0.16, slideTo = null, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump(high = false) {
    if (high) {
      this.playTone(340, 0.22, 'triangle', 0.2, 760);
      this.playTone(520, 0.16, 'sine', 0.12, 920, 0.05);
    } else {
      this.playTone(280, 0.16, 'triangle', 0.18, 560);
    }
  }

  playBounce() {
    this.playTone(220, 0.28, 'sine', 0.22, 680);
    this.playTone(440, 0.2, 'triangle', 0.14, 880, 0.06);
  }

  playCollect() {
    this.playTone(587.33, 0.1, 'sine', 0.18);
    this.playTone(880, 0.18, 'triangle', 0.16, null, 0.07);
  }

  playWildCat() {
    // Magical chime + playful meow sweep
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.playTone(n, 0.16, 'triangle', 0.14, null, i * 0.055));
    // Playful kitty "miau"
    this.playTone(620, 0.14, 'sine', 0.16, 860, 0.2);
    this.playTone(860, 0.18, 'sine', 0.14, 520, 0.34);
  }

  playSonicScream() {
    // Musical bright supersonic ring waves
    this.playTone(520, 0.45, 'sawtooth', 0.11, 1180);
    this.playTone(780, 0.42, 'triangle', 0.16, 1560, 0.04);
    this.playTone(1040, 0.35, 'sine', 0.15, 620, 0.15);
  }

  playMackenzie() {
    // Happy playful double bark + super spring!
    this.playTone(300, 0.09, 'sawtooth', 0.13, 460, 0);
    this.playTone(420, 0.08, 'triangle', 0.12, 260, 0.06);
    this.playTone(340, 0.1, 'sawtooth', 0.13, 520, 0.16);
    this.playTone(260, 0.32, 'sine', 0.18, 840, 0.24);
  }

  playBaco() {
    // Magical kitty meow + sparkly ghost shimmer
    this.playTone(680, 0.14, 'sine', 0.15, 920, 0);
    this.playTone(920, 0.16, 'sine', 0.13, 580, 0.12);
    [784, 987.77, 1174.66, 1567.98].forEach((n, i) => {
      this.playTone(n, 0.18, 'sine', 0.11, null, 0.1 + i * 0.06);
    });
  }

  playBreak() {
    this.playTone(190, 0.14, 'square', 0.14, 70);
    this.playTone(420, 0.12, 'triangle', 0.14, 180, 0.03);
    this.playTone(740, 0.12, 'sine', 0.1, 980, 0.07);
  }

  playRescue() {
    // Gentle cloud puff rescue (never scary!)
    this.playTone(440, 0.18, 'sine', 0.14, 660);
    this.playTone(554, 0.2, 'sine', 0.12, 880, 0.09);
  }

  playClick() {
    this.playTone(520, 0.07, 'sine', 0.14, 660);
  }

  playEmptyPower() {
    this.playTone(300, 0.1, 'sine', 0.12, 220);
  }

  playWin() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.12, 0.24, 0.36, 0.54, 0.68];
    melody.forEach((n, i) => {
      this.playTone(n, i === melody.length - 1 ? 0.45 : 0.16, 'triangle', 0.18, null, times[i]);
    });
  }

  playCardUnlock() {
    // Sparkling celebratory chime when earning a collectible card!
    const notes = [659.25, 783.99, 987.77, 1318.51];
    notes.forEach((n, i) => {
      this.playTone(n, i === notes.length - 1 ? 0.36 : 0.14, 'triangle', 0.16, null, i * 0.08);
    });
  }

  startMusic() {
    if (this.musicTimer) return;
    const notes = [
      392.0, 440.0, 523.25, 440.0,
      392.0, 329.63, 392.0, 0,
      440.0, 523.25, 587.33, 523.25,
      440.0, 392.0, 329.63, 0
    ];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.musicOn) return;
      if (!this.ctx || this.ctx.state !== 'running') return;
      const n = notes[this.musicStep % notes.length];
      this.musicStep++;
      if (n > 0) {
        this.playTone(n, 0.24, 'sine', 0.045);
      }
    }, 340);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopSpeech();
    return this.muted;
  }

  speak(text) {
    if (this.muted || !this.voiceOn) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'pt-BR';
      utter.rate = 0.96;
      utter.pitch = 1.12;
      const voices = window.speechSynthesis.getVoices();
      const ptVoice =
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('pt-br')) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('pt'));
      if (ptVoice) utter.voice = ptVoice;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore if speech synthesis is unavailable
    }
  }

  stopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }
}

export const sound = new SoundManager();
