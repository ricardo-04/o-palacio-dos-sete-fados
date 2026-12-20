import { eventBus } from '../core/EventBus';
import { gameStore } from '../state/gameStore';
import type { GameScreen, LanternLevel, RoomId } from '../types';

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
  private waterSource: AudioBufferSourceNode | null = null;
  private waterLfo: OscillatorNode | null = null;
  private waterGain: GainNode | null = null;
  private humOscs: OscillatorNode[] = [];

  private started = false;
  private disposed = false;
  private guitarraTimerId: number | null = null;
  private lastKeyholeSfxTime = 0;
  private lastCocaSpringTime = 0;
  private lastCocaJawTime = 0;
  private lastMouraChantTime = 0;
  private lastWolfHowlTime = 0;
  private lastChainDragTime = 0;
  private lastSanctuaryBellTime = 0;
  private lastLiturgicalChantTime = 0;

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
    try {
      this.waterSource?.stop();
    } catch {
      // Ignore
    }
    try {
      this.waterLfo?.stop();
    } catch {
      // Ignore
    }
    this.waterGain = null;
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

    // 3. Subtle subterranean Cisterna water lapping bed (faded in when in Cisterna)
    const water = ctx.createBufferSource();
    water.buffer = this.pinkNoiseBuffer;
    water.loop = true;

    const waterFilter = ctx.createBiquadFilter();
    waterFilter.type = 'bandpass';
    waterFilter.frequency.value = 460;
    waterFilter.Q.value = 2.4;

    const waterLfo = ctx.createOscillator();
    waterLfo.type = 'sine';
    waterLfo.frequency.value = 0.24;
    const waterLfoDepth = ctx.createGain();
    waterLfoDepth.gain.value = 210;
    waterLfo.connect(waterLfoDepth);
    waterLfoDepth.connect(waterFilter.frequency);

    this.waterGain = ctx.createGain();
    this.waterGain.gain.value = 0;

    water.connect(waterFilter);
    waterFilter.connect(this.waterGain);
    this.waterGain.connect(this.ambienceGain);
    if (this.reverbInput) {
      this.waterGain.connect(this.reverbInput);
    }

    water.start();
    waterLfo.start();
    this.waterSource = water;
    this.waterLfo = waterLfo;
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
    let lastRoom: RoomId | null = null;

    const unsubStore = gameStore.subscribe((state) => {
      if (
        state.settings.masterVolume !== lastVol ||
        state.settings.muted !== lastMuted ||
        state.screen !== lastScreen ||
        state.currentRoom !== lastRoom
      ) {
        lastVol = state.settings.masterVolume;
        lastMuted = state.settings.muted;
        lastScreen = state.screen;
        lastRoom = state.currentRoom;
        this.applyVolumeSettings();
      }
    });
    this.unsubscribers.push(unsubStore);

    this.unsubscribers.push(
      // Milestone 1 audio events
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
      eventBus.on('audio:victory_chord', () => this.playVictoryChord()),

      // Milestone 2 audio events
      eventBus.on('audio:piano_note', (p) => this.playPianoNote(p.noteIndex, Boolean(p.solved))),
      eventBus.on('audio:bell_sao_jorge', () => this.playBellSaoJorge()),
      eventBus.on('audio:clock_chime', (p) => this.playClockChime(p.midnight)),
      eventBus.on('audio:coca_spring', (p) => this.playCocaSpring(p.intensity)),
      eventBus.on('audio:coca_jaw_clack', (p) => this.playCocaJawClack(p.intensity)),
      eventBus.on('audio:coca_pike_strike', () => this.playCocaPikeStrike()),
      eventBus.on('audio:moura_chant', (p) => this.playMouraChant(p.intensity)),
      eventBus.on('audio:water_drain', () => this.playWaterDrain()),
      eventBus.on('audio:ward_socketed', (p) => this.playWardSocketed(p.count)),
      eventBus.on('audio:portao_unbar', () => this.playPortaoUnbar()),

      // Milestone 3 audio events
      eventBus.on('audio:wolf_howl', (p) => this.playWolfHowl(p.intensity)),
      eventBus.on('audio:chain_drag', (p) => this.playChainDrag(p.intensity)),
      eventBus.on('audio:sanctuary_bell', (p) => this.playSanctuaryBell(p.intensity)),
      eventBus.on('audio:liturgical_chant', (p) => this.playLiturgicalChant(p.intensity)),
      eventBus.on('audio:chapel_bell', (p) => this.playChapelBell(p.toll)),
      eventBus.on('audio:hearth_burn', () => this.playHearthBurn()),
      eventBus.on('audio:armillary_beam', () => this.playArmillaryBeam())
    );
  }

  private applyVolumeSettings(): void {
    if (!this.ctx || !this.masterGain || !this.ambienceGain) return;
    const { settings, screen, currentRoom, puzzles } = gameStore.getState();
    const now = this.ctx.currentTime;
    const targetMaster = settings.muted ? 0 : Math.max(0, Math.min(1, settings.masterVolume));
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.04);

    const ambienceScale =
      screen === 'paused' ? 0.35 : screen === 'victory' ? 0.45 : screen === 'title' ? 0.55 : 0.88;
    this.ambienceGain.gain.setTargetAtTime(ambienceScale, now, 0.12);

    if (this.waterGain) {
      const inCisterna = screen === 'playing' && currentRoom === 'cisterna';
      const inAdega = screen === 'playing' && currentRoom === 'adega';
      const targetWater = inCisterna
        ? puzzles.mouraAppeased
          ? 0.045
          : 0.115
        : inAdega
          ? 0.025
          : 0;
      this.waterGain.gain.setTargetAtTime(targetWater, now, 0.45);
    }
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
    surface: 'parquet' | 'stone' | 'marble' | 'water'
  ): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const vol = crouched ? 0.22 : sprinting ? 0.65 : 0.4;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    // Heel thud
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq =
      surface === 'parquet'
        ? 132 * pitchJitter
        : surface === 'marble'
          ? 162 * pitchJitter
          : surface === 'water'
            ? 88 * pitchJitter
            : 96 * pitchJitter;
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
    } else if (surface === 'marble') {
      // Crisp lioz marble heel click with grand hall echo
      this.createNoiseBurst(
        this.whiteNoiseBuffer,
        'bandpass',
        2350 * pitchJitter,
        1350 * pitchJitter,
        4.2,
        0.055,
        vol * 0.32,
        now,
        true,
        (Math.random() - 0.5) * 0.18
      );
    } else if (surface === 'water') {
      // Shallow subterranean stone-water splash + droplet ripple
      this.createNoiseBurst(
        this.pinkNoiseBuffer,
        'bandpass',
        1180 * pitchJitter,
        440 * pitchJitter,
        1.8,
        0.16,
        vol * 0.34,
        now,
        true,
        (Math.random() - 0.5) * 0.25
      );
      const drop = ctx.createOscillator();
      drop.type = 'sine';
      const df = 680 + Math.random() * 420;
      drop.frequency.setValueAtTime(df * 0.72, now + 0.03);
      drop.frequency.exponentialRampToValueAtTime(df * 1.45, now + 0.095);
      const dg = ctx.createGain();
      dg.gain.setValueAtTime(0.0001, now + 0.03);
      dg.gain.linearRampToValueAtTime(vol * 0.14, now + 0.042);
      dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      drop.connect(dg);
      dg.connect(this.sfxGain);
      if (this.reverbInput) dg.connect(this.reverbInput);
      drop.start(now + 0.03);
      drop.stop(now + 0.12);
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

  // ==========================================================================
  // Milestone 2 Procedural Synthesizers
  // (Erard Piano, Sino de São Jorge, Relógio, A Coca, A Moura, Signo-Saimão)
  // ==========================================================================

  private strikeErardVoice(
    freq: number,
    startTime: number,
    peakGain: number,
    decaySec = 2.6,
    panValue = 0
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;

    // Warm felt hammer transient
    this.createNoiseBurst(
      this.pinkNoiseBuffer,
      'lowpass',
      1150,
      360,
      0.9,
      0.032,
      peakGain * 0.45,
      startTime,
      false,
      panValue
    );

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(5400, freq * 10), startTime);
    lp.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 2.2), startTime + decaySec * 0.55);
    lp.Q.value = 0.9;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
    env.gain.exponentialRampToValueAtTime(peakGain * 0.36, startTime + 0.32);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + decaySec);

    const panner = ctx.createStereoPanner();
    panner.pan.value = panValue;

    const partials: Array<{ ratio: number; type: OscillatorType; amp: number }> = [
      { ratio: 1.0, type: 'triangle', amp: 1.0 },
      { ratio: 1.0014, type: 'sine', amp: 0.45 },
      { ratio: 2.001, type: 'sine', amp: 0.32 },
      { ratio: 3.004, type: 'sine', amp: 0.14 },
    ];

    const stopAt = startTime + decaySec + 0.08;
    for (const part of partials) {
      const osc = ctx.createOscillator();
      osc.type = part.type;
      osc.frequency.setValueAtTime(freq * part.ratio, startTime);
      const pg = ctx.createGain();
      pg.gain.value = part.amp;
      osc.connect(pg);
      pg.connect(lp);
      osc.start(startTime);
      osc.stop(stopAt);
    }

    lp.connect(env);
    env.connect(panner);
    panner.connect(this.sfxGain);
    if (this.reverbInput) panner.connect(this.reverbInput);
  }

  private playPianoNote(noteIndex: number, solved: boolean): void {
    if (!this.isReady() || !this.ctx) return;
    const now = this.ctx.currentTime;
    // 5 warm 19th-century Erard Grand Piano pitches: C4, E4, F4, G4, A4
    const pitches = [261.63, 329.63, 349.23, 392.0, 440.0];
    const idx = Math.max(0, Math.min(pitches.length - 1, noteIndex));
    const pan = (idx - 2) * 0.16;

    this.strikeErardVoice(pitches[idx], now, 0.24, 2.5, pan);

    if (solved) {
      // Resonant 19th-century salon resolution chord + wooden soundboard unlatch
      const chord = [261.63, 329.63, 392.0, 440.0, 523.25, 659.25];
      chord.forEach((freq, i) => {
        this.strikeErardVoice(freq, now + 0.18 + i * 0.07, 0.16, 3.6, (i - 2.5) * 0.14);
      });
      this.playUnlock();
    }
  }

  private playBellSaoJorge(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Clapper strike transient
    this.createNoiseBurst(
      this.whiteNoiseBuffer,
      'bandpass',
      3800,
      2100,
      3.5,
      0.04,
      0.26,
      now,
      true
    );

    // Rich metallic bronze bell inharmonic partial stack (fundamental ~587.33 Hz D5)
    const base = 587.33;
    const partials: Array<{ ratio: number; gain: number; decay: number }> = [
      { ratio: 0.5, gain: 0.14, decay: 3.1 }, // Hum tone
      { ratio: 1.0, gain: 0.26, decay: 2.8 }, // Prime
      { ratio: 1.2, gain: 0.16, decay: 2.2 }, // Minor third tierce
      { ratio: 1.5, gain: 0.12, decay: 1.9 }, // Quint
      { ratio: 2.0, gain: 0.2, decay: 1.65 }, // Nominal
      { ratio: 2.76, gain: 0.1, decay: 1.1 }, // Upper bronze shimmer
      { ratio: 3.92, gain: 0.07, decay: 0.72 }, // High strike ring
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * p.ratio, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.gain, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(g);
      g.connect(this.sfxGain);
      if (this.reverbInput) g.connect(this.reverbInput);

      osc.start(now);
      osc.stop(now + p.decay + 0.05);
    }
  }

  private playClockChime(midnight: boolean): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Deep mahogany grandfather clock escapement tick-tock
    [0, 0.22].forEach((offset, i) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 0 ? 190 : 148, t);
      osc.frequency.exponentialRampToValueAtTime(64, t + 0.055);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(g);
      g.connect(this.sfxGain!);
      if (this.reverbInput) g.connect(this.reverbInput);
      osc.start(t);
      osc.stop(t + 0.085);
    });

    if (midnight) {
      // Majestic 4-toll St. John's Midnight bronze chime + pendulum compartment latch
      const tolls = [220.0, 196.0, 164.81, 146.83];
      tolls.forEach((freq, idx) => {
        const t = now + 0.28 + idx * 0.44;
        [1.0, 2.0, 2.756].forEach((ratio, pIdx) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * ratio, t);
          const g = ctx.createGain();
          const amp = pIdx === 0 ? 0.22 : pIdx === 1 ? 0.11 : 0.06;
          const dur = idx === tolls.length - 1 ? 3.2 : 1.7;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(amp, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          g.connect(this.sfxGain!);
          if (this.reverbInput) g.connect(this.reverbInput);
          osc.start(t);
          osc.stop(t + dur + 0.06);
        });
      });
    }
  }

  private playCocaSpring(intensity: number): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastCocaSpringTime < 0.42) return;
    this.lastCocaSpringTime = now;

    const clamped = Math.max(0.2, Math.min(1, intensity));

    // Groaning iron coil-springs & flexing chestnut barrel hoops
    const carrier = ctx.createOscillator();
    carrier.type = 'sawtooth';
    const startFreq = 92 + Math.random() * 28;
    carrier.frequency.setValueAtTime(startFreq, now);
    carrier.frequency.exponentialRampToValueAtTime(startFreq * 1.48, now + 0.22);
    carrier.frequency.exponentialRampToValueAtTime(startFreq * 0.74, now + 0.56);

    const mod = ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(24 + clamped * 16, now);
    const modGain = ctx.createGain();
    modGain.gain.value = 34 * clamped;
    mod.connect(modGain);
    modGain.connect(carrier.frequency);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1120, now + 0.24);
    bp.frequency.exponentialRampToValueAtTime(340, now + 0.58);
    bp.Q.value = 6.5;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.22 * clamped, now + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

    carrier.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    if (this.reverbInput) g.connect(this.reverbInput);

    carrier.start(now);
    mod.start(now);
    carrier.stop(now + 0.65);
    mod.stop(now + 0.65);

    // Metallic iron scrape rattle
    this.createNoiseBurst(
      this.whiteNoiseBuffer,
      'bandpass',
      1600,
      2600,
      6.0,
      0.18,
      0.12 * clamped,
      now + 0.05,
      true,
      (Math.random() - 0.5) * 0.4
    );
  }

  private playCocaJawClack(intensity: number): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastCocaJawTime < 0.25) return;
    this.lastCocaJawTime = now;

    const clamped = Math.max(0.25, Math.min(1, intensity));

    // Double hollow wooden draconic jaw snap ("clac-clac!")
    [0, 0.115].forEach((offset, idx) => {
      const t = now + offset;
      const pitch = idx === 0 ? 480 : 410;

      // Hollow wooden skull cavity thump
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(118, t + 0.048);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = idx === 0 ? 780 : 690;
      bp.Q.value = 4.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.36 * clamped, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.068);

      osc.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain!);
      if (this.reverbInput) g.connect(this.reverbInput);

      osc.start(t);
      osc.stop(t + 0.078);

      // Crisp split-wood jaw slap crack
      this.createNoiseBurst(
        this.whiteNoiseBuffer,
        'bandpass',
        1450,
        820,
        3.2,
        0.045,
        0.3 * clamped,
        t,
        true,
        idx === 0 ? -0.18 : 0.18
      );
    });
  }

  private playCocaPikeStrike(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // 1. Heavy iron spring-loaded pike release clank
    this.createNoiseBurst(this.pinkNoiseBuffer, 'bandpass', 620, 1950, 2.2, 0.22, 0.46, now, true);

    const rail = ctx.createOscillator();
    rail.type = 'sawtooth';
    rail.frequency.setValueAtTime(240, now);
    rail.frequency.exponentialRampToValueAtTime(78, now + 0.28);
    const rf = ctx.createBiquadFilter();
    rf.type = 'bandpass';
    rf.frequency.value = 680;
    rf.Q.value = 3.5;
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.32, now);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    rail.connect(rf);
    rf.connect(rg);
    rg.connect(this.sfxGain);
    if (this.reverbInput) rg.connect(this.reverbInput);
    rail.start(now);
    rail.stop(now + 0.36);

    // 2. Crisp filigree silver earring shear ring
    [2960, 4186, 5274].forEach((freq, i) => {
      const t = now + 0.14 + i * 0.025;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14 - i * 0.03, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      osc.connect(g);
      g.connect(this.sfxGain!);
      if (this.reverbInput) g.connect(this.reverbInput);
      osc.start(t);
      osc.stop(t + 1.2);
    });

    // 3. Monção Rite victory Guitarra cadence
    [293.66, 440.0, 587.33, 739.99].forEach((freq, i) => {
      this.pluckGuitarraNote(freq, now + 0.42 + i * 0.09, 0.17, (i - 1.5) * 0.2);
    });
  }

  private playMouraChant(intensity: number): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastMouraChantTime < 1.8) return;
    this.lastMouraChantTime = now;

    const clamped = Math.max(0.2, Math.min(1, intensity));

    // Reverberant wordless canto mourisco vocal pad (Hijaz / Phrygian Dominant intervals)
    const phrases: number[][] = [
      [293.66, 311.13, 369.99, 440.0], // D4 Eb4 F#4 A4
      [440.0, 369.99, 311.13, 293.66], // A4 F#4 Eb4 D4
      [369.99, 440.0, 466.16, 440.0], // F#4 A4 Bb4 A4
    ];
    const phrase = phrases[Math.floor(Math.random() * phrases.length)];

    phrase.forEach((freq, i) => {
      const t = now + i * 0.46;
      const dur = 1.45;

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      // Gentle expressive vocal vibrato
      const vib = ctx.createOscillator();
      vib.type = 'sine';
      vib.frequency.value = 5.1;
      const vibDepth = ctx.createGain();
      vibDepth.gain.value = freq * 0.011;
      vib.connect(vibDepth);
      vibDepth.connect(osc.frequency);

      // Dual vowel formant filters ("oo" / "ah" ethereal vocal choir)
      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.value = 640;
      f1.Q.value = 4.6;

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.value = 1320;
      f2.Q.value = 5.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11 * clamped, t + 0.32);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -0.35 : 0.35) * clamped;

      osc.connect(f1);
      osc.connect(f2);
      f1.connect(g);
      f2.connect(g);
      g.connect(pan);
      pan.connect(this.sfxGain!);
      if (this.reverbInput) pan.connect(this.reverbInput);

      osc.start(t);
      vib.start(t);
      osc.stop(t + dur + 0.05);
      vib.stop(t + dur + 0.05);
    });

    // Subtle subterranean water lapping swell beneath the chant
    this.createNoiseBurst(
      this.pinkNoiseBuffer,
      'bandpass',
      580,
      310,
      2.6,
      1.6,
      0.13 * clamped,
      now + 0.1,
      true
    );
  }

  private playWaterDrain(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Soothing Cisterna draining stone sluice wash
    this.createNoiseBurst(
      this.pinkNoiseBuffer,
      'lowpass',
      1150,
      210,
      1.3,
      2.8,
      0.34,
      now,
      true
    );

    // Peaceful Desencantamento emerald-gold crystalline harp arpeggio
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, i) => {
      const t = now + 0.18 + i * 0.16;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (i - 3) * 0.18;

      osc.connect(g);
      g.connect(pan);
      pan.connect(this.sfxGain!);
      if (this.reverbInput) pan.connect(this.reverbInput);

      osc.start(t);
      osc.stop(t + 2.15);
    });
  }

  private playWardSocketed(count: number): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const stage = Math.max(1, Math.min(5, count));

    // Heavy lioz stone pedestal socket thud
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(128, now);
    thud.frequency.exponentialRampToValueAtTime(44, now + 0.16);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.32, now);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    thud.connect(tg);
    tg.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.22);

    // Ascending Signo-Saimão harmonic golden chord (grows across all 5 Wards: 1 -> 5!)
    const chords: Record<number, number[]> = {
      1: [293.66, 440.0, 587.33],
      2: [293.66, 369.99, 440.0, 587.33],
      3: [293.66, 369.99, 440.0, 587.33, 739.99],
      4: [220.0, 293.66, 369.99, 440.0, 587.33, 739.99, 880.0],
      5: [146.83, 293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66],
    };

    const chord = chords[stage];
    const isFinal = stage === 5;
    chord.forEach((freq, i) => {
      const t = now + 0.08 + i * 0.072;
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(isFinal ? 0.11 : 0.125, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (isFinal ? 3.4 : 2.0));

      const pan = ctx.createStereoPanner();
      pan.pan.value = ((i / Math.max(1, chord.length - 1)) - 0.5) * 0.72;

      osc.connect(g);
      g.connect(pan);
      pan.connect(this.sfxGain!);
      if (this.reverbInput) pan.connect(this.reverbInput);

      osc.start(t);
      osc.stop(t + (isFinal ? 3.5 : 2.1));
    });
  }

  private playPortaoUnbar(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // 1. Crystalline solstice mist barrier shattering
    for (let i = 0; i < 9; i++) {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1760 + i * 260 + Math.random() * 140, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(g);
      g.connect(this.sfxGain);
      if (this.reverbInput) g.connect(this.reverbInput);
      osc.start(t);
      osc.stop(t + 0.6);
    }

    // 2. Heavy wrought-iron Portão Nobre bolt retraction & tall iron gates swinging wide
    this.createNoiseBurst(this.pinkNoiseBuffer, 'lowpass', 240, 110, 1.8, 2.2, 0.52, now + 0.25, true);

    const ironGroan = ctx.createOscillator();
    ironGroan.type = 'sawtooth';
    ironGroan.frequency.setValueAtTime(108, now + 0.3);
    ironGroan.frequency.exponentialRampToValueAtTime(72, now + 2.0);
    const gf = ctx.createBiquadFilter();
    gf.type = 'bandpass';
    gf.frequency.value = 390;
    gf.Q.value = 5.0;
    const gg = ctx.createGain();
    gg.gain.setValueAtTime(0.0001, now + 0.3);
    gg.gain.linearRampToValueAtTime(0.14, now + 0.72);
    gg.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
    ironGroan.connect(gf);
    gf.connect(gg);
    gg.connect(this.sfxGain);
    if (this.reverbInput) gg.connect(this.reverbInput);
    ironGroan.start(now + 0.3);
    ironGroan.stop(now + 2.15);

    // 3. Radiant golden Sintra dawn harmonic chord bloom
    const dawn = [146.83, 220.0, 293.66, 369.99, 554.37, 587.33];
    dawn.forEach((freq, i) => {
      const t = now + 0.5 + i * 0.1;
      this.pluckGuitarraNote(freq, t, 0.16, (i - 2.5) * 0.18);
    });
  }

  // ==========================================================================
  // Milestone 3 Procedural Synthesizers
  // (O Lobisomem, A Procissão das Almas, Capela Bell, Hearth Burn & Master Armillary)
  // ==========================================================================

  private playWolfHowl(intensity: number): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastWolfHowlTime < 2.4) return;
    this.lastWolfHowlTime = now;

    const clamped = Math.max(0.22, Math.min(1, intensity));
    const dur = 2.6;

    // Haunting wolf howl rising into a piercing cry then bending down into a mournful sob
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(530, now + 0.52);
    osc.frequency.linearRampToValueAtTime(495, now + 1.35);
    osc.frequency.exponentialRampToValueAtTime(205, now + 2.35);

    // Subtle secondary octave breath voice for tragic human-wolf overtone
    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(120, now);
    sub.frequency.exponentialRampToValueAtTime(265, now + 0.52);
    sub.frequency.linearRampToValueAtTime(248, now + 1.35);
    sub.frequency.exponentialRampToValueAtTime(102, now + 2.35);

    // Trembling sob vibrato intensifying on the descent
    const vib = ctx.createOscillator();
    vib.type = 'sine';
    vib.frequency.setValueAtTime(4.6, now);
    vib.frequency.linearRampToValueAtTime(6.8, now + 1.8);
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(5, now);
    vibGain.gain.linearRampToValueAtTime(16, now + 1.6);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    // Vocal throat formant filter sweeping from "oo" to sorrowful "ah"
    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(620, now);
    formant.frequency.exponentialRampToValueAtTime(1180, now + 0.65);
    formant.frequency.exponentialRampToValueAtTime(520, now + 2.4);
    formant.Q.value = 3.8;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.22 * clamped, now + 0.42);
    g.gain.linearRampToValueAtTime(0.16 * clamped, now + 1.45);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.35;

    osc.connect(formant);
    sub.connect(subGain);
    subGain.connect(formant);
    formant.connect(g);
    g.connect(this.sfxGain);
    if (this.reverbInput) g.connect(this.reverbInput);

    osc.start(now);
    sub.start(now);
    vib.start(now);
    osc.stop(now + dur + 0.06);
    sub.stop(now + dur + 0.06);
    vib.stop(now + dur + 0.06);

    // Breathy night-air rush accompanying the howl
    this.createNoiseBurst(
      this.pinkNoiseBuffer,
      'bandpass',
      980,
      460,
      3.5,
      1.6,
      0.08 * clamped,
      now + 0.2,
      true
    );
  }

  private playChainDrag(intensity: number): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastChainDragTime < 0.45) return;
    this.lastChainDragTime = now;

    const clamped = Math.max(0.2, Math.min(1, intensity));

    // Metallic forged-iron wrist-manacle links clinking & scraping over Sintra stone
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.07 + Math.random() * 0.025;
      const freq = 1750 + Math.random() * 2100;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq * 1.15;
      bp.Q.value = 8.0;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14 * clamped, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);

      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() - 0.5) * 0.5;

      osc.connect(bp);
      bp.connect(g);
      g.connect(pan);
      pan.connect(this.sfxGain);
      if (this.reverbInput) pan.connect(this.reverbInput);

      osc.start(t);
      osc.stop(t + 0.085);
    }

    // Iron-on-stone scrape + brief spark crackle
    this.createNoiseBurst(
      this.whiteNoiseBuffer,
      'bandpass',
      2900,
      1800,
      4.5,
      0.24,
      0.16 * clamped,
      now,
      true,
      (Math.random() - 0.5) * 0.35
    );
  }

  private playSanctuaryBell(intensity: number): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastSanctuaryBellTime < 1.1) return;
    this.lastSanctuaryBellTime = now;

    const clamped = Math.max(0.2, Math.min(1, intensity));

    // Delicate, eerie processional handbell ("tlim... tlim...")
    [0, 0.36].forEach((offset, idx) => {
      const t = now + offset;
      const base = idx === 0 ? 2093.0 : 2045.0; // Slight haunted detune on second tlim
      [1.0, 2.38, 3.91].forEach((ratio, pIdx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base * ratio, t);

        const g = ctx.createGain();
        const amp = (pIdx === 0 ? 0.14 : pIdx === 1 ? 0.065 : 0.03) * clamped;
        const dur = pIdx === 0 ? 1.1 : 0.55;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(amp, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        const pan = ctx.createStereoPanner();
        pan.pan.value = idx === 0 ? -0.18 : 0.18;

        osc.connect(g);
        g.connect(pan);
        pan.connect(this.sfxGain!);
        if (this.reverbInput) pan.connect(this.reverbInput);

        osc.start(t);
        osc.stop(t + dur + 0.04);
      });
    });
  }

  private playLiturgicalChant(intensity: number): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (now - this.lastLiturgicalChantTime < 2.8) return;
    this.lastLiturgicalChantTime = now;

    const clamped = Math.max(0.2, Math.min(1, intensity));

    // Ghostly reverberant minor Gregorian / Miserere choir pad (D minor / Phrygian)
    const chord = [146.83, 220.0, 293.66, 349.23, 311.13];
    const dur = 2.6;

    chord.forEach((freq, i) => {
      const t = now + (i >= 3 ? 0.25 : 0);
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.value = 460;
      f1.Q.value = 4.2;

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.value = 980;
      f2.Q.value = 5.0;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06 * clamped, t + 0.65);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      const pan = ctx.createStereoPanner();
      pan.pan.value = ((i / (chord.length - 1)) - 0.5) * 0.65;

      osc.connect(f1);
      osc.connect(f2);
      f1.connect(g);
      f2.connect(g);
      g.connect(pan);
      pan.connect(this.sfxGain!);
      if (this.reverbInput) pan.connect(this.reverbInput);

      osc.start(t);
      osc.stop(t + dur + 0.08);
    });
  }

  private playChapelBell(toll: number): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Heavy iron clapper strike
    this.createNoiseBurst(
      this.whiteNoiseBuffer,
      'bandpass',
      2200,
      900,
      2.6,
      0.06,
      0.34,
      now,
      true
    );

    // Deep resonant bronze church bell (A2 hum 110 Hz / A3 prime 220 Hz)
    const prime = toll >= 3 ? 246.94 : 220.0; // Slightly brighter consecrated 3rd toll
    const partials: Array<{ ratio: number; amp: number; decay: number }> = [
      { ratio: 0.5, amp: 0.24, decay: 4.2 }, // Deep hum
      { ratio: 1.0, amp: 0.28, decay: 3.6 }, // Prime
      { ratio: 1.189, amp: 0.16, decay: 2.9 }, // Minor third tierce
      { ratio: 1.498, amp: 0.13, decay: 2.4 }, // Fifth
      { ratio: 2.0, amp: 0.2, decay: 2.1 }, // Nominal
      { ratio: 2.756, amp: 0.09, decay: 1.4 }, // Bronze overtone
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(prime * p.ratio, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.amp, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(g);
      g.connect(this.sfxGain);
      if (this.reverbInput) g.connect(this.reverbInput);
      osc.start(now);
      osc.stop(now + p.decay + 0.06);
    }

    if (toll >= 3) {
      // Consecrated 3rd toll: Absolution golden peace chord
      const peace = [293.66, 369.99, 440.0, 587.33, 739.99];
      peace.forEach((freq, i) => {
        this.pluckGuitarraNote(freq, now + 0.45 + i * 0.11, 0.18, (i - 2) * 0.2);
      });
    }
  }

  private playHearthBurn(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Dramatic warm hearth flame flare whoosh
    this.createNoiseBurst(
      this.pinkNoiseBuffer,
      'bandpass',
      280,
      1250,
      1.2,
      1.1,
      0.52,
      now,
      true
    );

    // Crisp snapping hearth embers & herb crackles
    for (let i = 0; i < 12; i++) {
      const t = now + 0.05 + i * 0.075 + Math.random() * 0.04;
      this.createNoiseBurst(
        this.whiteNoiseBuffer,
        'highpass',
        3200 + Math.random() * 2600,
        3000,
        1.4,
        0.024,
        0.18,
        t,
        false,
        (Math.random() - 0.5) * 0.6
      );
    }

    // Ethereal purification shimmer over the fire
    [440.0, 587.33, 880.0].forEach((freq, i) => {
      const t = now + 0.18 + i * 0.1;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
      osc.connect(g);
      g.connect(this.sfxGain!);
      if (this.reverbInput) g.connect(this.reverbInput);
      osc.start(t);
      osc.stop(t + 1.5);
    });
  }

  private playArmillaryBeam(): void {
    if (!this.isReady() || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Heavy brass planetary gear detent click
    this.playArmillaryClick(2, true);

    // Golden celestial solstice harmonic beam sweep (Dmaj9 shimmer)
    const beamNotes = [146.83, 293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66];
    beamNotes.forEach((freq, i) => {
      const t = now + 0.08 + i * 0.07;
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * 0.996, t);
      osc.frequency.linearRampToValueAtTime(freq, t + 0.4);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);

      const pan = ctx.createStereoPanner();
      pan.pan.value = ((i / (beamNotes.length - 1)) - 0.5) * 0.8;

      osc.connect(g);
      g.connect(pan);
      pan.connect(this.sfxGain!);
      if (this.reverbInput) pan.connect(this.reverbInput);

      osc.start(t);
      osc.stop(t + 3.5);
    });

    // Radiant wind-glass energy beam resonance
    this.createNoiseBurst(
      this.pinkNoiseBuffer,
      'bandpass',
      750,
      2400,
      3.0,
      1.9,
      0.16,
      now + 0.1,
      true
    );
  }
}
