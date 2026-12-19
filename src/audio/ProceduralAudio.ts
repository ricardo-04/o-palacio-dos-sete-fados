import { eventBus } from '../core/EventBus';
import { gameStore } from '../state/gameStore';
import type { GameScreen, LanternLevel } from '../types';

/**
 * Zero-external-asset procedural Web Audio API soundscape & foley synthesizer
 * for *O Palácio dos Sete Fados*.
 *
 * Subscribes to `eventBus` and `gameStore` for live master volume, mute,
 * ambience modulation, tactile foley, and Portuguese folklore telegraphs.
 */
export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverbInput: GainNode | null = null;

  private whiteNoiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;

  private windSource: AudioBufferSourceNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private humOscs: OscillatorNode[] = [];

  private started = false;
  private disposed = false;
  private guitarraTimerId: number | null = null;
  private lastKeyholeSfxTime = 0;

  private unsubscribers: Array<() => void> = [];

  constructor() {
    this.bindSubscriptions();
  }

  /**
   * Initialize and resume AudioContext on a user gesture (e.g., Play click).
   */
  public start(): void {
    if (this.disposed) return;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.buildMasterGraph(this.ctx);
      this.createNoiseBuffers(this.ctx);
      this.startAmbientBed(this.ctx);
      this.scheduleNextGuitarraMotif();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Browser may require another user gesture
      });
    }

    this.started = true;
    this.applyVolumeSettings();
  }

  public dispose(): void {
    this.disposed = true;
    this.started = false;

    if (this.guitarraTimerId !== null) {
      window.clearTimeout(this.guitarraTimerId);
      this.guitarraTimerId = null;
    }

    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];

    try {
      this.windSource?.stop();
    } catch {
      // Ignore already stopped
    }
    try {
      this.windLfo?.stop();
    } catch {
      // Ignore
    }
    for (const osc of this.humOscs) {
      try {
        osc.stop();
      } catch {
        // Ignore
      }
    }
    this.humOscs = [];

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  // ==========================================================================
  // Graph & Noise Buffer Setup
  // ==========================================================================

  private buildMasterGraph(ctx: AudioContext): void {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.18;
    compressor.connect(ctx.destination);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(compressor);

    this.ambienceGain = ctx.createGain();
    this.ambienceGain.gain.value = 0.85;
    this.ambienceGain.connect(this.masterGain);

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = 1.0;
    this.sfxGain.connect(this.masterGain);

    // Spacious stone-palace feedback delay reverb network
    this.reverbInput = ctx.createGain();
    this.reverbInput.gain.value = 0.42;

    const delayL = ctx.createDelay(1.0);
    const delayR = ctx.createDelay(1.0);
    delayL.delayTime.value = 0.19;
    delayR.delayTime.value = 0.27;

    const dampL = ctx.createBiquadFilter();
    dampL.type = 'lowpass';
    dampL.frequency.value = 2600;

    const dampR = ctx.createBiquadFilter();
    dampR.type = 'lowpass';
    dampR.frequency.value = 2300;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.44;
    fbR.gain.value = 0.42;

    const panL = ctx.createStereoPanner();
    const panR = ctx.createStereoPanner();
    panL.pan.value = -0.55;
    panR.pan.value = 0.55;

    this.reverbInput.connect(delayL);
    this.reverbInput.connect(delayR);

    delayL.connect(dampL);
    dampL.connect(panL);
    panL.connect(this.masterGain);
    dampL.connect(fbL);
    fbL.connect(delayR);

    delayR.connect(dampR);
    dampR.connect(panR);
    panR.connect(this.masterGain);
    dampR.connect(fbR);
    fbR.connect(delayL);
  }

  private createNoiseBuffers(ctx: AudioContext): void {
    const length = ctx.sampleRate * 3;

    // White noise
    const white = ctx.createBuffer(1, length, ctx.sampleRate);
    const wData = white.getChannelData(0);
    for (let i = 0; i < length; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    this.whiteNoiseBuffer = white;

    // Pink noise (Paul Kellet's filter)
    const pink = ctx.createBuffer(1, length, ctx.sampleRate);
    const pData = pink.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const wn = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + wn * 0.0555179;
      b1 = 0.99332 * b1 + wn * 0.0750759;
      b2 = 0.969 * b2 + wn * 0.153852;
      b3 = 0.8665 * b3 + wn * 0.3104856;
      b4 = 0.55 * b4 + wn * 0.5329522;
      b5 = -0.7616 * b5 - wn * 0.016898;
      pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + wn * 0.5362) * 0.11;
      b6 = wn * 0.115926;
    }
    this.pinkNoiseBuffer = pink;
  }

  private startAmbientBed(ctx: AudioContext): void {
    if (!this.ambienceGain || !this.pinkNoiseBuffer) return;

    // 1. Subtle Sintra night wind through shuttered palace windows
    const wind = ctx.createBufferSource();
    wind.buffer = this.pinkNoiseBuffer;
    wind.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 310;
    windFilter.Q.value = 3.2;

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.065;
    const windLfoDepth = ctx.createGain();
    windLfoDepth.gain.value = 155;
    windLfo.connect(windLfoDepth);
    windLfoDepth.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.value = 0.09;

    wind.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.ambienceGain);

    wind.start();
    windLfo.start();
    this.windSource = wind;
    this.windLfo = windLfo;

    // 2. Distant low stone room hum (warm dark resonance)
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 135;

    const humGain = ctx.createGain();
    humGain.gain.value = 0.032;
    humFilter.connect(humGain);
    humGain.connect(this.ambienceGain);

    const freqs = [55.0, 55.35, 82.41];
    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(humFilter);
      osc.start();
      this.humOscs.push(osc);
    }
  }

  // ==========================================================================
  // Sparse Melancholic Guitarra Portuguesa Arpeggios
  // ==========================================================================

  private scheduleNextGuitarraMotif(): void {
    if (this.disposed) return;
    const delayMs = 6800 + Math.random() * 6400;
    this.guitarraTimerId = window.setTimeout(() => {
      if (this.disposed) return;
      const state = gameStore.getState();
      if (
        this.isReady() &&
        !state.settings.muted &&
        (state.screen === 'playing' ||
          state.screen === 'inspecting' ||
          state.screen === 'inventory' ||
          state.screen === 'codex')
      ) {
        this.playGuitarraPhrase();
      }
      this.scheduleNextGuitarraMotif();
    }, delayMs);
  }

  private playGuitarraPhrase(): void {
    if (!this.ctx) return;

    // Melancholic D-minor / Fado harmonic minor motifs (Hz)
    const motifs: number[][] = [
      [293.66, 349.23, 440.0, 466.16, 440.0, 349.23], // D4 F4 A4 Bb4 A4 F4
      [220.0, 293.66, 349.23, 554.37, 587.33], // A3 D4 F4 C#5 D5
      [440.0, 466.16, 440.0, 349.23, 329.63, 293.66], // A4 Bb4 A4 F4 E4 D4
      [293.66, 440.0, 523.25, 466.16, 440.0], // D4 A4 C5 Bb4 A4
      [329.63, 349.23, 440.0, 554.37, 440.0], // E4 F4 A4 C#5 A4
    ];

    const motif = motifs[Math.floor(Math.random() * motifs.length)];
    const now = this.ctx.currentTime + 0.05;
    let offset = 0;

    motif.forEach((freq, idx) => {
      const pan = (Math.random() - 0.5) * 0.5;
      const velocity = idx === 0 ? 0.11 : 0.075 + Math.random() * 0.03;
      this.pluckGuitarraNote(freq, now + offset, velocity, pan);
      offset += 0.32 + Math.random() * 0.16;
    });
  }

  /**
   * Synthesizes a shimmering double-course plucked string inspired by
   * the 12-string Portuguese Guitarra (bright metallic attack + warm pear body).
   */
  private pluckGuitarraNote(
    freq: number,
    startTime: number,
    gainLevel: number,
    panValue = 0
  ): void {
    if (!this.ctx || !this.ambienceGain || !this.reverbInput) return;
    const ctx = this.ctx;

    const noteOut = ctx.createGain();
    noteOut.gain.setValueAtTime(0.0001, startTime);
    noteOut.gain.linearRampToValueAtTime(gainLevel, startTime + 0.009);
    noteOut.gain.exponentialRampToValueAtTime(gainLevel * 0.32, startTime + 0.28);
    noteOut.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.3);

    // Bright pick transient decaying into warm wooden resonance
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(Math.min(6200, freq * 9), startTime);
    toneFilter.frequency.exponentialRampToValueAtTime(
      Math.max(480, freq * 2.1),
      startTime + 0.75
    );
    toneFilter.Q.value = 1.4;

    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.value = 340;
    bodyPeak.gain.value = 3.5;

    // Double course strings (slight detune + subtle octave shimmer)
    const oscA = ctx.createOscillator();
    oscA.type = 'triangle';
    oscA.frequency.setValueAtTime(freq, startTime);

    const oscB = ctx.createOscillator();
    oscB.type = 'sawtooth';
    oscB.frequency.setValueAtTime(freq * 1.0022, startTime);
    const oscBGain = ctx.createGain();
    oscBGain.gain.value = 0.28;

    const oscOct = ctx.createOscillator();
    oscOct.type = 'sine';
    oscOct.frequency.setValueAtTime(freq * 2, startTime);
    const oscOctGain = ctx.createGain();
    oscOctGain.gain.setValueAtTime(0.16, startTime);
    oscOctGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.55);

    const panner = ctx.createStereoPanner();
    panner.pan.value = panValue;

    oscA.connect(toneFilter);
    oscB.connect(oscBGain);
    oscBGain.connect(toneFilter);
    oscOct.connect(oscOctGain);
    oscOctGain.connect(toneFilter);

    toneFilter.connect(bodyPeak);
    bodyPeak.connect(noteOut);
    noteOut.connect(panner);
    panner.connect(this.ambienceGain);
    panner.connect(this.reverbInput);

    oscA.start(startTime);
    oscB.start(startTime);
    oscOct.start(startTime);

    const stopAt = startTime + 2.4;
    oscA.stop(stopAt);
    oscB.stop(stopAt);
    oscOct.stop(stopAt);
  }

  // ==========================================================================
  // Store & EventBus Subscriptions
  // ==========================================================================

  private bindSubscriptions(): void {
    let lastVol = -1;
    let lastMuted: boolean | null = null;
    let lastScreen: GameScreen | null = null;

    const unsubStore = gameStore.subscribe((state) => {
      if (
        state.settings.masterVolume !== lastVol ||
        state.settings.muted !== lastMuted ||
        state.screen !== lastScreen
      ) {
        lastVol = state.settings.masterVolume;
        lastMuted = state.settings.muted;
        lastScreen = state.screen;
        this.applyVolumeSettings();
      }
    });
    this.unsubscribers.push(unsubStore);

    this.unsubscribers.push(
      eventBus.on('audio:footstep', (p) => this.playFootstep(p.sprinting, p.crouched, p.surface)),
      eventBus.on('audio:drawer', (p) => this.playDrawerSlide(p.open)),
      eventBus.on('audio:azulejo_slide', (p) => this.playAzulejoSlide(p.solved)),
      eventBus.on('audio:armillary_click', (p) => this.playArmillaryClick(p.ringIndex, p.aligned)),
      eventBus.on('audio:drapes', (p) => this.playDrapesWhoosh(p.closed)),
      eventBus.on('audio:lantern_change', (p) => this.playLanternChange(p.level)),
      eventBus.on('audio:wax_seal', () => this.playWaxSeal()),
      eventBus.on('audio:salt_scatter', () => this.playSaltScatter()),
      eventBus.on('audio:bookcase_rumble', () => this.playBookcaseRumble()),
      eventBus.on('audio:pickup', (p) => this.playPickup(Boolean(p?.isWard))),
      eventBus.on('audio:unlock', () => this.playUnlock()),
      eventBus.on('audio:locked_rattle', () => this.playLockedRattle()),
      eventBus.on('audio:fradinho_keyhole', (p) => this.playFradinhoKeyhole(p.intensity)),
      eventBus.on('audio:fradinho_giggle', (p) => this.playFradinhoGiggle(p.distance)),
      eventBus.on('audio:fradinho_counting', () => this.playFradinhoCounting()),
      eventBus.on('audio:fradinho_pacified', () => this.playFradinhoPacified()),
      eventBus.on('audio:moura_whisper', () => this.playMouraWhisper()),
      eventBus.on('audio:clue_discovered', () => this.playClueDiscovered()),
      eventBus.on('audio:victory_chord', () => this.playVictoryChord())
    );
  }

  private applyVolumeSettings(): void {
    if (!this.ctx || !this.masterGain || !this.ambienceGain) return;
    const { settings, screen } = gameStore.getState();
    const now = this.ctx.currentTime;
    const targetMaster = settings.muted ? 0 : Math.max(0, Math.min(1, settings.masterVolume));
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.04);

    const ambienceScale =
      screen === 'paused' ? 0.35 : screen === 'victory' ? 0.45 : screen === 'title' ? 0.55 : 0.88;
    this.ambienceGain.gain.setTargetAtTime(ambienceScale, now, 0.12);
  }

  private isReady(): boolean {
    if (this.disposed || !this.started || !this.ctx || !this.sfxGain) return false;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx.state === 'running';
  }

  private createNoiseBurst(
    buffer: AudioBuffer | null,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    duration: number,
    peakGain: number,
    startTime: number,
    sendToReverb = false,
    pan = 0
  ): void {
    if (!this.ctx || !this.sfxGain || !buffer) return;
    const ctx = this.ctx;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const maxOffset = Math.max(0.01, buffer.duration - duration - 0.05);
    const offset = Math.random() * maxOffset;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
    }
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.018, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(this.sfxGain);
    if (sendToReverb && this.reverbInput) {
      panner.connect(this.reverbInput);
    }

    src.start(startTime, offset, duration + 0.02);
  }

  // ==========================================================================
  // Tactile Palace Foley Synthesizers
  // ==========================================================================

  private playFootstep(
    sprinting: boolean,
    crouched: boolean,
    surface: 'parquet' | 'stone'
  ): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const vol = crouched ? 0.22 : sprinting ? 0.65 : 0.4;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    // Heel thud
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq = surface === 'parquet' ? 132 * pitchJitter : 96 * pitchJitter;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.075);

    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.0001, now);
    thudGain.gain.linearRampToValueAtTime(vol * 0.45, now + 0.006);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    osc.connect(thudGain);
    thudGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.095);

    if (surface === 'parquet') {
      // Soft wooden parquet creak & scuff
      this.createNoiseBurst(
        this.pinkNoiseBuffer,
        'bandpass',
        520 * pitchJitter,
        360 * pitchJitter,
        2.6,
        0.09,
        vol * 0.32,
        now,
        false,
        (Math.random() - 0.5) * 0.16
      );
    } else {
      // Stone flagstone crisp tap with light room echo
      this.createNoiseBurst(
        this.whiteNoiseBuffer,
        'bandpass',
        1650 * pitchJitter,
        920 * pitchJitter,
        3.0,
        0.065,
        vol * 0.28,
        now,
        true,
        (Math.random() - 0.5) * 0.16
      );
    }
  }

  private playDrawerSlide(open: boolean): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Rose/teak wood friction slide
    this.createNoiseBurst(
      this.pinkNoiseBuffer,
      'bandpass',
      open ? 320 : 540,
      open ? 610 : 280,
      3.4,
      0.26,
      0.34,
      now,
      false
    );

    // Final wooden stop clack
    const clackAt = now + 0.23;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(open ? 210 : 155, clackAt);
    osc.frequency.exponentialRampToValueAtTime(75, clackAt + 0.055);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, clackAt);
    g.gain.exponentialRampToValueAtTime(0.0001, clackAt + 0.065);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(clackAt);
    osc.stop(clackAt + 0.075);
  }

  private playAzulejoSlide(solved: boolean): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Glazed ceramic tile scrape
    this.createNoiseBurst(
      this.whiteNoiseBuffer,
      'bandpass',
      2100,
      2750,
      5.5,
      0.14,
      0.22,
      now,
      true
    );

    // Crisp porcelain clink at slot seat
    const clinkAt = now + 0.11;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1680 + Math.random() * 140, clinkAt);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, clinkAt);
    g.gain.exponentialRampToValueAtTime(0.0001, clinkAt + 0.09);
    osc.connect(g);
    g.connect(this.sfxGain);
    if (this.reverbInput) g.connect(this.reverbInput);
    osc.start(clinkAt);
    osc.stop(clinkAt + 0.1);

    if (solved) {
      // Resonant completion chime
      [587.33, 880.0, 1174.66].forEach((freq, i) => {
        this.pluckGuitarraNote(freq, now + 0.18 + i * 0.1, 0.18, (i - 1) * 0.25);
      });
    }
  }

  private playArmillaryClick(ringIndex: number, aligned: boolean): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const basePitch = 720 + ringIndex * 165;

    // Brass ratchet metallic ping
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(basePitch, now);
    osc.frequency.exponentialRampToValueAtTime(basePitch * 0.88, now + 0.09);

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(basePitch * 2.41, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    const og = ctx.createGain();
    og.gain.setValueAtTime(0.09, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(g);
    overtone.connect(og);
    og.connect(g);
    g.connect(this.sfxGain);
    if (this.reverbInput) g.connect(this.reverbInput);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.12);
    overtone.stop(now + 0.12);

    if (aligned) {
      // Harmonic brass detent bell when ring hits target solstice position
      const bell = ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(basePitch * 1.5, now + 0.04);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.16, now + 0.04);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      bell.connect(bg);
      bg.connect(this.sfxGain);
      if (this.reverbInput) bg.connect(this.reverbInput);
      bell.start(now + 0.04);
      bell.stop(now + 0.68);
    }
  }

  private playDrapesWhoosh(closed: boolean): void {
    if (!this.isReady() || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Heavy crimson velvet sweep
    this.createNoiseBurst(
      this.pinkNoiseBuffer,
      'lowpass',
      closed ? 780 : 520,
      closed ? 190 : 340,
      1.2,
      0.52,
      0.38,
      now,
      true
    );

    // Subtle brass curtain rings clinking along rod
    for (let i = 0; i < 4; i++) {
      const t = now + 0.05 + i * 0.075;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2400 + i * 210 + Math.random() * 90, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.045, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.055);
    }
  }

  private playLanternChange(level: LanternLevel): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Brass wick wheel tick
    const tick = ctx.createOscillator();
    tick.type = 'square';
    tick.frequency.setValueAtTime(level === 'flare' ? 1400 : 950, now);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.07, now);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
    tick.connect(tg);
    tg.connect(this.sfxGain);
    tick.start(now);
    tick.stop(now + 0.03);

    if (level === 'snuffed') {
      // Gentle blow-out puff
      this.createNoiseBurst(this.pinkNoiseBuffer, 'bandpass', 620, 220, 1.5, 0.2, 0.22, now);
    } else if (level === 'low') {
      this.createNoiseBurst(this.pinkNoiseBuffer, 'bandpass', 900, 500, 2.0, 0.12, 0.12, now + 0.02);
    } else if (level === 'standard') {
      this.createNoiseBurst(this.pinkNoiseBuffer, 'bandpass', 420, 960, 1.8, 0.18, 0.2, now + 0.01);
    } else if (level === 'flare') {
      // Dramatic warm oil flare burst + crackle
      this.createNoiseBurst(this.pinkNoiseBuffer, 'bandpass', 340, 1450, 1.2, 0.42, 0.42, now, true);
      for (let i = 0; i < 6; i++) {
        this.createNoiseBurst(
          this.whiteNoiseBuffer,
          'highpass',
          3400 + Math.random() * 2000,
          3400,
          1.0,
          0.025,
          0.14,
          now + 0.04 + i * 0.055
        );
      }
    }
  }

  private playWaxSeal(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Molten crimson wax sizzle hiss
    this.createNoiseBurst(
      this.whiteNoiseBuffer,
      'bandpass',
      3800,
      2100,
      2.2,
      0.38,
      0.24,
      now,
      true
    );

    // Firm brass signet seal press into keyhole
    const pressAt = now + 0.24;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, pressAt);
    osc.frequency.exponentialRampToValueAtTime(58, pressAt + 0.09);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, pressAt);
    g.gain.exponentialRampToValueAtTime(0.0001, pressAt + 0.11);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(pressAt);
    osc.stop(pressAt + 0.12);
  }

  private playSaltScatter(): void {
    if (!this.isReady() || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Cascading coarse Portuguese sea salt crystals across wood & stone
    const grainCount = 18;
    for (let i = 0; i < grainCount; i++) {
      const t = now + (i / grainCount) * 0.34 + Math.random() * 0.04;
      const freq = 3400 + Math.random() * 4200;
      const pan = (Math.random() - 0.5) * 0.9;
      this.createNoiseBurst(
        this.whiteNoiseBuffer,
        'bandpass',
        freq,
        freq * 0.85,
        4.2,
        0.018 + Math.random() * 0.014,
        0.13 + Math.random() * 0.09,
        t,
        false,
        pan
      );
    }
  }

  private playBookcaseRumble(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Heavy stone & oak sliding rumble
    this.createNoiseBurst(
      this.pinkNoiseBuffer,
      'lowpass',
      175,
      95,
      1.8,
      1.85,
      0.58,
      now,
      true
    );

    // Sub-bass architectural resonance
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(54, now);
    sub.frequency.linearRampToValueAtTime(41, now + 1.8);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.28, now + 0.25);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.95);

    // Iron hinge groan
    const groan = ctx.createOscillator();
    groan.type = 'sawtooth';
    groan.frequency.setValueAtTime(118, now + 0.12);
    groan.frequency.exponentialRampToValueAtTime(84, now + 1.45);
    const gf = ctx.createBiquadFilter();
    gf.type = 'bandpass';
    gf.frequency.value = 340;
    gf.Q.value = 5.5;
    const gg = ctx.createGain();
    gg.gain.setValueAtTime(0.0001, now + 0.12);
    gg.gain.linearRampToValueAtTime(0.11, now + 0.45);
    gg.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
    groan.connect(gf);
    gf.connect(gg);
    gg.connect(this.sfxGain);
    if (this.reverbInput) gg.connect(this.reverbInput);
    groan.start(now + 0.12);
    groan.stop(now + 1.6);
  }

  private playPickup(isWard: boolean): void {
    if (!this.isReady() || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (isWard) {
      // Ceremonial Ward discovery chord (D major / tarnished brass bloom)
      [293.66, 440.0, 587.33, 739.99, 880.0].forEach((freq, i) => {
        this.pluckGuitarraNote(freq, now + i * 0.085, 0.2, (i - 2) * 0.22);
      });
    } else {
      // Crisp artefact pickup rustle + delicate chime
      this.createNoiseBurst(this.pinkNoiseBuffer, 'bandpass', 1100, 1600, 2.0, 0.08, 0.15, now);
      this.pluckGuitarraNote(587.33, now + 0.02, 0.12, -0.15);
      this.pluckGuitarraNote(698.46, now + 0.09, 0.11, 0.15);
    }
  }

  private playUnlock(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Two-stage brass skeleton key tumbler click
    [0, 0.13].forEach((offset, i) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 0 ? 1120 : 1480, t);
      osc.frequency.exponentialRampToValueAtTime(i === 0 ? 640 : 880, t + 0.07);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      osc.connect(g);
      g.connect(this.sfxGain!);
      if (this.reverbInput) g.connect(this.reverbInput);
      osc.start(t);
      osc.stop(t + 0.095);
    });
  }

  private playLockedRattle(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    [0, 0.09, 0.19].forEach((offset) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195 + Math.random() * 35, t);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 520;
      f.Q.value = 3.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      osc.connect(f);
      f.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.07);
    });
  }

  // ==========================================================================
  // Portuguese Folklore Telegraphs & Musical Stingers
  // ==========================================================================

  private playFradinhoKeyhole(intensity: number): void {
    if (!this.isReady() || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastKeyholeSfxTime < 0.35) return;
    this.lastKeyholeSfxTime = now;

    const clamped = Math.max(0.2, Math.min(1, intensity));
    // Rhythmic scraping fingernails inside brass keyhole
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.11;
      this.createNoiseBurst(
        this.whiteNoiseBuffer,
        'bandpass',
        2350 + i * 320,
        3450,
        7.0,
        0.065,
        0.16 * clamped,
        t,
        true,
        (Math.random() - 0.5) * 0.3
      );
    }
  }

  private playFradinhoGiggle(distance: number): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const atten = Math.max(0.18, Math.min(1, 1 - distance / 18));
    // Playful eerie mischief pitch-chirps
    const notes = [659.25, 783.99, 698.46, 880.0, 587.33];
    notes.forEach((freq, i) => {
      const t = now + i * 0.088;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.94, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.04);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.88, t + 0.075);

      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = 1450;
      formant.Q.value = 3.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16 * atten, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.082);

      osc.connect(formant);
      formant.connect(g);
      g.connect(this.sfxGain!);
      if (this.reverbInput) g.connect(this.reverbInput);

      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  private playFradinhoCounting(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Frantic counting chirps + spilling grains
    const pitches = [490, 540, 610, 520, 660, 440];
    pitches.forEach((freq, i) => {
      const t = now + i * 0.105;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.82, t + 0.07);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.08);
    });
    this.playSaltScatter();
  }

  private playFradinhoPacified(): void {
    if (!this.isReady() || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Warm relieved Portuguese cadence (D minor resolving into sunlit D major)
    const notes = [293.66, 349.23, 440.0, 587.33, 739.99];
    notes.forEach((freq, i) => {
      this.pluckGuitarraNote(freq, now + i * 0.13, 0.19, (i - 2) * 0.18);
    });
  }

  private playMouraWhisper(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Echoing drowned Ouro Falso water-chimes
    const chimes = [659.25, 987.77, 1318.51, 1479.98];
    chimes.forEach((freq, i) => {
      const t = now + i * 0.14;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.985, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, t + 0.6);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);

      const pan = ctx.createStereoPanner();
      pan.pan.value = i % 2 === 0 ? -0.45 : 0.45;

      osc.connect(g);
      g.connect(pan);
      pan.connect(this.sfxGain!);
      if (this.reverbInput) pan.connect(this.reverbInput);

      osc.start(t);
      osc.stop(t + 1.45);
    });

    // Breathy cisterna water whisper
    this.createNoiseBurst(
      this.pinkNoiseBuffer,
      'bandpass',
      1250,
      780,
      5.0,
      0.85,
      0.16,
      now + 0.05,
      true
    );
  }

  private playClueDiscovered(): void {
    if (!this.isReady() || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Gothic discovery shimmer
    [587.33, 698.46, 880.0, 1108.73].forEach((freq, i) => {
      this.pluckGuitarraNote(freq, now + i * 0.095, 0.16, (i - 1.5) * 0.2);
    });
  }

  private playVictoryChord(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Warm golden Sintra dawn pad (Dmaj9)
    const padFreqs = [146.83, 220.0, 293.66, 369.99, 440.0, 554.37, 659.25];
    padFreqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(600, now);
      lp.frequency.exponentialRampToValueAtTime(2400, now + 1.6);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.065, now + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain!);
      if (this.reverbInput) g.connect(this.reverbInput);

      osc.start(now);
      osc.stop(now + 5.0);
    });

    // Celebratory Guitarra Portuguesa golden arpeggio
    const arp = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66];
    arp.forEach((freq, i) => {
      this.pluckGuitarraNote(freq, now + 0.15 + i * 0.12, 0.2, (i - 3) * 0.16);
    });
  }
}
