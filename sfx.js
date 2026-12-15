class SoundFX {
    constructor() {
      this.ctx = null;
    }
  
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    }
  
    playTone({ freqStart, freqEnd, duration, type = "square", volume = 0.15 }) {
      this.init();
      if (!this.ctx) return;
  
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
  
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  
      osc.connect(gain);
      gain.connect(this.ctx.destination);
  
      osc.start(now);
      osc.stop(now + duration);
    }
  
    playHit(attackName) {
      if (attackName === "LIGHT") {
        this.playTone({ freqStart: 320, freqEnd: 95, duration: 0.08, type: "square", volume: 0.14 });
      } else if (attackName === "MANIFEST OVERDRIVE") {
        this.playTone({ freqStart: 180, freqEnd: 35, duration: 0.38, type: "sawtooth", volume: 0.25 });
        this.playTone({ freqStart: 620, freqEnd: 120, duration: 0.28, type: "square", volume: 0.18 });
      } else {
        // Heavy, Special, or EX impact
        this.playTone({ freqStart: 220, freqEnd: 45, duration: 0.18, type: "sawtooth", volume: 0.2 });
      }
    }
  
    playBlock() {
      this.playTone({ freqStart: 780, freqEnd: 420, duration: 0.07, type: "triangle", volume: 0.16 });
    }
  
    playProjectile() {
      this.playTone({ freqStart: 520, freqEnd: 160, duration: 0.16, type: "sine", volume: 0.16 });
    }
  
    playSuperFlash() {
      this.playTone({ freqStart: 260, freqEnd: 920, duration: 0.25, type: "sawtooth", volume: 0.18 });
    }
  }
  
  const sfx = new SoundFX();
  