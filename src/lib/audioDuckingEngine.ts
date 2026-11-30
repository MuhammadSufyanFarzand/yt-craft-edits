import {
  AudioDuckingConfig,
  DemoMusicStyle,
  DuckingAnalysisResult,
  SpeechRegion,
} from '../types/audioDucking';

const ANALYSIS_STEP_SEC = 0.02; // 50 Hz automation resolution (20ms frames)
const MIN_DB = -72;

export function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

export function linearToDb(lin: number): number {
  return 20 * Math.log10(Math.max(1e-5, lin));
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function getSharedAudioContext(): AudioContext {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  return new Ctx();
}

/**
 * Decodes any uploaded Audio file (MP3, WAV, M4A, OGG) OR Video file (MP4, WebM)
 * into a crisp Web Audio AudioBuffer.
 */
export async function decodeAudioFile(file: File): Promise<AudioBuffer> {
  const arr = await file.arrayBuffer();
  const ctx = getSharedAudioContext();
  try {
    const decoded = await ctx.decodeAudioData(arr.slice(0));
    return decoded;
  } finally {
    ctx.close().catch(() => {});
  }
}

/**
 * Generates a realistic multi-phrase vocal cadence demo buffer (14 seconds)
 * with clear spoken phrases and natural pauses so users can immediately hear
 * and see auto-ducking react in real time.
 */
export function generateDemoVoiceBuffer(sampleRate = 44100): AudioBuffer {
  const duration = 13.6;
  const length = Math.floor(duration * sampleRate);
  const ctx = new OfflineAudioContext(1, length, sampleRate);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  // Spoken phrases (start, end in seconds) simulating YouTube narration with pauses
  const phrases: Array<{ start: number; end: number; pitch: number }> = [
    { start: 0.4, end: 3.1, pitch: 148 },
    { start: 4.5, end: 7.4, pitch: 162 },
    { start: 9.1, end: 12.6, pitch: 152 },
  ];

  for (const ph of phrases) {
    const sIdx = Math.floor(ph.start * sampleRate);
    const eIdx = Math.min(length, Math.floor(ph.end * sampleRate));
    const phLen = eIdx - sIdx;
    for (let i = sIdx; i < eIdx; i++) {
      const localT = (i - sIdx) / sampleRate;
      const frac = (i - sIdx) / Math.max(1, phLen);
      // Syllable modulation (3.8–4.8 Hz natural speech rhythm)
      const sylEnv =
        0.55 +
        0.45 *
          Math.pow(
            Math.max(0, Math.sin(localT * Math.PI * 4.3) * Math.cos(localT * Math.PI * 1.45 + 0.4)),
            0.65
          );
      // Smooth phrase fade in/out
      const edge =
        Math.min(1, localT / 0.08) * Math.min(1, ((eIdx - i) / sampleRate) / 0.12);

      // Slight natural pitch contour
      const f0 = ph.pitch * (1 + 0.07 * Math.sin(frac * Math.PI * 2.1) - 0.05 * frac);
      // Formant-like harmonics (fundamental + chest + presence)
      const phase = 2 * Math.PI * f0 * localT;
      const vowel =
        0.46 * Math.sin(phase) +
        0.34 * Math.sin(phase * 2.0 + 0.3) +
        0.24 * Math.sin(phase * 3.0 + 0.7) +
        0.16 * Math.sin(phase * 5.0 + 1.1) +
        0.09 * Math.sin(phase * 7.0 + 0.2);

      // Soft consonant breath texture
      const breath = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const sibilance = breath * 0.045 * Math.pow(Math.abs(Math.sin(localT * 11.2)), 4);

      data[i] += clamp((vowel * 0.44 + sibilance) * sylEnv * edge, -0.92, 0.92);
    }
  }

  return buffer;
}

/**
 * Generates a rich stereo procedural background music bed (16 seconds, seamless loop)
 * in three distinct genres so users can test every ducking template immediately.
 */
export function generateDemoMusicBuffer(
  style: DemoMusicStyle = 'cinematic',
  sampleRate = 44100
): AudioBuffer {
  const duration = 16.0;
  const length = Math.floor(duration * sampleRate);
  const ctx = new OfflineAudioContext(2, length, sampleRate);
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  // 4-bar chord progressions (Hz)
  const progressions: Record<DemoMusicStyle, number[][]> = {
    cinematic: [
      [110.0, 164.81, 220.0, 261.63, 329.63], // Am
      [87.31, 130.81, 174.61, 220.0, 261.63], // F
      [130.81, 196.0, 261.63, 329.63, 392.0], // C
      [98.0, 146.83, 196.0, 246.94, 293.66], // G
    ],
    lofi: [
      [130.81, 164.81, 196.0, 246.94, 293.66], // Cmaj9
      [110.0, 130.81, 164.81, 196.0, 246.94], // Am9
      [87.31, 110.0, 130.81, 164.81, 196.0], // Fmaj9
      [98.0, 123.47, 146.83, 174.61, 220.0], // G13
    ],
    upbeat: [
      [146.83, 220.0, 293.66, 369.99, 440.0], // D
      [110.0, 164.81, 220.0, 277.18, 329.63], // A
      [123.47, 185.0, 246.94, 293.66, 369.99], // Bm
      [98.0, 146.83, 196.0, 246.94, 293.66], // G
    ],
  };

  const chords = progressions[style];
  const bpm = style === 'upbeat' ? 120 : style === 'lofi' ? 84 : 96;
  const beatDur = 60 / bpm;

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const barIdx = Math.floor((t / duration) * 4) % 4;
    const barPos = ((t / duration) * 4) % 1;
    const chord = chords[barIdx];

    // Smooth crossfade between chords
    const chordEnv = Math.min(1, barPos / 0.04) * Math.min(1, (1 - barPos) / 0.04);

    // Warm pad / Rhodes chord bed with slight stereo detune
    let padL = 0;
    let padR = 0;
    for (let n = 0; n < chord.length; n++) {
      const f = chord[n];
      const detune = style === 'lofi' ? 0.003 : 0.0018;
      const wL = Math.sin(2 * Math.PI * f * (1 - detune) * t);
      const wR = Math.sin(2 * Math.PI * f * (1 + detune) * t);
      const overtone = 0.25 * Math.sin(2 * Math.PI * f * 2 * t);
      const amp = n === 0 ? 0.28 : 0.14;
      padL += (wL + overtone) * amp;
      padR += (wR + overtone) * amp;
    }
    padL *= 0.65 + 0.35 * chordEnv;
    padR *= 0.65 + 0.35 * chordEnv;

    // Gentle rhythmic pulse / arpeggio
    const beatPhase = (t % beatDur) / beatDur;
    const eighthPhase = (t % (beatDur * 0.5)) / (beatDur * 0.5);
    const arpIdx = Math.floor(t / (beatDur * 0.5)) % chord.length;
    const arpFreq = chord[arpIdx] * (style === 'upbeat' ? 2 : 1);
    const arpEnv = Math.exp(-eighthPhase * (style === 'upbeat' ? 6.5 : 4.2));
    const arp = Math.sin(2 * Math.PI * arpFreq * t) * arpEnv * (style === 'cinematic' ? 0.12 : 0.18);

    // Soft kick pulse on beats
    const kickEnv = Math.exp(-beatPhase * 14);
    const kickPitch = 52 + 78 * Math.exp(-beatPhase * 28);
    const kick = Math.sin(2 * Math.PI * kickPitch * beatPhase * beatDur) * kickEnv * (style === 'upbeat' ? 0.32 : 0.18);

    // Subtle stereo pan on arpeggio
    const pan = 0.5 + 0.35 * Math.sin(t * 1.4);
    const sampleL = clamp((padL * 0.58 + arp * (1 - pan) * 1.3 + kick) * 0.72, -0.95, 0.95);
    const sampleR = clamp((padR * 0.58 + arp * pan * 1.3 + kick) * 0.72, -0.95, 0.95);

    // Seamless loop fade at extreme edges (20ms)
    const loopEdge =
      Math.min(1, t / 0.02) * Math.min(1, (duration - t) / 0.02);
    left[i] = sampleL * loopEdge;
    right[i] = sampleR * loopEdge;
  }

  return buffer;
}

/** Computes a mono mix peak + RMS for a time window from an AudioBuffer */
function sampleBufferWindow(
  buffer: AudioBuffer,
  startSec: number,
  durSec: number,
  loop: boolean
): { peak: number; rms: number } {
  const sr = buffer.sampleRate;
  const totalSamples = buffer.length;
  if (totalSamples === 0) return { peak: 0, rms: 0 };

  const numCh = buffer.numberOfChannels;
  const ch0 = buffer.getChannelData(0);
  const ch1 = numCh > 1 ? buffer.getChannelData(1) : ch0;

  const count = Math.max(1, Math.floor(durSec * sr));
  const step = Math.max(1, Math.floor(count / 64)); // fast strided scan (64 samples/window)
  const startSample = Math.floor(startSec * sr);

  let sumSq = 0;
  let peak = 0;
  let n = 0;

  for (let i = 0; i < count; i += step) {
    let idx = startSample + i;
    if (idx < 0) continue;
    if (idx >= totalSamples) {
      if (!loop) break;
      idx = idx % totalSamples;
    }
    const v = 0.5 * (ch0[idx] + ch1[idx]);
    const a = Math.abs(v);
    if (a > peak) peak = a;
    sumSq += v * v;
    n++;
  }

  if (n === 0) return { peak: 0, rms: 0 };
  return { peak, rms: Math.sqrt(sumSq / n) };
}

/**
 * Core Auto-Ducking Analysis Engine:
 * Computes voice & music waveform envelopes, detects speech activity with lookahead + hold,
 * and generates a smooth sample-accurate exponential gain automation curve for background music.
 */
export function analyzeAndComputeDucking(
  voiceBuffer: AudioBuffer | null,
  musicBuffer: AudioBuffer | null,
  config: AudioDuckingConfig
): DuckingAnalysisResult {
  const voiceDur = voiceBuffer ? voiceBuffer.duration : 0;
  const musicDur = musicBuffer ? Math.max(0, musicBuffer.duration - config.musicOffsetSec) : 0;

  let totalDuration = 10;
  if (voiceBuffer) {
    totalDuration = Math.max(1.5, config.voiceOffsetSec + voiceDur + config.outroTailSec);
  } else if (musicBuffer) {
    totalDuration = Math.max(1.5, Math.min(180, musicDur));
  }

  const stepSec = ANALYSIS_STEP_SEC;
  const frameCount = Math.max(2, Math.ceil(totalDuration / stepSec));

  const voicePeaks = new Float32Array(frameCount);
  const musicPeaks = new Float32Array(frameCount);
  const voiceRmsDb = new Float32Array(frameCount);
  const duckGainLinear = new Float32Array(frameCount);
  const duckReductionDb = new Float32Array(frameCount);
  const duckActivity = new Float32Array(frameCount);

  const voiceGainLin = dbToLinear(config.voiceGainDb);
  const musicBaseLin = dbToLinear(config.musicBaseDb);

  // 1. Extract voice & music frame envelopes
  for (let i = 0; i < frameCount; i++) {
    const t = i * stepSec;

    if (voiceBuffer && t >= config.voiceOffsetSec && t < config.voiceOffsetSec + voiceDur) {
      const vLocal = t - config.voiceOffsetSec;
      const { peak, rms } = sampleBufferWindow(voiceBuffer, vLocal, stepSec, false);
      voicePeaks[i] = clamp(peak * voiceGainLin, 0, 1);
      // Detect speech from raw voice RMS so raising/lowering voice output gain never shifts ducking trigger points
      voiceRmsDb[i] = rms > 1e-5 ? linearToDb(rms) : MIN_DB;
    } else {
      voicePeaks[i] = 0;
      voiceRmsDb[i] = MIN_DB;
    }

    if (musicBuffer) {
      const mLocal = config.musicOffsetSec + t;
      if (config.loopMusic || mLocal < musicBuffer.duration) {
        const { peak } = sampleBufferWindow(musicBuffer, mLocal, stepSec, config.loopMusic);
        musicPeaks[i] = clamp(peak * musicBaseLin, 0, 1);
      }
    }
  }

  // 2. Voice Activity Detection (VAD) with soft knee + Lookahead + Hold timer
  const lookaheadFrames = Math.max(0, Math.round((config.lookaheadMs / 1000) / stepSec));
  const holdFrames = Math.max(0, Math.round((config.holdMs / 1000) / stepSec));
  const threshold = config.thresholdDb;
  const releaseThreshold = threshold - 3.5; // Hysteresis prevents chattering around threshold

  const rawTrigger = new Float32Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    // Look ahead by lookaheadFrames to detect incoming speech early
    let maxDb = voiceRmsDb[i];
    const endLook = Math.min(frameCount - 1, i + lookaheadFrames);
    for (let k = i + 1; k <= endLook; k++) {
      if (voiceRmsDb[k] > maxDb) maxDb = voiceRmsDb[k];
    }
    if (maxDb >= threshold) {
      rawTrigger[i] = 1;
    } else if (maxDb >= releaseThreshold) {
      // Soft knee proportional trigger
      rawTrigger[i] = clamp((maxDb - releaseThreshold) / Math.max(0.5, threshold - releaseThreshold), 0, 1);
    } else {
      rawTrigger[i] = 0;
    }
  }

  // Apply Hold timer so brief pauses between words do NOT cause pumping
  const heldTarget = new Float32Array(frameCount);
  let holdCountdown = 0;
  for (let i = 0; i < frameCount; i++) {
    if (rawTrigger[i] >= 0.72) {
      heldTarget[i] = 1;
      holdCountdown = holdFrames;
    } else if (holdCountdown > 0) {
      heldTarget[i] = 1;
      holdCountdown--;
    } else {
      heldTarget[i] = rawTrigger[i];
    }
  }

  // 3. Smooth Attack / Release Envelope Follower in dB space (musically smooth!)
  const attackSec = Math.max(0.01, config.attackMs / 1000);
  const releaseSec = Math.max(0.05, config.releaseMs / 1000);
  const attackCoeff = 1 - Math.exp(-stepSec / (attackSec * 0.45));
  const releaseCoeff = 1 - Math.exp(-stepSec / (releaseSec * 0.45));

  let currentActivity = 0;
  let activeFrames = 0;
  let sumActiveReduction = 0;
  let maxReduction = 0;

  const speechRegions: SpeechRegion[] = [];
  let inRegion = false;
  let regionStart = 0;

  for (let i = 0; i < frameCount; i++) {
    const t = i * stepSec;
    const target = heldTarget[i];
    if (target > currentActivity) {
      currentActivity += (target - currentActivity) * attackCoeff;
    } else {
      currentActivity += (target - currentActivity) * releaseCoeff;
    }

    currentActivity = clamp(currentActivity, 0, 1);
    duckActivity[i] = currentActivity;

    const redDb = config.duckAmountDb * currentActivity; // negative dB
    duckReductionDb[i] = redDb;

    // Combine ducking gain with intro fade-in and outro fade-out envelope
    let fadeEnv = 1;
    if (config.fadeInSec > 0.01 && t < config.fadeInSec) {
      fadeEnv *= clamp(t / config.fadeInSec, 0, 1);
    }
    if (config.fadeOutSec > 0.01 && t > totalDuration - config.fadeOutSec) {
      fadeEnv *= clamp((totalDuration - t) / config.fadeOutSec, 0, 1);
    }

    duckGainLinear[i] = dbToLinear(redDb) * fadeEnv;

    if (currentActivity > 0.25) {
      activeFrames++;
      sumActiveReduction += redDb;
      if (redDb < maxReduction) maxReduction = redDb;
      if (!inRegion) {
        inRegion = true;
        regionStart = t;
      }
    } else if (inRegion) {
      inRegion = false;
      if (t - regionStart >= 0.12) {
        speechRegions.push({ start: regionStart, end: t });
      }
    }
  }
  if (inRegion && totalDuration - regionStart >= 0.12) {
    speechRegions.push({ start: regionStart, end: totalDuration });
  }

  return {
    totalDuration,
    stepSec,
    frameCount,
    voicePeaks,
    musicPeaks,
    voiceRmsDb,
    duckGainLinear,
    duckReductionDb,
    duckActivity,
    speechRegions,
    stats: {
      speechPct: Math.round((activeFrames / frameCount) * 100),
      avgReductionDb: activeFrames > 0 ? Number((sumActiveReduction / activeFrames).toFixed(1)) : 0,
      maxReductionDb: Number(maxReduction.toFixed(1)),
      speechCount: speechRegions.length,
    },
  };
}

/**
 * Wires the Voice & Background Music graph into any BaseAudioContext (live or offline)
 * with exact scheduled ducking gain curves, dynamic Vocal Pocket EQ, Voice Clarity EQ,
 * and broadcast safety limiter.
 */
function wireAudioGraph(
  ctx: BaseAudioContext,
  voiceBuffer: AudioBuffer | null,
  musicBuffer: AudioBuffer | null,
  config: AudioDuckingConfig,
  analysis: DuckingAnalysisResult,
  opts: {
    startOffsetSec: number;
    bypassDucking: boolean;
    soloVoice: boolean;
    soloMusic: boolean;
    renderMode: 'mixed' | 'ducked-music' | 'processed-voice';
  }
): {
  sources: AudioBufferSourceNode[];
  voiceGainNode: GainNode | null;
  voiceLowEq: BiquadFilterNode | null;
  voiceHighEq: BiquadFilterNode | null;
  musicBaseGainNode: GainNode | null;
  musicLowEq: BiquadFilterNode | null;
  musicHighEq: BiquadFilterNode | null;
  musicDuckGain: GainNode | null;
  musicPocketEq: BiquadFilterNode | null;
} {
  const { startOffsetSec, bypassDucking, soloVoice, soloMusic, renderMode } = opts;
  const sources: AudioBufferSourceNode[] = [];
  const now = ctx.currentTime;
  const remaining = Math.max(0.05, analysis.totalDuration - startOffsetSec);

  // Master safety limiter prevents clipping on loud peaks
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.setValueAtTime(-1.2, now);
  limiter.knee.setValueAtTime(6, now);
  limiter.ratio.setValueAtTime(10, now);
  limiter.attack.setValueAtTime(0.003, now);
  limiter.release.setValueAtTime(0.12, now);
  limiter.connect(ctx.destination);

  const includeVoice =
    voiceBuffer &&
    renderMode !== 'ducked-music' &&
    !soloMusic;

  const includeMusic =
    musicBuffer &&
    renderMode !== 'processed-voice' &&
    !soloVoice;

  // --- VOICE CHAIN ---
  let voiceGainNode: GainNode | null = null;
  let voiceLowEq: BiquadFilterNode | null = null;
  let voiceHighEq: BiquadFilterNode | null = null;

  if (includeVoice && voiceBuffer) {
    const voiceStartGlobal = config.voiceOffsetSec;
    const voiceEndGlobal = config.voiceOffsetSec + voiceBuffer.duration;
    if (startOffsetSec < voiceEndGlobal) {
      const src = ctx.createBufferSource();
      src.buffer = voiceBuffer;

      voiceLowEq = ctx.createBiquadFilter();
      voiceLowEq.type = 'lowshelf';
      voiceLowEq.frequency.setValueAtTime(180, now);
      voiceLowEq.gain.setValueAtTime(config.voiceLowDb, now);

      voiceHighEq = ctx.createBiquadFilter();
      voiceHighEq.type = 'highshelf';
      voiceHighEq.frequency.setValueAtTime(5200, now);
      voiceHighEq.gain.setValueAtTime(config.voiceHighDb, now);

      voiceGainNode = ctx.createGain();
      voiceGainNode.gain.setValueAtTime(
        config.voiceGainDb <= -24 ? 0 : dbToLinear(config.voiceGainDb),
        now
      );

      src.connect(voiceLowEq);
      voiceLowEq.connect(voiceHighEq);

      if (config.voiceClarityBoost) {
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(85, now);
        hp.Q.setValueAtTime(0.7, now);

        const presence = ctx.createBiquadFilter();
        presence.type = 'peaking';
        presence.frequency.setValueAtTime(3200, now);
        presence.Q.setValueAtTime(1.1, now);
        presence.gain.setValueAtTime(2.4, now);

        const voiceComp = ctx.createDynamicsCompressor();
        voiceComp.threshold.setValueAtTime(-18, now);
        voiceComp.knee.setValueAtTime(10, now);
        voiceComp.ratio.setValueAtTime(3.2, now);
        voiceComp.attack.setValueAtTime(0.008, now);
        voiceComp.release.setValueAtTime(0.14, now);

        voiceHighEq.connect(hp);
        hp.connect(presence);
        presence.connect(voiceComp);
        voiceComp.connect(voiceGainNode);
      } else {
        voiceHighEq.connect(voiceGainNode);
      }

      voiceGainNode.connect(limiter);

      const when = now + Math.max(0, voiceStartGlobal - startOffsetSec);
      const offset = Math.max(0, startOffsetSec - voiceStartGlobal);
      const dur = Math.max(0.01, voiceBuffer.duration - offset);
      src.start(when, offset, dur);
      sources.push(src);
    }
  }

  // --- BACKGROUND MUSIC CHAIN ---
  let musicBaseGainNode: GainNode | null = null;
  let musicLowEq: BiquadFilterNode | null = null;
  let musicHighEq: BiquadFilterNode | null = null;
  let musicDuckGain: GainNode | null = null;
  let musicPocketEq: BiquadFilterNode | null = null;

  if (includeMusic && musicBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = musicBuffer;
    src.loop = config.loopMusic;
    if (config.loopMusic) {
      src.loopStart = 0;
      src.loopEnd = musicBuffer.duration;
    }

    musicLowEq = ctx.createBiquadFilter();
    musicLowEq.type = 'lowshelf';
    musicLowEq.frequency.setValueAtTime(160, now);
    musicLowEq.gain.setValueAtTime(config.musicLowDb, now);

    musicHighEq = ctx.createBiquadFilter();
    musicHighEq.type = 'highshelf';
    musicHighEq.frequency.setValueAtTime(5500, now);
    musicHighEq.gain.setValueAtTime(config.musicHighDb, now);

    musicBaseGainNode = ctx.createGain();
    musicBaseGainNode.gain.setValueAtTime(
      config.musicBaseDb <= -30 ? 0 : dbToLinear(config.musicBaseDb),
      now
    );

    musicPocketEq = ctx.createBiquadFilter();
    musicPocketEq.type = 'peaking';
    musicPocketEq.frequency.setValueAtTime(1350, now);
    musicPocketEq.Q.setValueAtTime(0.85, now);

    musicDuckGain = ctx.createGain();

    // Schedule exact ducking gain + dynamic vocal pocket EQ curve from startOffsetSec to end
    const startFrame = clamp(
      Math.floor(startOffsetSec / analysis.stepSec),
      0,
      analysis.frameCount - 1
    );
    const sliceLen = Math.max(2, analysis.frameCount - startFrame);
    const gainCurve = new Float32Array(sliceLen);
    const eqCurve = new Float32Array(sliceLen);

    for (let k = 0; k < sliceLen; k++) {
      const idx = Math.min(analysis.frameCount - 1, startFrame + k);
      const t = idx * analysis.stepSec;
      let fadeEnv = 1;
      if (config.fadeInSec > 0.01 && t < config.fadeInSec) {
        fadeEnv *= clamp(t / config.fadeInSec, 0, 1);
      }
      if (config.fadeOutSec > 0.01 && t > analysis.totalDuration - config.fadeOutSec) {
        fadeEnv *= clamp((analysis.totalDuration - t) / config.fadeOutSec, 0, 1);
      }

      if (bypassDucking) {
        gainCurve[k] = fadeEnv;
        eqCurve[k] = 0;
      } else {
        gainCurve[k] = analysis.duckGainLinear[idx];
        eqCurve[k] = config.vocalPocketDb * analysis.duckActivity[idx];
      }
    }

    musicDuckGain.gain.setValueCurveAtTime(gainCurve, now, remaining);
    musicPocketEq.gain.setValueCurveAtTime(eqCurve, now, remaining);

    src.connect(musicLowEq);
    musicLowEq.connect(musicHighEq);
    musicHighEq.connect(musicBaseGainNode);
    musicBaseGainNode.connect(musicPocketEq);
    musicPocketEq.connect(musicDuckGain);
    musicDuckGain.connect(limiter);

    const rawMusicPos = config.musicOffsetSec + startOffsetSec;
    if (config.loopMusic) {
      const wrappedOffset = rawMusicPos % Math.max(0.05, musicBuffer.duration);
      src.start(now, wrappedOffset, remaining);
      sources.push(src);
    } else if (rawMusicPos < musicBuffer.duration) {
      const playDur = Math.min(remaining, musicBuffer.duration - rawMusicPos);
      src.start(now, rawMusicPos, playDur);
      sources.push(src);
    }
  }

  return {
    sources,
    voiceGainNode,
    voiceLowEq,
    voiceHighEq,
    musicBaseGainNode,
    musicLowEq,
    musicHighEq,
    musicDuckGain,
    musicPocketEq,
  };
}

/**
 * Live Web Audio Playback controller with instant seek, bypass compare, solo, and zero-stutter live Volume/High/Low EQ controls.
 */
export class DuckingLivePlayer {
  private ctx: AudioContext | null = null;
  private sources: AudioBufferSourceNode[] = [];
  private voiceGainNode: GainNode | null = null;
  private voiceLowEq: BiquadFilterNode | null = null;
  private voiceHighEq: BiquadFilterNode | null = null;
  private musicBaseGainNode: GainNode | null = null;
  private musicLowEq: BiquadFilterNode | null = null;
  private musicHighEq: BiquadFilterNode | null = null;
  private startedAtCtx = 0;
  private startOffset = 0;
  private playing = false;

  public start(
    voiceBuffer: AudioBuffer | null,
    musicBuffer: AudioBuffer | null,
    config: AudioDuckingConfig,
    analysis: DuckingAnalysisResult,
    fromSec: number,
    opts: { bypassDucking: boolean; soloVoice: boolean; soloMusic: boolean }
  ) {
    this.stop();
    const ctx = getSharedAudioContext();
    this.ctx = ctx;
    this.startOffset = clamp(fromSec, 0, Math.max(0, analysis.totalDuration - 0.02));
    this.startedAtCtx = ctx.currentTime;
    this.playing = true;

    const wired = wireAudioGraph(ctx, voiceBuffer, musicBuffer, config, analysis, {
      startOffsetSec: this.startOffset,
      bypassDucking: opts.bypassDucking,
      soloVoice: opts.soloVoice,
      soloMusic: opts.soloMusic,
      renderMode: 'mixed',
    });
    this.sources = wired.sources;
    this.voiceGainNode = wired.voiceGainNode;
    this.voiceLowEq = wired.voiceLowEq;
    this.voiceHighEq = wired.voiceHighEq;
    this.musicBaseGainNode = wired.musicBaseGainNode;
    this.musicLowEq = wired.musicLowEq;
    this.musicHighEq = wired.musicHighEq;
  }

  /** Smoothly adjusts Voice & Background Music Volume, Low (Bass), and High (Treble) live without restarting playback */
  public updateLiveMix(config: AudioDuckingConfig) {
    if (!this.ctx || !this.playing) return;
    const now = this.ctx.currentTime;
    const tc = 0.025;
    if (this.voiceGainNode) {
      this.voiceGainNode.gain.setTargetAtTime(
        config.voiceGainDb <= -24 ? 0 : dbToLinear(config.voiceGainDb),
        now,
        tc
      );
    }
    if (this.voiceLowEq) {
      this.voiceLowEq.gain.setTargetAtTime(config.voiceLowDb, now, tc);
    }
    if (this.voiceHighEq) {
      this.voiceHighEq.gain.setTargetAtTime(config.voiceHighDb, now, tc);
    }
    if (this.musicBaseGainNode) {
      this.musicBaseGainNode.gain.setTargetAtTime(
        config.musicBaseDb <= -30 ? 0 : dbToLinear(config.musicBaseDb),
        now,
        tc
      );
    }
    if (this.musicLowEq) {
      this.musicLowEq.gain.setTargetAtTime(config.musicLowDb, now, tc);
    }
    if (this.musicHighEq) {
      this.musicHighEq.gain.setTargetAtTime(config.musicHighDb, now, tc);
    }
  }

  public getCurrentTime(): number {
    if (!this.ctx || !this.playing) return this.startOffset;
    return this.startOffset + Math.max(0, this.ctx.currentTime - this.startedAtCtx);
  }

  public stop() {
    this.playing = false;
    this.voiceGainNode = null;
    this.voiceLowEq = null;
    this.voiceHighEq = null;
    this.musicBaseGainNode = null;
    this.musicLowEq = null;
    this.musicHighEq = null;
    for (const s of this.sources) {
      try {
        s.stop();
      } catch {
        // ignore
      }
      try {
        s.disconnect();
      } catch {
        // ignore
      }
    }
    this.sources = [];
    if (this.ctx) {
      const old = this.ctx;
      this.ctx = null;
      old.close().catch(() => {});
    }
  }
}

/** Encodes a stereo/mono AudioBuffer into a clean 16-bit PCM WAV Blob */
export function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, Math.max(1, buffer.numberOfChannels));
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataByteLength = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // 16-bit
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  const chData: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    chData.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = clamp(chData[ch][i], -1, 1);
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

/** Computes normalized 0..1 waveform bars directly from an AudioBuffer */
export function computeWaveformBarsFromBuffer(buffer: AudioBuffer, bars = 64): number[] {
  const data = buffer.getChannelData(0);
  if (data.length === 0) return new Array(bars).fill(0.2);
  const blockSize = Math.max(1, Math.floor(data.length / bars));
  const out: number[] = [];
  let maxPeak = 0.001;

  for (let i = 0; i < bars; i++) {
    const start = i * blockSize;
    const step = Math.max(1, Math.floor(blockSize / 48));
    let peak = 0;
    for (let j = 0; j < blockSize && start + j < data.length; j += step) {
      const v = Math.abs(data[start + j]);
      if (v > peak) peak = v;
    }
    out.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }

  return out.map((v) => clamp(v / maxPeak, 0.08, 1));
}

/**
 * Offline renders the exact ducked audio (full mix, ducked music stem, or aligned voice stem)
 * at full 44.1kHz Stereo 16-bit WAV quality.
 */
export async function renderDuckedAudioToWav(
  voiceBuffer: AudioBuffer | null,
  musicBuffer: AudioBuffer | null,
  config: AudioDuckingConfig,
  analysis: DuckingAnalysisResult,
  renderMode: 'mixed' | 'ducked-music' | 'processed-voice' = 'mixed'
): Promise<{ blob: Blob; waveform: number[]; durationSec: number }> {
  const sampleRate = 44100;
  const totalSamples = Math.max(sampleRate, Math.ceil(analysis.totalDuration * sampleRate));
  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);

  wireAudioGraph(offline, voiceBuffer, musicBuffer, config, analysis, {
    startOffsetSec: 0,
    bypassDucking: false,
    soloVoice: false,
    soloMusic: false,
    renderMode,
  });

  const rendered = await offline.startRendering();
  const blob = encodeAudioBufferToWavBlob(rendered);
  const waveform = computeWaveformBarsFromBuffer(rendered, 64);

  return {
    blob,
    waveform,
    durationSec: rendered.duration,
  };
}

/**
 * Renders the studio-grade dual-lane Waveform & Ducking Automation Visualizer on Canvas 2D.
 */
export function drawDuckingTimelineCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  analysis: DuckingAnalysisResult,
  config: AudioDuckingConfig,
  opts: {
    currentTime: number;
    hoverTime: number | null;
    bypassDucking: boolean;
    hasVoice: boolean;
    hasMusic: boolean;
    isUr: boolean;
  }
) {
  const dpr = window.devicePixelRatio || 1;
  ctx.save();
  ctx.scale(dpr, dpr);

  // Dark studio DAW canvas surface
  ctx.fillStyle = '#0B1120';
  ctx.fillRect(0, 0, width, height);

  const rulerH = 28;
  const laneGap = 10;
  const padX = 14;
  const padBottom = 14;
  const innerW = Math.max(40, width - padX * 2);
  const availH = Math.max(120, height - rulerH - laneGap - padBottom);
  const voiceLaneY = rulerH;
  const voiceLaneH = Math.round(availH * 0.44);
  const musicLaneY = voiceLaneY + voiceLaneH + laneGap;
  const musicLaneH = availH - voiceLaneH;

  const totalDur = Math.max(0.5, analysis.totalDuration);

  // --- TIME RULER ---
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, width, rulerH);
  ctx.strokeStyle = 'rgba(148,163,184,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, rulerH - 0.5);
  ctx.lineTo(width, rulerH - 0.5);
  ctx.stroke();

  const tickInterval =
    totalDur <= 12 ? 1 : totalDur <= 30 ? 2 : totalDur <= 90 ? 5 : totalDur <= 240 ? 15 : 30;
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.textBaseline = 'middle';

  for (let t = 0; t <= totalDur + 0.001; t += tickInterval) {
    const x = padX + (t / totalDur) * innerW;
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.beginPath();
    ctx.moveTo(x, rulerH - 7);
    ctx.lineTo(x, rulerH);
    ctx.stroke();

    // Subtle vertical grid lines through lanes
    ctx.strokeStyle = 'rgba(148,163,184,0.06)';
    ctx.beginPath();
    ctx.moveTo(x, rulerH);
    ctx.lineTo(x, height - padBottom);
    ctx.stroke();

    const mins = Math.floor(t / 60);
    const secs = Math.floor(t % 60);
    const label = `${mins}:${String(secs).padStart(2, '0')}`;
    if (x < width - 34) {
      ctx.fillText(label, x + 4, rulerH * 0.48);
    }
  }

  // --- LANE BACKGROUNDS ---
  const drawLaneCard = (y: number, h: number, label: string, accent: string) => {
    ctx.fillStyle = '#111A2E';
    ctx.beginPath();
    ctx.roundRect(padX, y, innerW, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Center zero line
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.beginPath();
    ctx.moveTo(padX + 6, y + h / 2);
    ctx.lineTo(padX + innerW - 6, y + h / 2);
    ctx.stroke();

    // Clean lane label top-left
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = accent;
    ctx.textBaseline = 'top';
    ctx.fillText(label, padX + 10, y + 8);
  };

  drawLaneCard(
    voiceLaneY,
    voiceLaneH,
    opts.isUr ? 'اوریجنل آواز (Voiceover)' : 'Original Voice',
    '#60A5FA'
  );
  drawLaneCard(
    musicLaneY,
    musicLaneH,
    opts.isUr
      ? 'بیک گراؤنڈ میوزک + آٹو ڈکنگ کرو'
      : 'Background Music & Auto-Ducking Curve',
    '#34D399'
  );

  // --- DETECTED SPEECH REGIONS HIGHLIGHT ---
  for (const reg of analysis.speechRegions) {
    const rx1 = padX + (reg.start / totalDur) * innerW;
    const rx2 = padX + (reg.end / totalDur) * innerW;
    ctx.fillStyle = 'rgba(59, 130, 246, 0.11)';
    ctx.fillRect(rx1, voiceLaneY + 1, Math.max(2, rx2 - rx1), voiceLaneH - 2);

    if (!opts.bypassDucking) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
      ctx.fillRect(rx1, musicLaneY + 1, Math.max(2, rx2 - rx1), musicLaneH - 2);
    }
  }

  // --- VOICE WAVEFORM ---
  const barCount = Math.min(260, Math.max(60, Math.floor(innerW / 3)));
  const barW = innerW / barCount;
  const voiceMidY = voiceLaneY + voiceLaneH * 0.54;
  const voiceMaxAmp = voiceLaneH * 0.36;

  if (opts.hasVoice) {
    for (let b = 0; b < barCount; b++) {
      const fStart = Math.floor((b / barCount) * analysis.frameCount);
      const fEnd = Math.max(fStart + 1, Math.floor(((b + 1) / barCount) * analysis.frameCount));
      let peak = 0;
      let active = 0;
      for (let f = fStart; f < fEnd && f < analysis.frameCount; f++) {
        if (analysis.voicePeaks[f] > peak) peak = analysis.voicePeaks[f];
        if (analysis.duckActivity[f] > active) active = analysis.duckActivity[f];
      }
      const x = padX + b * barW;
      const amp = Math.max(1.5, peak * voiceMaxAmp);
      ctx.fillStyle = active > 0.25 ? '#60A5FA' : 'rgba(148,163,184,0.45)';
      ctx.fillRect(x + 0.5, voiceMidY - amp, Math.max(1.2, barW - 1.2), amp * 2);
    }
  } else {
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      opts.isUr ? 'اوریجنل آواز اپ لوڈ کریں یا ڈیمو لوڈ کریں' : 'Upload Original Voice or load Demo Audio',
      padX + innerW / 2,
      voiceMidY
    );
    ctx.textAlign = 'left';
  }

  // --- BACKGROUND MUSIC WAVEFORM (RAW GHOST + DUCKED WAVE) ---
  const musicMidY = musicLaneY + musicLaneH * 0.55;
  const musicMaxAmp = musicLaneH * 0.35;

  if (opts.hasMusic) {
    for (let b = 0; b < barCount; b++) {
      const fStart = Math.floor((b / barCount) * analysis.frameCount);
      const fEnd = Math.max(fStart + 1, Math.floor(((b + 1) / barCount) * analysis.frameCount));
      let peak = 0;
      let gainSum = 0;
      let n = 0;
      for (let f = fStart; f < fEnd && f < analysis.frameCount; f++) {
        if (analysis.musicPeaks[f] > peak) peak = analysis.musicPeaks[f];
        gainSum += analysis.duckGainLinear[f];
        n++;
      }
      const avgGain = n > 0 ? gainSum / n : 1;
      const x = padX + b * barW;
      const rawAmp = Math.max(1.5, peak * musicMaxAmp);
      const duckedAmp = Math.max(1.2, rawAmp * (opts.bypassDucking ? 1 : avgGain));

      // Ghost raw unducked music silhouette
      if (!opts.bypassDucking && rawAmp > duckedAmp + 1) {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
        ctx.fillRect(x + 0.5, musicMidY - rawAmp, Math.max(1.2, barW - 1.2), rawAmp * 2);
      }

      // Live ducked music waveform
      ctx.fillStyle = opts.bypassDucking ? '#34D399' : '#10B981';
      ctx.fillRect(x + 0.5, musicMidY - duckedAmp, Math.max(1.2, barW - 1.2), duckedAmp * 2);
    }

    // --- AUTOMATION DUCKING CURVE OVERLAY ---
    if (!opts.bypassDucking) {
      const curveTop = musicLaneY + 24;
      const curveBot = musicLaneY + musicLaneH - 14;
      const curveSpan = Math.max(18, curveBot - curveTop);

      ctx.beginPath();
      for (let b = 0; b <= barCount; b++) {
        const idx = clamp(
          Math.floor((b / barCount) * (analysis.frameCount - 1)),
          0,
          analysis.frameCount - 1
        );
        const x = padX + (b / barCount) * innerW;
        // Map gain 1.0 -> curveTop, gain 0.0 -> curveBot
        const g = clamp(analysis.duckGainLinear[idx], 0, 1);
        const y = curveTop + (1 - g) * curveSpan;
        if (b === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Right-hand depth scale label
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#FBBF24';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(`0 dB → ${config.duckAmountDb} dB`, padX + innerW - 10, musicLaneY + 8);
      ctx.textAlign = 'left';
    }
  } else {
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      opts.isUr ? 'بیک گراؤنڈ میوزک اپ لوڈ کریں یا ڈیمو لوڈ کریں' : 'Upload Background Music or load Demo Music',
      padX + innerW / 2,
      musicMidY
    );
    ctx.textAlign = 'left';
  }

  // --- HOVER LINE ---
  if (opts.hoverTime !== null) {
    const hx = padX + clamp(opts.hoverTime / totalDur, 0, 1) * innerW;
    ctx.strokeStyle = 'rgba(226,232,240,0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(hx, rulerH);
    ctx.lineTo(hx, height - padBottom);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // --- PLAYHEAD CURSOR ---
  const px = padX + clamp(opts.currentTime / totalDur, 0, 1) * innerW;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(px, rulerH - 2);
  ctx.lineTo(px, height - padBottom);
  ctx.stroke();

  // Playhead cap triangle
  ctx.fillStyle = '#3B82F6';
  ctx.beginPath();
  ctx.moveTo(px - 6, rulerH - 10);
  ctx.lineTo(px + 6, rulerH - 10);
  ctx.lineTo(px, rulerH);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
