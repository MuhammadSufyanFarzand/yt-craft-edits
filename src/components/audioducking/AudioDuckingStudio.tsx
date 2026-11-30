import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  CheckCircle2,
  Download,
  Headphones,
  Layers,
  Mic,
  Music,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  analyzeAndComputeDucking,
  decodeAudioFile,
  drawDuckingTimelineCanvas,
  DuckingLivePlayer,
  generateDemoMusicBuffer,
  generateDemoVoiceBuffer,
  renderDuckedAudioToWav,
} from '../../lib/audioDuckingEngine';
import { CopySet, Lang } from '../../lib/i18n';
import { downloadBlob } from '../../lib/zipBuilder';
import {
  applyDuckingTemplate,
  AUDIO_DUCKING_TEMPLATES,
  AudioDuckingConfig,
  AudioDuckingTemplateId,
  createDefaultAudioDuckingConfig,
  DemoMusicStyle,
  MasterAudioTransferTrack,
} from '../../types/audioDucking';

interface AudioDuckingStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  /** Sends rendered voice + ducked background music directly into Master Studio's Audio Section */
  onSendAudioToMaster?: (tracks: MasterAudioTransferTrack[]) => Promise<void> | void;
}

type LeftTab = 'tracks' | 'ducking' | 'timing';

function formatTimecode(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${tenths}`;
}

export function AudioDuckingStudio({
  lang,
  onSendAudioToMaster,
}: AudioDuckingStudioProps) {
  const isUr = lang === 'ur';

  const [config, setConfig] = useState<AudioDuckingConfig>(() =>
    createDefaultAudioDuckingConfig('youtube-doc')
  );
  const [leftTab, setLeftTab] = useState<LeftTab>('tracks');

  // Loaded AudioBuffers (start with instant demo voice + music so users see live ducking immediately)
  const [voiceBuffer, setVoiceBuffer] = useState<AudioBuffer | null>(() =>
    generateDemoVoiceBuffer()
  );
  const [voiceName, setVoiceName] = useState<string>('Sample Voiceover.wav');
  const [isDemoVoice, setIsDemoVoice] = useState<boolean>(true);

  const [musicBuffer, setMusicBuffer] = useState<AudioBuffer | null>(() =>
    generateDemoMusicBuffer('cinematic')
  );
  const [musicName, setMusicName] = useState<string>('Cinematic Bed (Demo).wav');
  const [isDemoMusic, setIsDemoMusic] = useState<boolean>(true);
  const [demoMusicStyle, setDemoMusicStyle] = useState<DemoMusicStyle>('cinematic');

  // Playback & Audition State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [bypassDucking, setBypassDucking] = useState<boolean>(false);
  const [soloVoice, setSoloVoice] = useState<boolean>(false);
  const [soloMusic, setSoloMusic] = useState<boolean>(false);

  // Loading / Export State
  const [decodingTarget, setDecodingTarget] = useState<'voice' | 'music' | null>(null);
  const [busyAction, setBusyAction] = useState<'mix' | 'stem' | 'master' | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const voiceInputRef = useRef<HTMLInputElement | null>(null);
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<DuckingLivePlayer>(new DuckingLivePlayer());
  const isScrubbingRef = useRef<boolean>(false);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 860, h: 350 });

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Stop Web Audio player on unmount
  useEffect(() => {
    const player = playerRef.current;
    return () => {
      player.stop();
    };
  }, []);

  // Recompute real-time DSP ducking curve whenever audio or parameters change
  const analysis = useMemo(
    () => analyzeAndComputeDucking(voiceBuffer, musicBuffer, config),
    [voiceBuffer, musicBuffer, config]
  );

  // Clamp currentTime when duration shrinks
  useEffect(() => {
    if (currentTime > analysis.totalDuration) {
      setCurrentTime(0);
    }
  }, [analysis.totalDuration, currentTime]);

  // Responsive canvas observer
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 120) {
        setCanvasSize({
          w: Math.round(rect.width),
          h: Math.max(310, Math.min(400, Math.round(rect.width * 0.42))),
        });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Live playback timer loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const t = playerRef.current.getCurrentTime();
      if (t >= analysis.totalDuration) {
        playerRef.current.stop();
        setIsPlaying(false);
        setCurrentTime(0);
        return;
      }
      setCurrentTime(t);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, analysis.totalDuration]);

  // If user edits settings/bypass/solo while playing, seamlessly re-sync playback from current playhead
  const restartPlaybackAt = useCallback(
    (seekSec: number) => {
      if (!voiceBuffer && !musicBuffer) return;
      playerRef.current.start(voiceBuffer, musicBuffer, config, analysis, seekSec, {
        bypassDucking,
        soloVoice,
        soloMusic,
      });
      setIsPlaying(true);
    },
    [voiceBuffer, musicBuffer, config, analysis, bypassDucking, soloVoice, soloMusic]
  );

  // Live Volume / Low / High EQ changes update smoothly in real time with ZERO playback restart
  useEffect(() => {
    if (isPlaying) {
      playerRef.current.updateLiveMix(config);
    }
  }, [
    isPlaying,
    config.voiceGainDb,
    config.voiceLowDb,
    config.voiceHighDb,
    config.musicBaseDb,
    config.musicLowDb,
    config.musicHighDb,
  ]);

  // If user edits ducking curve / timing / bypass / solo while playing, re-sync scheduled curve cleanly
  useEffect(() => {
    if (isPlaying) {
      const pos = playerRef.current.getCurrentTime();
      playerRef.current.start(voiceBuffer, musicBuffer, config, analysis, pos, {
        bypassDucking,
        soloVoice,
        soloMusic,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    config.templateId,
    config.thresholdDb,
    config.duckAmountDb,
    config.attackMs,
    config.holdMs,
    config.releaseMs,
    config.lookaheadMs,
    config.vocalPocketDb,
    config.voiceOffsetSec,
    config.musicOffsetSec,
    config.outroTailSec,
    config.fadeInSec,
    config.fadeOutSec,
    config.loopMusic,
    config.voiceClarityBoost,
    bypassDucking,
    soloVoice,
    soloMusic,
  ]);

  // Paint Canvas 2D waveform & ducking automation curve
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvasSize.w * dpr);
    canvas.height = Math.round(canvasSize.h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawDuckingTimelineCanvas(ctx, canvasSize.w, canvasSize.h, analysis, config, {
      currentTime,
      hoverTime,
      bypassDucking,
      hasVoice: Boolean(voiceBuffer),
      hasMusic: Boolean(musicBuffer),
      isUr,
    });
  }, [
    canvasSize,
    analysis,
    config,
    currentTime,
    hoverTime,
    bypassDucking,
    voiceBuffer,
    musicBuffer,
    isUr,
  ]);

  const updateConfig = useCallback((patch: Partial<AudioDuckingConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectTemplate = useCallback((id: AudioDuckingTemplateId) => {
    setConfig((prev) => applyDuckingTemplate(prev, id));
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (!voiceBuffer && !musicBuffer) {
      showToast(
        isUr
          ? 'پہلے آواز یا بیک گراؤنڈ میوزک اپ لوڈ کریں'
          : 'Please upload voice or background music first'
      );
      return;
    }
    if (isPlaying) {
      const pos = playerRef.current.getCurrentTime();
      playerRef.current.stop();
      setCurrentTime(pos);
      setIsPlaying(false);
    } else {
      const startAt = currentTime >= analysis.totalDuration - 0.08 ? 0 : currentTime;
      restartPlaybackAt(startAt);
    }
  }, [voiceBuffer, musicBuffer, isPlaying, currentTime, analysis.totalDuration, restartPlaybackAt, showToast, isUr]);

  const handleRestart = useCallback(() => {
    setCurrentTime(0);
    if (isPlaying) {
      restartPlaybackAt(0);
    }
  }, [isPlaying, restartPlaybackAt]);

  const handleUploadVoice = useCallback(
    async (file: File | null | undefined) => {
      if (!file) return;
      setDecodingTarget('voice');
      try {
        playerRef.current.stop();
        setIsPlaying(false);
        const decoded = await decodeAudioFile(file);
        setVoiceBuffer(decoded);
        setVoiceName(file.name);
        setIsDemoVoice(false);
        setCurrentTime(0);
        showToast(
          isUr
            ? `اوریجنل آواز لوڈ ہو گئی (${decoded.duration.toFixed(1)}s)`
            : `Original sound loaded (${decoded.duration.toFixed(1)}s)`
        );
      } catch {
        showToast(
          isUr
            ? 'آڈیو فائل ڈی کوڈ نہیں ہو سکی — MP3, WAV, M4A یا MP4 استعمال کریں'
            : 'Could not decode audio — try MP3, WAV, M4A, or MP4'
        );
      } finally {
        setDecodingTarget(null);
      }
    },
    [isUr, showToast]
  );

  const handleUploadMusic = useCallback(
    async (file: File | null | undefined) => {
      if (!file) return;
      setDecodingTarget('music');
      try {
        playerRef.current.stop();
        setIsPlaying(false);
        const decoded = await decodeAudioFile(file);
        setMusicBuffer(decoded);
        setMusicName(file.name);
        setIsDemoMusic(false);
        updateConfig({ musicOffsetSec: 0 });
        setCurrentTime(0);
        showToast(
          isUr
            ? `بیک گراؤنڈ میوزک لوڈ ہو گیا (${decoded.duration.toFixed(1)}s)`
            : `Background music loaded (${decoded.duration.toFixed(1)}s)`
        );
      } catch {
        showToast(
          isUr
            ? 'میوزک فائل ڈی کوڈ نہیں ہو سکی — MP3, WAV, M4A یا MP4 استعمال کریں'
            : 'Could not decode music — try MP3, WAV, M4A, or MP4'
        );
      } finally {
        setDecodingTarget(null);
      }
    },
    [isUr, showToast, updateConfig]
  );

  const handleLoadDemoMusic = useCallback(
    (style: DemoMusicStyle) => {
      playerRef.current.stop();
      setIsPlaying(false);
      setDemoMusicStyle(style);
      const buf = generateDemoMusicBuffer(style);
      setMusicBuffer(buf);
      setIsDemoMusic(true);
      const labels: Record<DemoMusicStyle, string> = {
        cinematic: 'Cinematic Bed (Demo).wav',
        lofi: 'Lo-Fi Chill Bed (Demo).wav',
        upbeat: 'Upbeat Energy Bed (Demo).wav',
      };
      setMusicName(labels[style]);
      updateConfig({ musicOffsetSec: 0 });
    },
    [updateConfig]
  );

  const handleLoadDemoVoice = useCallback(() => {
    playerRef.current.stop();
    setIsPlaying(false);
    setVoiceBuffer(generateDemoVoiceBuffer());
    setVoiceName('Sample Voiceover.wav');
    setIsDemoVoice(true);
  }, []);

  // Interactive Canvas Scrubbing
  const clientXToTime = useCallback(
    (clientX: number): number => {
      const canvas = canvasRef.current;
      if (!canvas) return 0;
      const rect = canvas.getBoundingClientRect();
      const padX = 14;
      const innerW = Math.max(40, rect.width - padX * 2);
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left - padX) / innerW));
      return ratio * analysis.totalDuration;
    },
    [analysis.totalDuration]
  );

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isScrubbingRef.current = true;
    const t = clientXToTime(e.clientX);
    setCurrentTime(t);
    if (isPlaying) {
      restartPlaybackAt(t);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const t = clientXToTime(e.clientX);
    setHoverTime(t);
    if (isScrubbingRef.current) {
      setCurrentTime(t);
      if (isPlaying) {
        restartPlaybackAt(t);
      }
    }
  };

  const handleCanvasPointerUp = () => {
    isScrubbingRef.current = false;
  };

  // Download Mixed WAV or Ducked Music Stem WAV
  const handleDownloadWav = useCallback(
    async (mode: 'mixed' | 'ducked-music') => {
      if (!voiceBuffer && !musicBuffer) return;
      setBusyAction(mode === 'mixed' ? 'mix' : 'stem');
      try {
        const res = await renderDuckedAudioToWav(
          voiceBuffer,
          musicBuffer,
          config,
          analysis,
          mode
        );
        const tplSlug = config.templateId;
        const filename =
          mode === 'mixed'
            ? `auto-ducked-mix-${tplSlug}.wav`
            : `ducked-bg-music-${tplSlug}.wav`;
        downloadBlob(res.blob, filename);
        showToast(
          mode === 'mixed'
            ? isUr
              ? 'مکسڈ آڈیو WAV ڈاؤن لوڈ ہو گئی'
              : 'Mixed auto-ducked WAV downloaded'
            : isUr
            ? 'ڈک شدہ بیک گراؤنڈ میوزک ڈاؤن لوڈ ہو گیا'
            : 'Ducked background music stem downloaded'
        );
      } catch {
        showToast(isUr ? 'آڈیو ایکسپورٹ ناکام ہو گئی' : 'Audio export failed');
      } finally {
        setBusyAction(null);
      }
    },
    [voiceBuffer, musicBuffer, config, analysis, showToast, isUr]
  );

  // Send directly to Master Video Studio's Audio Section (Voice + Ducked Music OR Combined Mix)
  const handleSendToMaster = useCallback(async () => {
    if (!onSendAudioToMaster) return;
    if (!voiceBuffer && !musicBuffer) {
      showToast(
        isUr ? 'پہلے آواز یا میوزک شامل کریں' : 'Load voice or background music first'
      );
      return;
    }

    playerRef.current.stop();
    setIsPlaying(false);
    setBusyAction('master');

    try {
      const tpl = AUDIO_DUCKING_TEMPLATES.find((t) => t.id === config.templateId);
      const tplLabel = tpl ? (isUr ? tpl.nameUr : tpl.nameEn) : config.templateId;
      const baseVoiceName = voiceName.replace(/\.[^.]+$/, '');
      const baseMusicName = musicName.replace(/\.[^.]+$/, '');

      if (config.masterExportMode === 'both-separate' && voiceBuffer && musicBuffer) {
        // Render BOTH synced stems so both Original Sound AND Ducked Background Music appear in Master Studio's Audio section!
        const [voiceRes, musicRes] = await Promise.all([
          renderDuckedAudioToWav(voiceBuffer, musicBuffer, config, analysis, 'processed-voice'),
          renderDuckedAudioToWav(voiceBuffer, musicBuffer, config, analysis, 'ducked-music'),
        ]);

        await onSendAudioToMaster([
          {
            blob: voiceRes.blob,
            name: `${isUr ? 'اوریجنل آواز' : 'Voice'} · ${baseVoiceName}`,
            volume: 1.0,
            role: 'voice',
            waveform: voiceRes.waveform,
            durationSec: voiceRes.durationSec,
          },
          {
            blob: musicRes.blob,
            name: `${isUr ? 'ڈکڈ میوزک' : 'Ducked Music'} (${tplLabel}) · ${baseMusicName}`,
            volume: 1.0,
            role: 'music',
            waveform: musicRes.waveform,
            durationSec: musicRes.durationSec,
          },
        ]);
      } else {
        // Single combined mixed audio track
        const mixRes = await renderDuckedAudioToWav(
          voiceBuffer,
          musicBuffer,
          config,
          analysis,
          'mixed'
        );

        await onSendAudioToMaster([
          {
            blob: mixRes.blob,
            name: `${isUr ? 'آٹو ڈکڈ مکس' : 'Auto-Ducked Mix'} (${tplLabel})`,
            volume: 1.0,
            role: 'mixed',
            waveform: mixRes.waveform,
            durationSec: mixRes.durationSec,
          },
        ]);
      }
    } catch {
      showToast(
        isUr ? 'ماسٹر اسٹوڈیو میں آڈیو بھیجنے میں مسئلہ آیا' : 'Failed to send audio to Master Studio'
      );
    } finally {
      setBusyAction(null);
    }
  }, [
    onSendAudioToMaster,
    voiceBuffer,
    musicBuffer,
    config,
    analysis,
    voiceName,
    musicName,
    isUr,
    showToast,
  ]);

  // Real-time live meter values at current playhead
  const playheadFrameIdx = Math.min(
    analysis.frameCount - 1,
    Math.max(0, Math.floor(currentTime / analysis.stepSec))
  );
  const liveVoicePeak = analysis.voicePeaks[playheadFrameIdx] ?? 0;
  const liveReductionDb = bypassDucking
    ? 0
    : analysis.duckReductionDb[playheadFrameIdx] ?? 0;
  const liveDuckRatio = Math.min(
    1,
    Math.abs(liveReductionDb) / Math.max(1, Math.abs(config.duckAmountDb))
  );
  const activeTemplate =
    AUDIO_DUCKING_TEMPLATES.find((t) => t.id === config.templateId) ?? AUDIO_DUCKING_TEMPLATES[0];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      {/* Hidden File Inputs */}
      <input
        ref={voiceInputRef}
        type="file"
        accept="audio/*,video/*"
        className="hidden"
        onChange={(e) => {
          void handleUploadVoice(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={musicInputRef}
        type="file"
        accept="audio/*,video/*"
        className="hidden"
        onChange={(e) => {
          void handleUploadMusic(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Top Action Toolbar */}
      <div className="px-5 py-3.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <AudioLines className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 truncate">
              {isUr ? 'آٹو آڈیو ڈکنگ اسٹوڈیو' : 'Auto Audio Ducking Studio'}
            </h2>
            <p className="text-xs text-slate-500 truncate">
              {isUr
                ? `${activeTemplate.nameUr} · 8 ڈکنگ اسٹائل ٹیمپلیٹس · ماسٹر آڈیو لنکڈ`
                : `${activeTemplate.nameEn} · 8 Ducking Style Templates · Linked to Master Audio`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* A/B Ducking Compare Switch */}
          <div className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setBypassDucking(false)}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !bypassDucking
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isUr ? 'ڈکنگ آن' : 'Ducking ON'}
            </button>
            <button
              type="button"
              onClick={() => setBypassDucking(true)}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                bypassDucking
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isUr ? 'بغیر ڈکنگ موازنہ' : 'Raw Compare'}
            </button>
          </div>

          <button
            type="button"
            disabled={busyAction !== null || (!voiceBuffer && !musicBuffer)}
            onClick={() => handleDownloadWav('mixed')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {busyAction === 'mix'
                ? isUr
                  ? 'تیار ہو رہا ہے...'
                  : 'Rendering...'
                : isUr
                ? 'مکسڈ WAV'
                : 'Mixed WAV'}
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null || !musicBuffer}
            onClick={() => handleDownloadWav('ducked-music')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Music className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {busyAction === 'stem'
                ? isUr
                  ? 'تیار ہو رہا ہے...'
                  : 'Rendering...'
                : isUr
                ? 'ڈکڈ میوزک WAV'
                : 'Ducked Music WAV'}
            </span>
          </button>

          {onSendAudioToMaster && (
            <button
              type="button"
              disabled={busyAction !== null || (!voiceBuffer && !musicBuffer)}
              onClick={handleSendToMaster}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>
                {busyAction === 'master'
                  ? isUr
                    ? 'ماسٹر آڈیو میں جا رہا ہے...'
                    : 'Sending to Master Audio...'
                  : isUr
                  ? 'ماسٹر آڈیو سیکشن میں بھیجیں'
                  : 'Send to Master Audio'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT CONTROL SIDEBAR */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-e border-slate-200 bg-slate-50/60 flex flex-col">
          {/* Segmented Left Tabs */}
          <div className="p-3 border-b border-slate-200 bg-white">
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setLeftTab('tracks')}
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  leftTab === 'tracks'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isUr ? 'آڈیو اور ٹیمپلیٹس' : 'Tracks & Styles'}
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('ducking')}
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  leftTab === 'ducking'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isUr ? 'ڈکنگ کنٹرولز' : 'Ducking DSP'}
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('timing')}
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  leftTab === 'timing'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isUr ? 'ٹائمنگ اور ماسٹر' : 'Timing & Mix'}
              </button>
            </div>
          </div>

          <div className="p-4 space-y-5 lg:max-h-[700px] lg:overflow-y-auto">
            {leftTab === 'tracks' && (
              <>
                {/* 1. Original Sound / Voiceover Upload */}
                <div className="space-y-2.5 pb-4 border-b border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Mic className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isUr ? '1. اوریجنل آواز (Voiceover)' : '1. Original Sound (Voice)'}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSoloVoice((v) => !v);
                          setSoloMusic(false);
                        }}
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded border cursor-pointer ${
                          soloVoice
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                        }`}
                      >
                        {isUr ? 'سولو' : 'Solo'}
                      </button>
                      <button
                        type="button"
                        onClick={() => voiceInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>
                          {decodingTarget === 'voice'
                            ? isUr
                              ? 'لوڈ ہو رہا ہے...'
                              : 'Decoding...'
                            : isUr
                            ? 'آواز اپ لوڈ'
                            : 'Upload Voice'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2">
                    <span className="truncate font-medium text-slate-800">{voiceName}</span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0" dir="ltr">
                      {voiceBuffer ? `${voiceBuffer.duration.toFixed(1)}s` : '—'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-600">
                      <span>{isUr ? 'آواز کا والیوم (کم / زیادہ)' : 'Voice Volume (Low ↔ High)'}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-800" dir="ltr">
                        {config.voiceGainDb <= -24
                          ? 'MUTE'
                          : `${config.voiceGainDb > 0 ? `+${config.voiceGainDb}` : config.voiceGainDb} dB`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-24}
                      max={18}
                      step={0.5}
                      value={config.voiceGainDb}
                      onChange={(e) => updateConfig({ voiceGainDb: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>

                  {!isDemoVoice && (
                    <button
                      type="button"
                      onClick={handleLoadDemoVoice}
                      className="text-[11px] font-medium text-slate-500 hover:text-blue-600 underline cursor-pointer"
                    >
                      {isUr ? 'ڈیمو آواز واپس لوڈ کریں' : 'Load sample voiceover'}
                    </button>
                  )}
                </div>

                {/* 2. Background Music Upload */}
                <div className="space-y-2.5 pb-4 border-b border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Music className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isUr ? '2. بیک گراؤنڈ میوزک' : '2. Background Music'}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSoloMusic((v) => !v);
                          setSoloVoice(false);
                        }}
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded border cursor-pointer ${
                          soloMusic
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                        }`}
                      >
                        {isUr ? 'سولو' : 'Solo'}
                      </button>
                      <button
                        type="button"
                        onClick={() => musicInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>
                          {decodingTarget === 'music'
                            ? isUr
                              ? 'لوڈ ہو رہا ہے...'
                              : 'Decoding...'
                            : isUr
                            ? 'میوزک اپ لوڈ'
                            : 'Upload Music'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2">
                    <span className="truncate font-medium text-slate-800">{musicName}</span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0" dir="ltr">
                      {musicBuffer ? `${musicBuffer.duration.toFixed(1)}s` : '—'}
                    </span>
                  </div>

                  {/* Quick Demo Music Beds */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 shrink-0">
                      {isUr ? 'ڈیمو میوزک:' : 'Demo bed:'}
                    </span>
                    {(['cinematic', 'lofi', 'upbeat'] as DemoMusicStyle[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleLoadDemoMusic(st)}
                        className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                          isDemoMusic && demoMusicStyle === st
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                        }`}
                      >
                        {st === 'cinematic'
                          ? isUr
                            ? 'سنیماٹک'
                            : 'Cinematic'
                          : st === 'lofi'
                          ? 'Lo-Fi'
                          : isUr
                          ? 'تیز بیٹ'
                          : 'Upbeat'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-600">
                      <span>
                        {isUr ? 'بیک گراؤنڈ میوزک والیوم (کم / زیادہ)' : 'Music Volume (Low ↔ High)'}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-800" dir="ltr">
                        {config.musicBaseDb <= -30
                          ? 'MUTE'
                          : `${config.musicBaseDb > 0 ? `+${config.musicBaseDb}` : config.musicBaseDb} dB`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-30}
                      max={12}
                      step={0.5}
                      value={config.musicBaseDb}
                      onChange={(e) => updateConfig({ musicBaseDb: Number(e.target.value) })}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                  </div>

                  <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
                    <span>{isUr ? 'آواز کے برابر میوزک آٹو لوپ کریں' : 'Auto-loop music to match voice length'}</span>
                    <input
                      type="checkbox"
                      checked={config.loopMusic}
                      onChange={(e) => updateConfig({ loopMusic: e.target.checked })}
                      className="accent-emerald-600 w-4 h-4 cursor-pointer"
                    />
                  </label>
                </div>

                {/* 3. 8 Audio Ducking Style Templates */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>
                        {isUr ? '3. آڈیو ڈکنگ اسٹائل ٹیمپلیٹس' : '3. Audio Ducking Style Templates'}
                      </span>
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-500">8</span>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {AUDIO_DUCKING_TEMPLATES.map((tpl) => {
                      const active = config.templateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleSelectTemplate(tpl.id)}
                          className={`text-start p-3 rounded-xl border transition-all cursor-pointer ${
                            active
                              ? 'bg-white border-blue-600 ring-1 ring-blue-600/20'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {isUr ? tpl.nameUr : tpl.nameEn}
                            </span>
                            <span
                              className="text-[10px] font-mono tabular-nums text-slate-500 shrink-0"
                              dir="ltr"
                            >
                              {tpl.profileSummary}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                            {isUr ? tpl.taglineUr : tpl.taglineEn}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {leftTab === 'ducking' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
                    <span>{isUr ? 'آٹو ڈکنگ انجن سیٹنگز' : 'Fine-Tune Auto-Ducking DSP'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectTemplate(config.templateId)}
                    className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    {isUr ? 'ٹیمپلیٹ ری سیٹ' : 'Reset preset'}
                  </button>
                </div>

                {/* Ducking Depth */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-700">
                    <span className="font-medium">
                      {isUr ? 'ڈکنگ کی گہرائی (میوزک کتنا کم ہو)' : 'Ducking Depth'}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-amber-700" dir="ltr">
                      {config.duckAmountDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-32}
                    max={-2}
                    step={0.5}
                    value={config.duckAmountDb}
                    onChange={(e) => updateConfig({ duckAmountDb: Number(e.target.value) })}
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-500">
                    {isUr
                      ? 'زیادہ منفی ویلیو (-18 dB) = آواز بولتے وقت میوزک زیادہ دھیمہ ہوگا'
                      : 'More negative (-18 dB) pushes background music deeper under voice'}
                  </p>
                </div>

                {/* Speech Detection Threshold */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-700">
                    <span className="font-medium">
                      {isUr ? 'آواز شناخت تھریش ہولڈ (Sensitivity)' : 'Voice Threshold'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800" dir="ltr">
                      {config.thresholdDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-48}
                    max={-10}
                    step={1}
                    value={config.thresholdDb}
                    onChange={(e) => updateConfig({ thresholdDb: Number(e.target.value) })}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>

                {/* Attack */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-700">
                    <span className="font-medium">
                      {isUr ? 'اٹیک اسپیڈ (نیچے جانے کی رفتار)' : 'Attack Speed (Fade Down)'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800" dir="ltr">
                      {config.attackMs} ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={500}
                    step={5}
                    value={config.attackMs}
                    onChange={(e) => updateConfig({ attackMs: Number(e.target.value) })}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>

                {/* Hold */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-700">
                    <span className="font-medium">
                      {isUr ? 'ہولڈ ٹائم (لفظوں کے درمیان ٹھہراؤ)' : 'Hold Time (Prevent Pumping)'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800" dir="ltr">
                      {config.holdMs} ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1200}
                    step={20}
                    value={config.holdMs}
                    onChange={(e) => updateConfig({ holdMs: Number(e.target.value) })}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>

                {/* Release */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-700">
                    <span className="font-medium">
                      {isUr ? 'ریلیز اسپیڈ (واپس اوپر آنے کی رفتار)' : 'Release Swell (Fade Back Up)'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800" dir="ltr">
                      {config.releaseMs} ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={2200}
                    step={20}
                    value={config.releaseMs}
                    onChange={(e) => updateConfig({ releaseMs: Number(e.target.value) })}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>

                {/* Lookahead */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-700">
                    <span className="font-medium">
                      {isUr ? 'لُک اہیڈ (پہلے لفظ سے قبل تیاری)' : 'Lookahead Anticipation'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800" dir="ltr">
                      {config.lookaheadMs} ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={150}
                    step={5}
                    value={config.lookaheadMs}
                    onChange={(e) => updateConfig({ lookaheadMs: Number(e.target.value) })}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>

                {/* Vocal Pocket Dynamic EQ */}
                <div className="space-y-1 pt-2 border-t border-slate-200">
                  <div className="flex justify-between text-xs text-slate-700">
                    <span className="font-medium">
                      {isUr ? 'اسمارٹ ووکل پاکٹ EQ (1.3 kHz)' : 'Smart Vocal Pocket EQ (1.3 kHz)'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-cyan-700" dir="ltr">
                      {config.vocalPocketDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={0}
                    step={0.5}
                    value={config.vocalPocketDb}
                    onChange={(e) => updateConfig({ vocalPocketDb: Number(e.target.value) })}
                    className="w-full accent-cyan-600 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-500">
                    {isUr
                      ? 'بولتے وقت میوزک کی مڈ فریکوئنسی نرم کرتا ہے تاکہ آواز مزید نمایاں ہو'
                      : 'Carves midrange vocal frequencies from the music only while speaking'}
                  </p>
                </div>
              </div>
            )}

            {leftTab === 'timing' && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-700">
                    <span className="font-medium">
                      {isUr ? 'انٹرو میوزک وقفہ (آواز سے پہلے)' : 'Intro Music Lead-In'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold" dir="ltr">
                      {config.voiceOffsetSec.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={8}
                    step={0.1}
                    value={config.voiceOffsetSec}
                    onChange={(e) => updateConfig({ voiceOffsetSec: Number(e.target.value) })}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-700">
                    <span className="font-medium">
                      {isUr ? 'آؤٹرو میوزک ٹیل (آواز کے بعد)' : 'Outro Music Swell Tail'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold" dir="ltr">
                      {config.outroTailSec.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={8}
                    step={0.1}
                    value={config.outroTailSec}
                    onChange={(e) => updateConfig({ outroTailSec: Number(e.target.value) })}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>

                {musicBuffer && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-700">
                      <span className="font-medium">
                        {isUr ? 'میوزک شروع ہونے کا پوائنٹ' : 'Music Start Offset'}
                      </span>
                      <span className="font-mono tabular-nums font-semibold" dir="ltr">
                        {config.musicOffsetSec.toFixed(1)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, Number((musicBuffer.duration - 1).toFixed(1)))}
                      step={0.2}
                      value={config.musicOffsetSec}
                      onChange={(e) => updateConfig({ musicOffsetSec: Number(e.target.value) })}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-700">
                      <span>{isUr ? 'فیڈ ان' : 'Fade In'}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {config.fadeInSec.toFixed(1)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={0.1}
                      value={config.fadeInSec}
                      onChange={(e) => updateConfig({ fadeInSec: Number(e.target.value) })}
                      className="w-full accent-slate-800 cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-700">
                      <span>{isUr ? 'فیڈ آؤٹ' : 'Fade Out'}</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {config.fadeOutSec.toFixed(1)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={6}
                      step={0.1}
                      value={config.fadeOutSec}
                      onChange={(e) => updateConfig({ fadeOutSec: Number(e.target.value) })}
                      className="w-full accent-slate-800 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <label className="flex items-start justify-between gap-3 text-xs text-slate-800 cursor-pointer">
                    <div>
                      <div className="font-semibold">
                        {isUr ? 'وائس کلیرٹی اور براڈکاسٹ لمیٹر' : 'Voice Clarity EQ & Broadcast Limiter'}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {isUr
                          ? '85Hz رمبل فلٹر + کرسپ آواز بوسٹ اور کلپنگ سے تحفظ'
                          : '85Hz rumble cut, gentle vocal presence polish, and anti-clipping limiter'}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.voiceClarityBoost}
                      onChange={(e) => updateConfig({ voiceClarityBoost: e.target.checked })}
                      className="accent-blue-600 w-4 h-4 mt-0.5 cursor-pointer shrink-0"
                    />
                  </label>
                </div>

                {/* Master Studio Import Mode */}
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-900">
                    {isUr ? 'ماسٹر اسٹوڈیو آڈیو امپورٹ موڈ' : 'Master Studio Audio Import Mode'}
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => updateConfig({ masterExportMode: 'both-separate' })}
                      className={`text-start p-3 rounded-xl border transition-all cursor-pointer ${
                        config.masterExportMode === 'both-separate'
                          ? 'bg-white border-blue-600 ring-1 ring-blue-600/20'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">
                        {isUr
                          ? 'الگ الگ سنکڈ ٹریکس (آواز + ڈکڈ میوزک)'
                          : '2 Synced Tracks (Original Voice + Ducked Music)'}
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {isUr
                          ? 'ماسٹر ٹول کے آڈیو سیکشن میں دونوں ٹریکس الگ الگ جائیں گے تاکہ الگ کنٹرول کر سکیں'
                          : 'Imports Voice (A1) and Auto-Ducked Background Music (A2) into Master Audio section'}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateConfig({ masterExportMode: 'single-mixed' })}
                      className={`text-start p-3 rounded-xl border transition-all cursor-pointer ${
                        config.masterExportMode === 'single-mixed'
                          ? 'bg-white border-blue-600 ring-1 ring-blue-600/20'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">
                        {isUr ? 'ایک مکسڈ آڈیو ٹریک' : 'Single Mixed Master Audio Track'}
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {isUr
                          ? 'آواز اور ڈکڈ میوزک کو ملا کر ایک ہی آڈیو ٹریک ماسٹر آڈیو سیکشن میں بھیجیں'
                          : 'Combines Voice + Ducked Music into one broadcast-ready track in Master Audio'}
                      </p>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT STAGE: WAVEFORM VISUALIZER + METERS + TRANSPORT */}
        <div className="lg:col-span-8 p-5 bg-white flex flex-col justify-between gap-5">
          {/* Top Clean Quantitative Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span>
                {isUr ? 'کل دورانیہ:' : 'Total Length:'}{' '}
                <strong className="font-mono tabular-nums text-slate-900" dir="ltr">
                  {formatTimecode(analysis.totalDuration)}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>
                {isUr ? 'آواز کے حصے:' : 'Speech Segments:'}{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {analysis.stats.speechCount}
                </strong>{' '}
                <span className="text-slate-500 font-mono tabular-nums">
                  ({analysis.stats.speechPct}%)
                </span>
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>
                {isUr ? 'اوسط ڈکنگ:' : 'Avg Ducking:'}{' '}
                <strong className="font-mono tabular-nums text-amber-700" dir="ltr">
                  {analysis.stats.avgReductionDb} dB
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-1 rounded-xs bg-blue-400 inline-block" />
                <span>{isUr ? 'آواز' : 'Voice'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-1 rounded-xs bg-emerald-500 inline-block" />
                <span>{isUr ? 'ڈکڈ میوزک' : 'Ducked Music'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-1 rounded-xs bg-amber-500 inline-block" />
                <span>{isUr ? 'ڈکنگ کرو' : 'Duck Curve'}</span>
              </span>
            </div>
          </div>

          {/* Interactive Dual-Track Waveform & Ducking Curve Canvas */}
          <div
            ref={canvasWrapRef}
            className="w-full rounded-xl overflow-hidden border border-slate-800 bg-[#0B1120] select-none"
          >
            <canvas
              ref={canvasRef}
              style={{ width: `${canvasSize.w}px`, height: `${canvasSize.h}px` }}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={() => {
                isScrubbingRef.current = false;
                setHoverTime(null);
              }}
              className="block cursor-pointer touch-none"
            />
          </div>

          {/* Transport Controls + Real-Time Gain Reduction Meters */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
            {/* Transport Buttons */}
            <div className="md:col-span-6 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>
                  {isPlaying
                    ? isUr
                      ? 'روکیں'
                      : 'Pause'
                    : isUr
                    ? 'چلائیں اور سنیں'
                    : 'Play Preview'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                title={isUr ? 'شروع سے چلائیں' : 'Restart from 0:00'}
                className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <div className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-mono tabular-nums text-slate-800 whitespace-nowrap" dir="ltr">
                {formatTimecode(currentTime)}{' '}
                <span className="text-slate-400">/ {formatTimecode(analysis.totalDuration)}</span>
              </div>
            </div>

            {/* Real-Time Meters */}
            <div className="md:col-span-6 grid grid-cols-2 gap-3">
              {/* Voice Activity Meter */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-600 font-medium inline-flex items-center gap-1">
                    {soloMusic ? (
                      <VolumeX className="w-3 h-3 text-slate-400" />
                    ) : (
                      <Volume2 className="w-3 h-3 text-blue-600" />
                    )}
                    <span>{isUr ? 'آواز لیول' : 'Voice Level'}</span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-700" dir="ltr">
                    {Math.round(liveVoicePeak * 100)}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-75"
                    style={{ width: `${Math.round(liveVoicePeak * 100)}%` }}
                  />
                </div>
              </div>

              {/* Music Ducking Gain Reduction Meter */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-600 font-medium inline-flex items-center gap-1">
                    <Headphones className="w-3 h-3 text-amber-600" />
                    <span>{isUr ? 'میوزک ڈکنگ' : 'Gain Reduction'}</span>
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-amber-700" dir="ltr">
                    {liveReductionDb.toFixed(1)} dB
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-all duration-75"
                    style={{ width: `${Math.round(liveDuckRatio * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Live Dual-Channel Mixer: Main Voiceover & Background Music Volume + High / Low EQ */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            {/* Channel 1: Main Voiceover Volume & Low / High Tone */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Mic className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isUr ? 'مین وائس اوور (Volume · Low · High)' : 'Main Voiceover Mixer'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => updateConfig({ voiceGainDb: 0, voiceLowDb: 0, voiceHighDb: 0 })}
                  className="text-[11px] font-medium text-slate-500 hover:text-blue-600 cursor-pointer"
                >
                  {isUr ? 'ری سیٹ' : 'Reset'}
                </button>
              </div>

              {/* Main Voice Volume Low <-> High */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-700">
                    {isUr ? 'آواز لیول (کم / زیادہ)' : 'Voice Volume (Low ↔ High)'}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-blue-700" dir="ltr">
                    {config.voiceGainDb <= -24
                      ? 'MUTE'
                      : `${config.voiceGainDb > 0 ? `+${config.voiceGainDb}` : config.voiceGainDb} dB`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-24}
                  max={18}
                  step={0.5}
                  value={config.voiceGainDb}
                  onChange={(e) => updateConfig({ voiceGainDb: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              {/* Voice Low (Bass) & High (Treble) */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-600 font-medium">
                      {isUr ? 'لو (Bass)' : 'Low (Bass)'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800" dir="ltr">
                      {config.voiceLowDb > 0 ? `+${config.voiceLowDb}` : config.voiceLowDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={config.voiceLowDb}
                    onChange={(e) => updateConfig({ voiceLowDb: Number(e.target.value) })}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-600 font-medium">
                      {isUr ? 'ہائی (Treble)' : 'High (Treble)'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800" dir="ltr">
                      {config.voiceHighDb > 0 ? `+${config.voiceHighDb}` : config.voiceHighDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={config.voiceHighDb}
                    onChange={(e) => updateConfig({ voiceHighDb: Number(e.target.value) })}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Channel 2: Background Music Volume, Duck Level & Low / High Tone */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Music className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isUr ? 'بیک گراؤنڈ میوزک (Volume · Low · High)' : 'Background Music Mixer'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => updateConfig({ musicBaseDb: -5, musicLowDb: 0, musicHighDb: 0 })}
                  className="text-[11px] font-medium text-slate-500 hover:text-emerald-600 cursor-pointer"
                >
                  {isUr ? 'ری سیٹ' : 'Reset'}
                </button>
              </div>

              {/* Background Music Volume Low <-> High */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-700">
                    {isUr ? 'میوزک لیول (کم / زیادہ)' : 'Music Volume (Low ↔ High)'}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-emerald-700" dir="ltr">
                    {config.musicBaseDb <= -30
                      ? 'MUTE'
                      : `${config.musicBaseDb > 0 ? `+${config.musicBaseDb}` : config.musicBaseDb} dB`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={12}
                  step={0.5}
                  value={config.musicBaseDb}
                  onChange={(e) => updateConfig({ musicBaseDb: Number(e.target.value) })}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              {/* Music Low (Bass) & High (Treble) */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-600 font-medium">
                      {isUr ? 'لو (Bass)' : 'Low (Bass)'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800" dir="ltr">
                      {config.musicLowDb > 0 ? `+${config.musicLowDb}` : config.musicLowDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={config.musicLowDb}
                    onChange={(e) => updateConfig({ musicLowDb: Number(e.target.value) })}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-600 font-medium">
                      {isUr ? 'ہائی (Treble)' : 'High (Treble)'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800" dir="ltr">
                      {config.musicHighDb > 0 ? `+${config.musicHighDb}` : config.musicHighDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={config.musicHighDb}
                    onChange={(e) => updateConfig({ musicHighDb: Number(e.target.value) })}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Quick Master Link Strip */}
          {onSendAudioToMaster && (
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-bold text-slate-900">
                  {isUr
                    ? 'ماسٹر ویڈیو اسٹوڈیو کے آڈیو سیکشن سے منسلک'
                    : 'Linked to Master Video Studio Audio Section'}
                </div>
                <p className="text-[11px] text-slate-600">
                  {config.masterExportMode === 'both-separate'
                    ? isUr
                      ? 'اوریجنل آواز اور ڈک شدہ بیک گراؤنڈ میوزک دونوں الگ الگ ٹریکس کے طور پر ماسٹر آڈیو سیکشن میں جائیں گے۔'
                      : 'Both Original Voice and Auto-Ducked Background Music will drop cleanly into Master Studio Audio tracks.'
                    : isUr
                    ? 'آواز اور ڈک شدہ میوزک ایک مکسڈ ٹریک کے طور پر ماسٹر آڈیو سیکشن میں جائے گا۔'
                    : 'Combined mixed audio will drop cleanly into Master Studio Audio track.'}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center p-0.5 bg-white border border-slate-200 rounded-lg">
                  <button
                    type="button"
                    onClick={() => updateConfig({ masterExportMode: 'both-separate' })}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      config.masterExportMode === 'both-separate'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isUr ? '2 ٹریکس (آواز + میوزک)' : 'Voice + Music'}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateConfig({ masterExportMode: 'single-mixed' })}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      config.masterExportMode === 'single-mixed'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isUr ? '1 مکسڈ ٹریک' : '1 Mixed Track'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={busyAction !== null || (!voiceBuffer && !musicBuffer)}
                  onClick={handleSendToMaster}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>
                    {busyAction === 'master'
                      ? isUr
                        ? 'امپورٹ ہو رہا ہے...'
                        : 'Importing...'
                      : isUr
                      ? 'ماسٹر آڈیو میں امپورٹ کریں'
                      : 'Import to Master Audio'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subtle Toast Banner */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
