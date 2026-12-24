/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  AUDIO.JS — Polyphonic Web Audio Engine for "Happy Birthday to You"
 *  Celebration Heirloom Edition · 1974 – 2026 (52 Golden Years)
 * ---------------------------------------------------------------------------
 *  Pure Web Audio API synthesis (zero external MP3 dependencies, works offline).
 *  Key: F Major · Time Signature: 3/4 Waltz · Tempo: 92 BPM (tender rubato)
 *  Voicings:
 *    1. 'celesta'  — Sparkling heirloom music box & soft bell overtones
 *    2. 'piano'    — Warm felt-hammer acoustic grand piano with sustain
 *    3. 'strings'  — Golden harp plucks over lush bowed string pads
 * ═══════════════════════════════════════════════════════════════════════════
 */

(function (global) {
  'use strict';

  /* Equal-temperament pitch frequency table (A4 = 440 Hz) */
  const NOTE_FREQ = {
    REST: 0,
    F2: 87.31,  G2: 98.00,  A2: 110.00, Bb2: 116.54, C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81,
    F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63,
    F4: 349.23, G4: 392.00, A4: 440.00, Bb4: 466.16, C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25,
    F5: 698.46, G5: 783.99, A5: 880.00, Bb5: 932.33, C6: 1046.50, D6: 1174.66, E6: 1318.51, F6: 1396.91
  };

  /**
   * Full 2-verse waltz score for "Happy Birthday to You" in F Major.
   * Each event: [beatOffset, noteName, durationBeats, velocity, optionalLyric]
   * Anacrusis (pickup beat) begins on beat 0.0; measure downbeats at 1, 4, 7, 10, etc.
   */
  const MELODY_SCORE = [
    /* ── Phrase 1: "Happy birthday to you" ── */
    [0.00, 'C4',  0.68, 0.72, 'Happy'],
    [0.72, 'C4',  0.26, 0.65, ''],
    [1.00, 'D4',  0.96, 0.88, 'Happy birthday'],
    [2.00, 'C4',  0.96, 0.82, 'Happy birthday to'],
    [3.00, 'F4',  0.96, 0.94, 'Happy birthday to you...'],
    [4.00, 'E4',  1.88, 0.86, 'Happy birthday to you'],

    /* ── Phrase 2: "Happy birthday to you" ── */
    [6.00, 'C4',  0.68, 0.74, 'Happy'],
    [6.72, 'C4',  0.26, 0.66, ''],
    [7.00, 'D4',  0.96, 0.88, 'Happy birthday'],
    [8.00, 'C4',  0.96, 0.84, 'Happy birthday to'],
    [9.00, 'G4',  0.96, 0.95, 'Happy birthday to you...'],
    [10.00, 'F4', 1.88, 0.90, 'Happy birthday to you'],

    /* ── Phrase 3: "Happy birthday, dear Mum" ── */
    [12.00, 'C4', 0.68, 0.76, 'Happy'],
    [12.72, 'C4', 0.26, 0.68, ''],
    [13.00, 'C5', 0.98, 1.00, 'Happy birthday,'],
    [14.00, 'A4', 0.96, 0.92, 'Happy birthday, dear'],
    [15.00, 'F4', 0.96, 0.90, 'Happy birthday, dear Mum'],
    [16.00, 'E4', 0.96, 0.86, 'Happy birthday, dear Mum'],
    [17.00, 'D4', 1.55, 0.82, 'Happy birthday, dear Mum'],

    /* ── Phrase 4: "Happy birthday to you" ── */
    [19.00, 'Bb4', 0.68, 0.82, 'Happy'],
    [19.72, 'Bb4', 0.26, 0.74, ''],
    [20.00, 'A4',  0.96, 0.92, 'Happy birthday'],
    [21.00, 'F4',  0.96, 0.88, 'Happy birthday to'],
    [22.00, 'G4',  0.98, 0.94, 'Happy birthday to you'],
    [23.00, 'F4',  2.85, 0.96, 'Happy birthday to you'],

    /* ── Verse 2 (Octave-lifted gentle repeat) ── */
    [27.00, 'C5',  0.68, 0.72, 'Happy'],
    [27.72, 'C5',  0.26, 0.64, ''],
    [28.00, 'D5',  0.96, 0.88, 'Happy birthday'],
    [29.00, 'C5',  0.96, 0.84, 'Happy birthday to'],
    [30.00, 'F5',  0.96, 0.92, 'Happy birthday to you'],
    [31.00, 'E5',  1.88, 0.86, 'Happy birthday to you'],

    [33.00, 'C5',  0.68, 0.72, 'Happy'],
    [33.72, 'C5',  0.26, 0.64, ''],
    [34.00, 'D5',  0.96, 0.88, 'Happy birthday'],
    [35.00, 'C5',  0.96, 0.84, 'Happy birthday to'],
    [36.00, 'G5',  0.96, 0.94, 'Happy birthday to you'],
    [37.00, 'F5',  1.88, 0.88, 'Happy birthday to you'],

    [39.00, 'C5',  0.68, 0.75, 'Happy'],
    [39.72, 'C5',  0.26, 0.68, ''],
    [40.00, 'C6',  0.98, 0.96, 'Happy birthday,'],
    [41.00, 'A5',  0.96, 0.90, 'Happy birthday, dear'],
    [42.00, 'F5',  0.96, 0.88, 'Happy birthday, dear Mum'],
    [43.00, 'E5',  0.96, 0.84, 'Happy birthday, dear Mum'],
    [44.00, 'D5',  1.55, 0.80, 'Happy birthday, dear Mum'],

    [46.00, 'Bb5', 0.68, 0.80, 'Happy'],
    [46.72, 'Bb5', 0.26, 0.72, ''],
    [47.00, 'A5',  0.96, 0.90, 'Happy birthday'],
    [48.00, 'F5',  0.96, 0.86, 'Happy birthday to'],
    [49.00, 'G5',  1.00, 0.92, 'Happy birthday to you'],
    [50.00, 'F5',  3.40, 0.95, 'We love you, Mum']
  ];

  /**
   * Lush 3/4 waltz accompaniment chords aligned with melody measures.
   * Each entry: [beatOffset, chordNotesArray, durationBeats, velocity]
   */
  const HARMONY_SCORE = [
    /* Verse 1 */
    [1.0,  ['F2', 'C3', 'F3', 'A3'],        2.85, 0.44], // F Major
    [4.0,  ['C3', 'E3', 'Bb3', 'C4'],       2.85, 0.40], // C7
    [7.0,  ['C3', 'E3', 'Bb3', 'C4'],       2.85, 0.40], // C7
    [10.0, ['F2', 'C3', 'F3', 'A3'],        2.85, 0.45], // F Major
    [13.0, ['F2', 'C3', 'F3', 'A3', 'Eb3'], 2.85, 0.44], // F7 (warm push to IV)
    [16.0, ['Bb2', 'D3', 'F3', 'Bb3'],      2.85, 0.46], // Bb Major
    [20.0, ['F2', 'C3', 'F3', 'A3'],        1.95, 0.44], // F/C
    [22.0, ['C3', 'G3', 'Bb3', 'E3'],       0.98, 0.42], // C7
    [23.0, ['F2', 'C3', 'F3', 'A3', 'C4'],  3.40, 0.50], // F Tonic resolution

    /* Verse 2 (enriched jazz-hymnal voicings) */
    [28.0, ['F2', 'C3', 'E3', 'A3'],        2.85, 0.42], // Fmaj7
    [31.0, ['C3', 'G3', 'Bb3', 'D3'],       2.85, 0.39], // C9
    [34.0, ['C3', 'G3', 'Bb3', 'E3'],       2.85, 0.39], // C7
    [37.0, ['F2', 'C3', 'E3', 'A3'],        2.85, 0.44], // Fmaj7
    [40.0, ['F2', 'C3', 'Eb3', 'A3'],       2.85, 0.45], // F7
    [43.0, ['Bb2', 'F3', 'A3', 'D3'],       2.85, 0.46], // Bbmaj7
    [47.0, ['D3', 'F3', 'A3', 'C4'],        1.95, 0.42], // Dm7 / F
    [49.0, ['C3', 'G3', 'Bb3', 'D3'],       1.00, 0.40], // C9
    [50.0, ['F2', 'C3', 'F3', 'A3', 'C4'],  3.90, 0.52]  // Grand final F chord
  ];

  const TOTAL_BEATS = 56.5; // Includes tender breath before seamless loop

  class BirthdayAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.reverbNode = null;
      this.reverbGain = null;
      this.dryGain = null;
      this.analyser = null;
      this.compressor = null;

      this.isPlaying = false;
      this.voice = 'celesta'; // 'celesta' | 'piano' | 'strings'
      this.volume = 0.68;
      this.tempoBpm = 88;
      this.beatSec = 60 / this.tempoBpm;

      this.schedulerTimer = null;
      this.loopStartTime = 0;
      this.scheduledMelodyIdx = 0;
      this.scheduledHarmonyIdx = 0;
      this.lookaheadSec = 0.35;
      this.currentLyric = 'Press play for Happy Birthday';
      this.onLyricChange = null;
      this.onStateChange = null;
      this.activeNodes = new Set();
      this.freqBuffer = null;
      this.lyricTimers = [];
    }

    /** Lazily creates and unlocks the AudioContext (safe on first user gesture). */
    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return false;

        this.ctx = new AudioCtx();

        /* Gentle studio compressor to keep polyphonic chords warm & smooth */
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -16;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 3.5;
        this.compressor.attack.value = 0.015;
        this.compressor.release.value = 0.22;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume;

        this.dryGain = this.ctx.createGain();
        this.dryGain.gain.value = 0.72;

        this.reverbGain = this.ctx.createGain();
        this.reverbGain.gain.value = 0.38;

        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this._buildHallImpulseResponse(2.7, 2.3);

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 64;
        this.analyser.smoothingTimeConstant = 0.82;
        this.freqBuffer = new Uint8Array(this.analyser.frequencyBinCount);

        /* Signal chain: Voices -> (dry + reverb) -> compressor -> master -> analyser -> speakers */
        this.dryGain.connect(this.compressor);
        this.reverbNode.connect(this.reverbGain);
        this.reverbGain.connect(this.compressor);
        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    /** Generates a silky stereo concert-hall impulse response procedurally. */
    _buildHallImpulseResponse(durationSec, decayFactor) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * durationSec);
      const buffer = this.ctx.createBuffer(2, length, rate);

      for (let ch = 0; ch < 2; ch++) {
        const channel = buffer.getChannelData(ch);
        let prev = 0;
        for (let i = 0; i < length; i++) {
          const progress = i / length;
          const env = Math.pow(1 - progress, decayFactor);
          const white = Math.random() * 2 - 1;
          /* Gentle one-pole low-pass so reverb tail feels warm & velvet, never harsh */
          prev = prev * 0.62 + white * 0.38;
          channel[i] = prev * env * 0.55;
        }
      }
      return buffer;
    }

    /** Connects an output node to both dry bus and hall reverb bus. */
    _routeToMix(node) {
      node.connect(this.dryGain);
      node.connect(this.reverbNode);
    }

    /** Plays a single note using the currently selected heirloom instrument voice. */
    _playMelodyNote(freq, startTime, durationSec, velocity) {
      if (!freq || !this.ctx) return;

      if (this.voice === 'celesta') {
        this._synthCelesta(freq, startTime, durationSec, velocity * 0.24);
      } else if (this.voice === 'piano') {
        this._synthWarmPiano(freq, startTime, durationSec, velocity * 0.26);
      } else {
        this._synthHarpMelody(freq, startTime, durationSec, velocity * 0.22);
      }
    }

    /** Plays an accompaniment waltz chord voiced delicately beneath the melody. */
    _playHarmonyChord(noteNames, startTime, durationSec, velocity) {
      if (!this.ctx) return;

      noteNames.forEach((name, idx) => {
        const freq = NOTE_FREQ[name];
        if (!freq) return;
        /* Subtle arpeggiated roll mimics a real pianist / harpist hands */
        const rollOffset = idx * (this.voice === 'strings' ? 0.055 : 0.042);
        const t = startTime + rollOffset;

        if (this.voice === 'celesta') {
          this._synthWarmPad(freq, t, durationSec * 1.05, velocity * 0.095);
          this._synthCelesta(freq * 2, t + 0.015, durationSec * 0.72, velocity * 0.055);
        } else if (this.voice === 'piano') {
          this._synthWarmPiano(freq, t, durationSec * 1.12, velocity * 0.14);
        } else {
          this._synthWarmPad(freq, t, durationSec * 1.18, velocity * 0.13);
          this._synthHarpMelody(freq * 2, t + 0.08, durationSec * 0.65, velocity * 0.045);
        }
      });
    }

    /** Celesta / Music Box voice: pure tine fundamental + crystalline shimmer harmonics. */
    _synthCelesta(freq, t, dur, gainPeak) {
      const env = this.ctx.createGain();
      const lpf = this.ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(Math.min(freq * 6, 6200), t);
      lpf.frequency.exponentialRampToValueAtTime(Math.max(freq * 2.2, 900), t + dur);

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
      env.gain.exponentialRampToValueAtTime(gainPeak * 0.36, t + Math.min(dur * 0.45, 0.55));
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.95);

      /* Fundamental sine */
      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t);

      /* Delicate music-box bell partial (2nd harmonic + gentle shimmer detune) */
      const osc2 = this.ctx.createOscillator();
      const osc2Gain = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, t);
      osc2.detune.setValueAtTime(3.2, t);
      osc2Gain.gain.setValueAtTime(0.24, t);

      /* Tiny metallic chime transient (4th harmonic fading fast) */
      const osc3 = this.ctx.createOscillator();
      const osc3Gain = this.ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 4, t);
      osc3Gain.gain.setValueAtTime(0.09, t);
      osc3Gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);

      osc1.connect(lpf);
      osc2.connect(osc2Gain);
      osc2Gain.connect(lpf);
      osc3.connect(osc3Gain);
      osc3Gain.connect(lpf);
      lpf.connect(env);
      this._routeToMix(env);

      const stopTime = t + dur + 1.05;
      [osc1, osc2, osc3].forEach((osc) => {
        this.activeNodes.add(osc);
        osc.start(t);
        osc.stop(stopTime);
        osc.onended = () => this.activeNodes.delete(osc);
      });
    }

    /** Warm Felt Piano voice: rounded triangle + soft detuned unison + damper rolloff. */
    _synthWarmPiano(freq, t, dur, gainPeak) {
      const env = this.ctx.createGain();
      const lpf = this.ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(Math.min(freq * 5, 3800), t);
      lpf.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 420), t + dur + 0.4);

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gainPeak, t + 0.018);
      env.gain.exponentialRampToValueAtTime(gainPeak * 0.42, t + 0.35);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.85);

      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const oscSub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();

      oscA.type = 'triangle';
      oscA.frequency.setValueAtTime(freq, t);
      oscA.detune.setValueAtTime(-2.5, t);

      oscB.type = 'sine';
      oscB.frequency.setValueAtTime(freq, t);
      oscB.detune.setValueAtTime(2.5, t);

      oscSub.type = 'sine';
      oscSub.frequency.setValueAtTime(freq * 2, t);
      subGain.gain.setValueAtTime(0.16, t);
      subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

      oscA.connect(lpf);
      oscB.connect(lpf);
      oscSub.connect(subGain);
      subGain.connect(lpf);
      lpf.connect(env);
      this._routeToMix(env);

      const stopTime = t + dur + 0.95;
      [oscA, oscB, oscSub].forEach((osc) => {
        this.activeNodes.add(osc);
        osc.start(t);
        osc.stop(stopTime);
        osc.onended = () => this.activeNodes.delete(osc);
      });
    }

    /** Golden Harp pluck voice for romantic strings arrangement. */
    _synthHarpMelody(freq, t, dur, gainPeak) {
      const env = this.ctx.createGain();
      const lpf = this.ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(Math.min(freq * 7, 5000), t);
      lpf.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.5, 520), t + dur * 0.9);

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gainPeak, t + 0.009);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.15);

      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq, t);

      osc.connect(lpf);
      osc2.connect(lpf);
      lpf.connect(env);
      this._routeToMix(env);

      const stopTime = t + dur + 1.2;
      [osc, osc2].forEach((o) => {
        this.activeNodes.add(o);
        o.start(t);
        o.stop(stopTime);
        o.onended = () => this.activeNodes.delete(o);
      });
    }

    /** Lush slow-bowed string pad chord bed. */
    _synthWarmPad(freq, t, dur, gainPeak) {
      const env = this.ctx.createGain();
      const lpf = this.ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(980, t);

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gainPeak, t + 0.36);
      env.gain.linearRampToValueAtTime(gainPeak * 0.78, t + dur * 0.7);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.75);

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq, t);
      osc1.detune.setValueAtTime(-5, t);
      osc2.detune.setValueAtTime(5, t);

      osc1.connect(lpf);
      osc2.connect(lpf);
      lpf.connect(env);
      this._routeToMix(env);

      const stopTime = t + dur + 0.85;
      [osc1, osc2].forEach((o) => {
        this.activeNodes.add(o);
        o.start(t);
        o.stop(stopTime);
        o.onended = () => this.activeNodes.delete(o);
      });
    }

    /** Lookahead scheduler keeps timing rock-solid even when switching tabs. */
    _schedulerTick() {
      if (!this.isPlaying || !this.ctx) return;

      const now = this.ctx.currentTime;
      const horizon = now + this.lookaheadSec;

      /* Schedule upcoming melody notes */
      while (this.scheduledMelodyIdx < MELODY_SCORE.length) {
        const [beat, note, durBeats, vel, lyric] = MELODY_SCORE[this.scheduledMelodyIdx];
        const noteTime = this.loopStartTime + beat * this.beatSec;
        if (noteTime > horizon) break;

        if (noteTime >= now - 0.08) {
          this._playMelodyNote(NOTE_FREQ[note], Math.max(noteTime, now + 0.01), durBeats * this.beatSec, vel);

          if (lyric) {
            const delayMs = Math.max(0, (noteTime - now) * 1000);
            const timerId = setTimeout(() => {
              if (this.isPlaying) {
                this.currentLyric = lyric;
                if (typeof this.onLyricChange === 'function') this.onLyricChange(lyric);
              }
            }, delayMs);
            this.lyricTimers.push(timerId);
          }
        }
        this.scheduledMelodyIdx++;
      }

      /* Schedule upcoming harmony chords */
      while (this.scheduledHarmonyIdx < HARMONY_SCORE.length) {
        const [beat, chord, durBeats, vel] = HARMONY_SCORE[this.scheduledHarmonyIdx];
        const chordTime = this.loopStartTime + beat * this.beatSec;
        if (chordTime > horizon) break;

        if (chordTime >= now - 0.08) {
          this._playHarmonyChord(chord, Math.max(chordTime, now + 0.01), durBeats * this.beatSec, vel);
        }
        this.scheduledHarmonyIdx++;
      }

      /* Loop gracefully once full 2-verse arrangement finishes */
      if (now >= this.loopStartTime + TOTAL_BEATS * this.beatSec) {
        this.loopStartTime = now + 0.15;
        this.scheduledMelodyIdx = 0;
        this.scheduledHarmonyIdx = 0;
      }
    }

    start() {
      if (!this.ensureContext()) return false;
      if (this.isPlaying) return true;

      this.isPlaying = true;
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);

      this.loopStartTime = this.ctx.currentTime + 0.12;
      this.scheduledMelodyIdx = 0;
      this.scheduledHarmonyIdx = 0;

      this._schedulerTick();
      this.schedulerTimer = setInterval(() => this._schedulerTick(), 90);

      if (typeof this.onStateChange === 'function') this.onStateChange(true);
      return true;
    }

    pause() {
      if (!this.isPlaying) return;
      this.isPlaying = false;

      if (this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }

      this.lyricTimers.forEach((id) => clearTimeout(id));
      this.lyricTimers = [];

      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      }

      this.currentLyric = 'Music paused · Tap to play';
      if (typeof this.onLyricChange === 'function') this.onLyricChange(this.currentLyric);
      if (typeof this.onStateChange === 'function') this.onStateChange(false);
    }

    toggle() {
      if (this.isPlaying) {
        this.pause();
        return false;
      }
      return this.start();
    }

    setVoice(voiceName) {
      if (!['celesta', 'piano', 'strings'].includes(voiceName)) return;
      this.voice = voiceName;
      /* Softly play a tiny confirmation triad when switching instrument */
      if (this.ctx && this.isPlaying) {
        const now = this.ctx.currentTime + 0.02;
        this._playMelodyNote(NOTE_FREQ.F5, now, 0.45, 0.35);
        this._playMelodyNote(NOTE_FREQ.A5, now + 0.08, 0.48, 0.32);
      }
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, Number(val)));
      if (this.ctx && this.masterGain && this.isPlaying) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
      }
    }

    /** Returns normalized 0..1 frequency bar heights for the player visualizer. */
    getVisualizerBars(count = 5) {
      if (!this.isPlaying || !this.analyser || !this.freqBuffer) {
        return new Array(count).fill(0.16);
      }
      this.analyser.getByteFrequencyData(this.freqBuffer);
      const bars = [];
      const stride = Math.max(1, Math.floor((this.freqBuffer.length * 0.65) / count));
      for (let i = 0; i < count; i++) {
        let sum = 0;
        for (let j = 0; j < stride; j++) {
          sum += this.freqBuffer[i * stride + j] || 0;
        }
        const normalized = sum / (stride * 255);
        bars.push(Math.max(0.18, Math.min(1, normalized * 1.65)));
      }
      return bars;
    }

    /* ── Tactile Heirloom Micro-SFX ── */

    /** Warm delicate wax-seal break + paper unfold sound when opening the letter. */
    playEnvelopeOpen() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;

      /* Subtle paper rustle noise sweep */
      const bufSize = Math.floor(this.ctx.sampleRate * 0.42);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.35);
      filter.Q.value = 1.4;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      noise.connect(filter);
      filter.connect(gain);
      this._routeToMix(gain);
      noise.start(now);

      /* Tender ascending Fmaj9 harp flourish */
      ['F4', 'A4', 'C5', 'E5', 'G5'].forEach((n, idx) => {
        this._synthCelesta(NOTE_FREQ[n], now + 0.14 + idx * 0.095, 1.35, 0.085);
      });
    }

    /** Gentle puff + magical shimmer when a birthday candle is blown out. */
    playCandleBlow(isFinalCandle) {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;

      if (isFinalCandle) {
        /* Grand celebratory golden arpeggio */
        ['F4', 'A4', 'C5', 'F5', 'A5', 'C6', 'F6'].forEach((n, idx) => {
          this._synthCelesta(NOTE_FREQ[n], now + idx * 0.075, 1.9, 0.11);
        });
      } else {
        this._synthCelesta(NOTE_FREQ.C5 + Math.random() * 140, now, 0.6, 0.06);
      }
    }

    /** Sweet sparkle chime when adding a family blessing note. */
    playBlessingChime() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      ['C5', 'F5', 'A5'].forEach((n, idx) => {
        this._synthCelesta(NOTE_FREQ[n], now + idx * 0.08, 0.9, 0.085);
      });
    }
  }

  global.BirthdayAudioEngine = BirthdayAudioEngine;
})(window);
