// Procedural Web Audio engine: punchy combat SFX + dynamic era-evolving BGM!
window.EVO_AUDIO = (() => {
  'use strict';

  let ctx = null;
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

  function tone(freqStart, freqEnd, dur, vol, type = 'triangle', delay = 0) {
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
    osc.connect(gain).connect(ac.destination);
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
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t);
  }

  // Era-specific musical patterns (16-step loops, soft & groovy, never harsh)
  // Era 0 (Stone): Primal tom-drums + warm wooden pentatonic bass
  // Era 1 (Bronze): Heroic marching beat + brass fifths melody
  // Era 2 (Gunpowder): Snappy military snare march + triumphant fife/brass
  const BGM_PATTERNS = [
    {
      stepMs: 175,
      bass: [110, 0, 110, 0, 130.8, 0, 98, 0, 110, 0, 146.8, 0, 130.8, 0, 98, 0],
      lead: [220, 0, 0, 261.6, 293.7, 0, 261.6, 0, 220, 0, 329.6, 0, 293.7, 0, 261.6, 0],
      kick: [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1],
      snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
      leadWave: 'triangle',
      leadVol: 0.026,
    },
    {
      stepMs: 155,
      bass: [146.8, 0, 146.8, 146.8, 174.6, 0, 130.8, 0, 146.8, 0, 196, 0, 174.6, 0, 130.8, 0],
      lead: [293.7, 0, 349.2, 0, 440, 0, 392, 349.2, 329.6, 0, 392, 0, 440, 0, 523.3, 0],
      kick: [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0],
      leadWave: 'sawtooth',
      leadVol: 0.017,
    },
    {
      stepMs: 136,
      bass: [164.8, 0, 164.8, 0, 196, 0, 220, 0, 164.8, 0, 246.9, 0, 220, 0, 196, 0],
      lead: [329.6, 392, 493.9, 0, 587.3, 0, 493.9, 440, 392, 440, 493.9, 0, 659.3, 0, 587.3, 493.9],
      kick: [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0],
      snare: [0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1],
      leadWave: 'triangle',
      leadVol: 0.028,
    },
  ];

  function scheduleBgmStep() {
    if (!bgmActive) return;
    const pat = BGM_PATTERNS[bgmEra] || BGM_PATTERNS[0];
    if (!muted) {
      const i = bgmStep % 16;
      if (pat.kick[i]) tone(bgmEra === 0 ? 118 : 102, 44, 0.13, 0.048, 'sine');
      if (pat.snare[i]) noise(0.065, bgmEra === 2 ? 0.028 : 0.018, bgmEra === 2 ? 2200 : 950);
      if (pat.bass[i]) tone(pat.bass[i], pat.bass[i] * 0.99, 0.16, 0.032, 'triangle');
      if (pat.lead[i]) tone(pat.lead[i], pat.lead[i], 0.18, pat.leadVol, pat.leadWave);
      bgmStep++;
    }
    bgmTimer = setTimeout(scheduleBgmStep, pat.stepMs);
  }

  function startBgm(era = 0) {
    bgmEra = Math.max(0, Math.min(2, era));
    if (bgmActive) return;
    bgmActive = true;
    bgmStep = 0;
    scheduleBgmStep();
  }

  function setBgmEra(era) {
    bgmEra = Math.max(0, Math.min(2, era));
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
