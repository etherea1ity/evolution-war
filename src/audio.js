// Procedural Web Audio engine: punchy combat SFX + dynamic era-evolving BGM!
window.EVO_AUDIO = (() => {
  'use strict';

  let ctx = null;
  let masterOut = null;
  let muted = false;
  const lastPlayed = {};

  // Dynamic BGM state
  let bgmTimer = null;
  let bgmEra = 0;
  let bgmStep = 0;
  let bgmActive = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      // Route all SFX & BGM through a gentle master compressor + gain so big battles stay punchy and NEVER clip!
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;
      const master = ctx.createGain();
      master.gain.value = 0.86;
      comp.connect(master).connect(ctx.destination);
      masterOut = comp;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx.state === 'running' ? ctx : null;
  }

  function throttle(key, minGap) {
    const now = performance.now();
    if (now - (lastPlayed[key] || 0) < minGap) return false;
    lastPlayed[key] = now;
    return true;
  }

  function tone(freqStart, freqEnd, dur, vol, type = 'triangle', delay = 0, filterFreq = 0) {
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (filterFreq > 0) {
      const flt = ac.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(filterFreq, t);
      osc.connect(flt).connect(gain).connect(masterOut || ac.destination);
    } else {
      osc.connect(gain).connect(masterOut || ac.destination);
    }
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq = 1200, delay = 0) {
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const bufferSize = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(masterOut || ac.destination);
    src.start(t);
  }

  // 7-Era Japanese-Flavored Musical Patterns (16-step loops, soft & atmospheric, never harsh!)
  // Era 0 (绳文石器): Primal taiko tom-drums + warm wooden pentatonic bass
  // Era 1 (弥生青铜): Resonant bronze bell fifths + heroic stride
  // Era 2 (战国武士): Brisk taiko battle drums + plucked shamisen Yo-scale pentatonic
  // Era 3 (幕末铁炮): Snappy military snare march + crisp fife melody
  // Era 4 (大正钢铁): Heavy industrial driving bass + brass march
  // Era 5 (现代防卫): Tactical rhythmic pulse + tight percussion
  // Era 6 (浮世神域): Ethereal Hirajoshi pentatonic chimes & floating shrine resonance
  const BGM_PATTERNS = [
    {
      stepMs: 180,
      bass: [110, 0, 110, 0, 130.8, 0, 98, 0, 110, 0, 146.8, 0, 130.8, 0, 98, 0],
      lead: [220, 0, 0, 261.6, 293.7, 0, 261.6, 0, 220, 0, 329.6, 0, 293.7, 0, 261.6, 0],
      kick: [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1],
      snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
      leadWave: 'triangle',
      leadVol: 0.024,
    },
    {
      stepMs: 164,
      bass: [146.8, 0, 146.8, 0, 164.8, 0, 130.8, 0, 146.8, 0, 196, 0, 164.8, 0, 130.8, 0],
      lead: [293.7, 0, 329.6, 0, 440, 0, 392, 0, 329.6, 0, 392, 0, 440, 0, 523.3, 0],
      kick: [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0],
      leadWave: 'triangle',
      leadVol: 0.026,
    },
    {
      // Sengoku Samurai: Driving taiko + Yo-scale (D E G A B) plucked shamisen energy!
      stepMs: 146,
      bass: [146.8, 0, 146.8, 164.8, 196, 0, 146.8, 0, 146.8, 0, 220, 0, 196, 0, 164.8, 0],
      lead: [293.7, 329.6, 392, 0, 440, 0, 392, 329.6, 293.7, 0, 440, 493.9, 587.3, 0, 440, 392],
      kick: [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
      snare: [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0],
      leadWave: 'sawtooth',
      leadVol: 0.015,
    },
    {
      // Bakumatsu Gunpowder: Military snare + triumphant fife march
      stepMs: 138,
      bass: [164.8, 0, 164.8, 0, 196, 0, 220, 0, 164.8, 0, 246.9, 0, 220, 0, 196, 0],
      lead: [329.6, 392, 493.9, 0, 587.3, 0, 493.9, 440, 392, 440, 493.9, 0, 659.3, 0, 587.3, 493.9],
      kick: [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0],
      snare: [0, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1],
      leadWave: 'triangle',
      leadVol: 0.026,
    },
    {
      // Taisho Steel Industrial: Heavy rhythmic march + brassy low-end
      stepMs: 134,
      bass: [110, 110, 0, 110, 130.8, 0, 146.8, 0, 110, 110, 0, 164.8, 146.8, 0, 130.8, 0],
      lead: [220, 0, 261.6, 293.7, 329.6, 0, 293.7, 0, 329.6, 0, 392, 0, 440, 0, 329.6, 0],
      kick: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
      snare: [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0],
      leadWave: 'sawtooth',
      leadVol: 0.015,
    },
    {
      // Modern Armor: Tight tactical pulse
      stepMs: 128,
      bass: [98, 0, 98, 98, 116.5, 0, 130.8, 0, 98, 0, 146.8, 0, 130.8, 0, 116.5, 0],
      lead: [392, 0, 466.2, 0, 523.3, 0, 466.2, 392, 349.2, 0, 392, 0, 587.3, 0, 523.3, 0],
      kick: [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1],
      leadWave: 'triangle',
      leadVol: 0.024,
    },
    {
      // Ukiyo-e Surreal: Ethereal Hirajoshi scale (A B C E F) shrine chimes!
      stepMs: 158,
      bass: [110, 0, 0, 164.8, 0, 0, 130.8, 0, 110, 0, 0, 174.6, 0, 0, 164.8, 0],
      lead: [440, 0, 493.9, 523.3, 0, 659.3, 0, 523.3, 698.5, 0, 659.3, 0, 523.3, 493.9, 440, 0],
      kick: [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      leadWave: 'sine',
      leadVol: 0.028,
    },
  ];

  function scheduleBgmStep() {
    if (!bgmActive) return;
    const pat = BGM_PATTERNS[bgmEra] || BGM_PATTERNS[0];
    if (!muted && (typeof document === 'undefined' || !document.hidden)) {
      const i = bgmStep % 16;
      if (pat.kick[i]) tone(bgmEra === 0 ? 118 : bgmEra === 6 ? 92 : 104, 44, 0.13, 0.044, 'sine');
      if (pat.snare[i]) {
        if (bgmEra === 0) noise(0.032, 0.018, 1450); // Crisp primal wooden hyoshigi clack!
        else noise(0.062, bgmEra >= 3 && bgmEra <= 5 ? 0.024 : 0.016, bgmEra >= 3 ? 2100 : 1050);
      }
      if (pat.bass[i]) tone(pat.bass[i], pat.bass[i] * 0.99, 0.16, 0.030, 'triangle');
      if (pat.lead[i]) {
        if (bgmEra === 2) {
          // Lowpass-filtered plucked shamisen resonance for Sengoku Samurai!
          tone(pat.lead[i], pat.lead[i] * 0.996, 0.115, 0.022, 'sawtooth', 0, 1750);
        } else {
          tone(pat.lead[i], pat.lead[i], bgmEra === 6 ? 0.28 : 0.17, pat.leadVol, pat.leadWave, 0, bgmEra === 4 ? 1600 : 0);
          if (bgmEra === 1 && (i === 0 || i === 8)) {
            tone(pat.lead[i] * 1.5, pat.lead[i] * 1.5, 0.26, 0.014, 'sine'); // Subtle bronze ceremonial bell chime!
          }
        }
      }
      bgmStep++;
    }
    bgmTimer = setTimeout(scheduleBgmStep, pat.stepMs);
  }

  function startBgm(era = 0) {
    bgmEra = Math.max(0, Math.min(BGM_PATTERNS.length - 1, era));
    if (bgmActive) return;
    bgmActive = true;
    bgmStep = 0;
    scheduleBgmStep();
  }

  function setBgmEra(era) {
    bgmEra = Math.max(0, Math.min(BGM_PATTERNS.length - 1, era));
  }

  function stopBgm() {
    bgmActive = false;
    if (bgmTimer) {
      clearTimeout(bgmTimer);
      bgmTimer = null;
    }
  }

  function play(kind) {
    if (muted) return;
    switch (kind) {
      case 'spawn':
        if (!throttle('spawn', 60)) return;
        tone(220, 320, 0.09, 0.07, 'triangle');
        break;
      case 'hit':
        if (!throttle('hit', 55)) return;
        tone(170, 68, 0.09, 0.08, 'triangle');
        noise(0.06, 0.05, 900);
        break;
      case 'woodHit':
        if (!throttle('woodHit', 55)) return;
        tone(240, 92, 0.075, 0.085, 'triangle', 0, 1100);
        noise(0.042, 0.045, 760);
        break;
      case 'shieldClink':
        if (!throttle('shieldClink', 65)) return;
        tone(1480, 980, 0.085, 0.055, 'triangle', 0, 2600);
        tone(2220, 1860, 0.07, 0.032, 'sine', 0.01);
        break;
      case 'armorClink':
        if (!throttle('armorClink', 70)) return;
        tone(960, 620, 0.08, 0.05, 'triangle', 0, 2200);
        noise(0.04, 0.032, 2400);
        break;
      case 'sword':
        if (!throttle('sword', 60)) return;
        tone(1320, 480, 0.09, 0.055, 'sawtooth', 0, 2800);
        noise(0.055, 0.05, 3400);
        break;
      case 'sling':
        if (!throttle('sling', 65)) return;
        tone(340, 640, 0.08, 0.04, 'sine');
        noise(0.05, 0.035, 1600);
        break;
      case 'catapult':
        if (!throttle('catapult', 90)) return;
        tone(145, 290, 0.11, 0.08, 'triangle', 0, 900);
        noise(0.10, 0.065, 820);
        break;
      case 'bombThrow':
        if (!throttle('bombThrow', 80)) return;
        tone(280, 520, 0.09, 0.048, 'sine');
        noise(0.09, 0.048, 2800);
        break;
      case 'castleHit':
        if (!throttle('castleHit', 85)) return;
        tone(128, 46, 0.16, 0.12, 'triangle', 0, 680);
        noise(0.11, 0.085, 620);
        break;
      case 'warn':
        if (!throttle('warn', 220)) return;
        tone(330, 310, 0.18, 0.095, 'triangle', 0, 1400);
        tone(294, 246, 0.24, 0.095, 'triangle', 0.16, 1200);
        break;
      case 'coin':
        tone(880, 1320, 0.08, 0.075, 'sine', 0);
        tone(1320, 1760, 0.11, 0.065, 'triangle', 0.055);
        break;
      case 'ink_chime':
        if (!throttle('ink_chime', 70)) return;
        tone(880, 1320, 0.14, 0.045, 'sine');
        tone(1320, 1760, 0.16, 0.03, 'triangle', 0.04);
        break;
      case 'heavyHit':
        if (!throttle('heavyHit', 75)) return;
        tone(135, 42, 0.17, 0.14, 'sawtooth');
        noise(0.12, 0.10, 650);
        break;
      case 'arrow':
        if (!throttle('arrow', 65)) return;
        tone(560, 260, 0.08, 0.045, 'sine');
        break;
      case 'musket':
        if (!throttle('musket', 70)) return;
        noise(0.12, 0.12, 2400);
        tone(260, 75, 0.09, 0.07, 'square');
        break;
      case 'cannon':
        if (!throttle('cannon', 110)) return;
        tone(110, 34, 0.34, 0.18, 'sawtooth');
        noise(0.28, 0.18, 520);
        break;
      case 'explosion':
        if (!throttle('explosion', 85)) return;
        tone(95, 28, 0.32, 0.16, 'triangle');
        noise(0.30, 0.18, 680);
        break;
      case 'boss':
        tone(110, 82, 0.45, 0.16, 'sawtooth', 0);
        tone(82, 65, 0.55, 0.16, 'sawtooth', 0.25);
        break;
      case 'upgrade':
        tone(340, 520, 0.12, 0.09, 'triangle');
        tone(520, 680, 0.14, 0.08, 'sine', 0.07);
        break;
      case 'build':
        tone(190, 290, 0.11, 0.11, 'square');
        tone(290, 440, 0.15, 0.09, 'triangle', 0.08);
        break;
      case 'evolve':
        tone(261.6, 261.6, 0.16, 0.13, 'triangle', 0.00);
        tone(329.6, 329.6, 0.16, 0.13, 'triangle', 0.11);
        tone(392.0, 392.0, 0.18, 0.14, 'triangle', 0.22);
        tone(523.3, 535.0, 0.55, 0.17, 'sawtooth', 0.33);
        tone(130.8, 65.4, 0.45, 0.14, 'triangle', 0.0);
        break;
      case 'special':
        tone(420, 160, 0.38, 0.12, 'sawtooth');
        noise(0.25, 0.10, 1200, 0.05);
        break;
      case 'win':
        [262, 330, 392, 523, 659].forEach((f, i) => tone(f, f * 1.01, 0.28, 0.12, 'triangle', i * 0.1));
        break;
      case 'lose':
        [280, 235, 195, 145].forEach((f, i) => tone(f, f * 0.92, 0.28, 0.11, 'sawtooth', i * 0.13));
        break;
      default:
        tone(300, 240, 0.06, 0.05, 'sine');
    }
  }

  return {
    play,
    startBgm,
    setBgmEra,
    stopBgm,
    unlock: () => ensure(),
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted: () => muted,
  };
})();
