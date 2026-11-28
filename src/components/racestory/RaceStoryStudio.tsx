import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Download,
  FolderOpen,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  createDefaultEntityConfig,
  DEFAULT_RACE_SETTINGS,
  RACE_TEMPLATE_CATALOG,
  RACE_TEMPLATE_CATEGORIES,
  RaceAspectRatio,
  RaceEntityConfig,
  RaceFontChoice,
  RaceStoryRow,
  RaceStorySettings,
  RaceTemplateCategory,
  RaceTemplateId,
  RaceThemeMode,
  SAMPLE_PRESETS,
} from '../../types/raceStory';
import { RaceStoryAudioEngine } from '../../lib/raceStory/audio';
import {
  compileRaceTimeline,
  createRuntimeState,
  renderRaceStoryFrame,
  validateRaceRows,
} from '../../lib/raceStory/engine';
import {
  downloadProjectJson,
  exportCanvasFramePng,
  parseProjectJson,
  startRaceStoryVideoExport,
  triggerFileDownload,
  VideoExportHandle,
} from '../../lib/raceStory/exporter';
import { DataSheetEditor } from './DataSheetEditor';
import { EntityCardsPanel } from './EntityCardsPanel';

const SPEED_OPTIONS = [0.5, 1, 1.5, 2, 3];

export const RaceStoryStudio: React.FC = () => {
  // Core In-Memory Project State (No localStorage/sessionStorage per spec)
  const initialPreset = SAMPLE_PRESETS[0];
  const [templateId, setTemplateId] = useState<RaceTemplateId>('mountain-climb');
  const [settings, setSettings] = useState<RaceStorySettings>({
    ...DEFAULT_RACE_SETTINGS,
    title: initialPreset.title,
    subtitle: initialPreset.subtitle,
    valueSuffix: initialPreset.valueSuffix,
  });
  const [rows, setRows] = useState<RaceStoryRow[]>(initialPreset.rows);
  const [entityConfigs, setEntityConfigs] = useState<Record<string, RaceEntityConfig>>(() => {
    const map: Record<string, RaceEntityConfig> = {};
    const names = Array.from(new Set(initialPreset.rows.map((r) => r.entity.trim()).filter(Boolean)));
    names.forEach((n, idx) => {
      map[n] = createDefaultEntityConfig(n, idx, initialPreset.entityOverrides[n]);
    });
    return map;
  });

  // UI Navigation State
  const [leftTab, setLeftTab] = useState<'templates' | 'settings'>('templates');
  const [bottomTab, setBottomTab] = useState<'data' | 'characters'>('data');
  const [templateCategory, setTemplateCategory] = useState<'all' | RaceTemplateCategory>('all');
  const [templateSearch, setTemplateSearch] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(2.4); // starts right on first active race frame!
  const [isExporting, setIsExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);

  // Refs for 60fps loop, audio, logos, fullscreen, and export cancel
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const loadJsonRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<RaceStoryAudioEngine | null>(null);
  const runtimeRef = useRef(createRuntimeState());
  const timeRef = useRef(2.4);
  const playingRef = useRef(false);
  const speedRef = useRef(1);
  const exportHandleRef = useRef<VideoExportHandle | null>(null);
  const [logoImages, setLogoImages] = useState<Record<string, HTMLImageElement>>({});

  // Keep refs synced
  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    speedRef.current = playSpeed;
  }, [playSpeed]);

  // Initialize Web Audio Engine cleanly
  useEffect(() => {
    const eng = new RaceStoryAudioEngine();
    audioRef.current = eng;
    return () => {
      eng.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setConfig(settings.soundEnabled, settings.soundVolume);
  }, [settings.soundEnabled, settings.soundVolume]);

  // Validation & Timeline Compilation
  const validationErrors = useMemo(() => validateRaceRows(rows), [rows]);
  const timeline = useMemo(() => compileRaceTimeline(rows, settings), [rows, settings]);

  // Sync entityConfigs whenever new entities appear in rows
  useEffect(() => {
    setEntityConfigs((prev) => {
      let changed = false;
      const next = { ...prev };
      timeline.entityNames.forEach((name, idx) => {
        if (!next[name]) {
          next[name] = createDefaultEntityConfig(name, idx);
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [timeline.entityNames]);

  // Preload uploaded entity logo DataURLs into HTMLImageElement cache
  useEffect(() => {
    let active = true;
    const entries = Object.entries(entityConfigs).filter(([, cfg]) => Boolean(cfg.logoDataUrl));
    if (entries.length === 0) {
      setLogoImages({});
      return;
    }
    const nextImgs: Record<string, HTMLImageElement> = {};
    let remaining = entries.length;
    entries.forEach(([name, cfg]) => {
      const img = new Image();
      img.onload = () => {
        if (!active) return;
        nextImgs[name] = img;
        remaining -= 1;
        if (remaining === 0) setLogoImages({ ...nextImgs });
      };
      img.onerror = () => {
        remaining -= 1;
        if (remaining === 0 && active) setLogoImages({ ...nextImgs });
      };
      img.src = cfg.logoDataUrl!;
    });
    return () => {
      active = false;
    };
  }, [entityConfigs]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 3200);
  }, []);

  // Main 60 FPS Preview Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastWall = performance.now();
    let uiSyncAccum = 0;

    const width = settings.aspectRatio === '9:16' ? 1080 : 1920;
    const height = settings.aspectRatio === '9:16' ? 1920 : 1080;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastWall) / 1000));
      lastWall = now;

      if (playingRef.current) {
        timeRef.current += dt * speedRef.current;
        if (timeRef.current >= timeline.totalDuration) {
          timeRef.current = timeline.totalDuration;
          playingRef.current = false;
          setIsPlaying(false);
          audioRef.current?.stopMusic();
        }
        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.06) {
          uiSyncAccum = 0;
          setCurrentTime(timeRef.current);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderRaceStoryFrame(
            ctx,
            width,
            height,
            templateId,
            timeline,
            entityConfigs,
            settings,
            logoImages,
            runtimeRef.current,
            timeRef.current,
            playingRef.current && settings.soundEnabled
              ? {
                  onOvertake: () => {
                    audioRef.current?.playWhoosh();
                    audioRef.current?.playDing(1.08);
                  },
                  onEventStart: () => audioRef.current?.playEventSting(),
                  onEliminated: () => audioRef.current?.playCrash(),
                  onCheer: () => audioRef.current?.playCheer(),
                  onDuckMusic: (d) => audioRef.current?.setMusicDucked(d),
                }
              : undefined
          );
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [templateId, timeline, entityConfigs, settings, logoImages]);

  // Controls Handlers
  const handleExecute = () => {
    runtimeRef.current = createRuntimeState();
    timeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
    playingRef.current = true;
    if (settings.soundEnabled) {
      audioRef.current?.setConfig(true, settings.soundVolume);
      audioRef.current?.startMusic();
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      playingRef.current = false;
      audioRef.current?.stopMusic();
    } else {
      if (timeRef.current >= timeline.totalDuration - 0.05) {
        handleExecute();
        return;
      }
      setIsPlaying(true);
      playingRef.current = true;
      if (settings.soundEnabled) {
        audioRef.current?.setConfig(true, settings.soundVolume);
        audioRef.current?.startMusic();
      }
    }
  };

  const handleScrub = (val: number) => {
    timeRef.current = val;
    setCurrentTime(val);
  };

  const handleFullscreen = () => {
    const el = stageContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen();
    }
  };

  const handleLoadPreset = (presetId: string) => {
    const preset = SAMPLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setRows(preset.rows);
    setSettings((s) => ({
      ...s,
      title: preset.title,
      subtitle: preset.subtitle,
      valueSuffix: preset.valueSuffix,
    }));
    const nextEntities: Record<string, RaceEntityConfig> = {};
    const names = Array.from(new Set(preset.rows.map((r) => r.entity.trim()).filter(Boolean)));
    names.forEach((n, idx) => {
      nextEntities[n] = createDefaultEntityConfig(n, idx, preset.entityOverrides[n]);
    });
    setEntityConfigs(nextEntities);
    runtimeRef.current = createRuntimeState();
    timeRef.current = 2.4;
    setCurrentTime(2.4);
    showToast(`Loaded preset: ${preset.label}`);
  };

  const handleUpdateEntity = (name: string, patch: Partial<RaceEntityConfig>) => {
    setEntityConfigs((prev) => ({
      ...prev,
      [name]: { ...prev[name], ...patch },
    }));
  };

  const handleExportVideo = () => {
    if (isExporting || !audioRef.current) return;
    setIsPlaying(false);
    playingRef.current = false;
    audioRef.current.stopMusic();

    setIsExporting(true);
    setExportPct(0);

    exportHandleRef.current = startRaceStoryVideoExport({
      templateId,
      timeline,
      entityConfigs,
      settings,
      logoImages,
      audioEngine: audioRef.current,
      onProgress: (pct) => setExportPct(pct),
      onComplete: (blob, ext) => {
        setIsExporting(false);
        setExportPct(100);
        const slug = settings.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        triggerFileDownload(blob, `${slug || 'racestory-video'}.${ext}`);
        showToast(`Exported ${settings.aspectRatio} video (.${ext})`);
      },
      onError: (msg) => {
        setIsExporting(false);
        showToast(`Export failed: ${msg}`);
      },
    });
  };

  const handleCancelExport = () => {
    exportHandleRef.current?.cancel();
    setIsExporting(false);
    showToast('Video export cancelled.');
  };

  const handleExportPng = () => {
    if (!canvasRef.current) return;
    const slug = settings.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    exportCanvasFramePng(canvasRef.current, `${slug || 'racestory'}-thumbnail.png`);
    showToast('Thumbnail PNG frame downloaded.');
  };

  const handleSaveJson = () => {
    downloadProjectJson({
      version: 1,
      app: 'RaceStory Studio',
      templateId,
      settings,
      rows,
      entities: entityConfigs,
    });
    showToast('Project JSON saved.');
  };

  const handleLoadJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseProjectJson(String(reader.result || ''));
      if (!parsed) {
        showToast('Invalid RaceStory JSON project file.');
        return;
      }
      setTemplateId(parsed.templateId);
      setSettings(parsed.settings);
      setRows(parsed.rows);
      setEntityConfigs(parsed.entities);
      runtimeRef.current = createRuntimeState();
      timeRef.current = 0;
      setCurrentTime(0);
      showToast(`Loaded project: ${parsed.settings.title}`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Filtered 32 Templates
  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return RACE_TEMPLATE_CATALOG.filter((tpl) => {
      if (templateCategory !== 'all' && tpl.category !== templateCategory) return false;
      if (q && !tpl.name.toLowerCase().includes(q) && !tpl.shortDesc.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [templateCategory, templateSearch]);

  const activeTemplateMeta =
    RACE_TEMPLATE_CATALOG.find((t) => t.id === templateId) || RACE_TEMPLATE_CATALOG[0];

  const formatSec = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      dir="ltr"
      className="rounded-2xl bg-[#090D16] text-slate-100 border border-slate-800 overflow-hidden shadow-xl"
    >
      {/* Top Studio Step Bar: 1 Template · 2 Data · 3 Characters · 4 Execute */}
      <div className="px-4 sm:px-5 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 pr-2 border-r border-slate-800">
            <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="text-sm font-bold tracking-tight text-white whitespace-nowrap">
              RaceStory Studio
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLeftTab('templates')}
              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                leftTab === 'templates'
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1 Template
            </button>
            <span className="text-slate-600">→</span>
            <button
              type="button"
              onClick={() => setBottomTab('data')}
              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bottomTab === 'data'
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              2 Data
            </button>
            <span className="text-slate-600">→</span>
            <button
              type="button"
              onClick={() => setBottomTab('characters')}
              className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bottomTab === 'characters'
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              3 Characters
            </button>
            <span className="text-slate-600">→</span>
            <button
              type="button"
              onClick={handleExecute}
              className="px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              4 Execute
            </button>
          </div>
        </div>

        {/* Save / Load JSON + Aspect Toggle */}
        <div className="flex items-center gap-2">
          <div className="inline-flex p-0.5 rounded-lg bg-slate-900 border border-slate-800">
            {(['16:9', '9:16'] as RaceAspectRatio[]).map((ar) => (
              <button
                key={ar}
                type="button"
                onClick={() => setSettings((s) => ({ ...s, aspectRatio: ar }))}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  settings.aspectRatio === ar
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {ar}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveJson}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save JSON</span>
          </button>

          <button
            type="button"
            onClick={() => loadJsonRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Load JSON</span>
          </button>
          <input
            ref={loadJsonRef}
            type="file"
            accept=".json"
            onChange={handleLoadJson}
            className="hidden"
          />
        </div>
      </div>

      {/* Main Split Workspace: Left Panel (Templates + Settings) | Center Stage (Canvas + Controls) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-slate-800">
        {/* LEFT PANEL (4 cols on lg, 320px feel) */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950/80 flex flex-col max-h-[640px]">
          <div className="p-2.5 border-b border-slate-800 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setLeftTab('templates')}
              className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                leftTab === 'templates'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              Templates (32)
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('settings')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                leftTab === 'settings'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>
          </div>

          {leftTab === 'templates' ? (
            <div className="flex-1 flex flex-col min-h-0 p-3 space-y-2.5">
              {/* Search Templates */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  placeholder="Search 32 templates (mountain, ladder...)"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-blue-500 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              {/* Category Filter Buttons */}
              <div className="flex flex-wrap gap-1">
                {RACE_TEMPLATE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setTemplateCategory(cat.id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      templateCategory === cat.id
                        ? 'bg-slate-100 text-slate-900'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Scrollable 32 Template Cards */}
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {filteredTemplates.map((tpl) => {
                  const selected = tpl.id === templateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplateId(tpl.id)}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'bg-blue-600/15 border-blue-500 text-white'
                          : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{tpl.name}</span>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: tpl.accent }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug mt-1">
                        {tpl.shortDesc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* SETTINGS PANEL */
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs">
              <label className="block space-y-1">
                <span className="text-slate-400 font-medium">Video Title</span>
                <input
                  type="text"
                  value={settings.title}
                  onChange={(e) => setSettings((s) => ({ ...s, title: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="col-span-2 block space-y-1">
                  <span className="text-slate-400 font-medium">Subtitle</span>
                  <input
                    type="text"
                    value={settings.subtitle}
                    onChange={(e) => setSettings((s) => ({ ...s, subtitle: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-400 font-medium">Unit</span>
                  <input
                    type="text"
                    value={settings.valueSuffix}
                    placeholder="%, $, M"
                    onChange={(e) => setSettings((s) => ({ ...s, valueSuffix: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 font-mono focus:outline-none focus:border-blue-500"
                  />
                </label>
              </div>

              {/* Theme Selector */}
              <div className="space-y-1">
                <span className="text-slate-400 font-medium block">Background Theme</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['dark', 'light', 'colorful'] as RaceThemeMode[]).map((th) => (
                    <button
                      key={th}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, theme: th }))}
                      className={`py-1.5 rounded-lg capitalize font-semibold border cursor-pointer ${
                        settings.theme === th
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {th}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Choice */}
              <label className="block space-y-1">
                <span className="text-slate-400 font-medium">Typography</span>
                <select
                  value={settings.font}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, font: e.target.value as RaceFontChoice }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none"
                >
                  <option value="jakarta">Plus Jakarta Sans (Modern)</option>
                  <option value="oswald">Oswald Condensed (Sports)</option>
                  <option value="playfair">Playfair Display (Editorial)</option>
                  <option value="mono">JetBrains Mono (Technical)</option>
                </select>
              </label>

              {/* Seconds Per Year Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Seconds per Year</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {settings.secondsPerYear.toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={4.5}
                  step={0.1}
                  value={settings.secondsPerYear}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, secondsPerYear: Number(e.target.value) }))
                  }
                  className="w-full accent-blue-500"
                />
              </div>

              {/* Event Card Pause Duration */}
              <div className="space-y-1">
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Event Freeze Pause</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {settings.eventPauseSec.toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={3.0}
                  max={5.0}
                  step={0.2}
                  value={settings.eventPauseSec}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, eventPauseSec: Number(e.target.value) }))
                  }
                  className="w-full accent-blue-500"
                />
              </div>

              {/* Toggles */}
              <div className="space-y-2 pt-1 border-t border-slate-800">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-300">Show Values on Entities</span>
                  <input
                    type="checkbox"
                    checked={settings.showValues}
                    onChange={(e) => setSettings((s) => ({ ...s, showValues: e.target.checked }))}
                    className="accent-blue-500"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-300">Show Event Cards & Zoom</span>
                  <input
                    type="checkbox"
                    checked={settings.showEventCards}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, showEventCards: e.target.checked }))
                    }
                    className="accent-blue-500"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-300">Corner Host Stickman</span>
                  <input
                    type="checkbox"
                    checked={settings.showHost}
                    onChange={(e) => setSettings((s) => ({ ...s, showHost: e.target.checked }))}
                    className="accent-blue-500"
                  />
                </label>
              </div>

              {/* Audio & Export FPS */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Sound & Background Music</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 text-slate-200 cursor-pointer"
                  >
                    {settings.soundEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                    )}
                    <span>{settings.soundEnabled ? 'On' : 'Muted'}</span>
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, soundVolume: Number(e.target.value) }))
                  }
                  className="w-full accent-emerald-500"
                />

                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-400">Export Frame Rate</span>
                  <div className="inline-flex rounded-lg bg-slate-900 border border-slate-800 p-0.5">
                    {([30, 60] as const).map((fps) => (
                      <button
                        key={fps}
                        type="button"
                        onClick={() => setSettings((s) => ({ ...s, exportFps: fps }))}
                        className={`px-2.5 py-1 rounded font-mono font-semibold cursor-pointer ${
                          settings.exportFps === fps
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {fps} fps
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* CENTER STAGE: Video Preview Canvas + Transport + Export Controls */}
        <section className="lg:col-span-8 xl:col-span-9 p-4 sm:p-5 flex flex-col justify-between gap-4 bg-[#070A12]">
          {/* Preview Meta Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-200">{activeTemplateMeta.name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {settings.aspectRatio === '9:16' ? '1080×1920' : '1920×1080'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {timeline.years[0]}–{timeline.years[timeline.years.length - 1]} ({timeline.entityNames.length} entities)
              </span>
            </div>

            {toastMessage && (
              <span className="text-emerald-300 font-medium">{toastMessage}</span>
            )}
          </div>

          {/* Canvas Stage */}
          <div
            ref={stageContainerRef}
            className="relative flex-1 flex items-center justify-center rounded-xl bg-slate-950 border border-slate-800/90 overflow-hidden min-h-[340px] max-h-[500px] p-2"
          >
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-full rounded-lg shadow-2xl object-contain"
              style={{
                aspectRatio: settings.aspectRatio === '9:16' ? '9 / 16' : '16 / 9',
              }}
            />

            {/* Export Recording Progress Overlay */}
            {isExporting && (
              <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center gap-4 p-6">
                <div className="text-center space-y-1">
                  <p className="text-sm font-bold text-white">
                    Recording Full Video ({settings.aspectRatio === '9:16' ? '1080×1920' : '1920×1080'} · {settings.exportFps} fps)
                  </p>
                  <p className="text-xs text-slate-400">
                    Rendering from Intro to End Card {settings.soundEnabled ? 'with Web Audio SFX & Music' : '(muted)'}
                  </p>
                </div>
                <div className="w-full max-w-md space-y-1.5">
                  <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all duration-150"
                      style={{ width: `${exportPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs font-mono tabular-nums text-slate-300">
                    <span>Recording…</span>
                    <span>{exportPct}%</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCancelExport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel Export</span>
                </button>
              </div>
            )}
          </div>

          {/* Timeline Scrubber with Event Markers */}
          <div className="space-y-1.5">
            <div className="relative flex items-center">
              <input
                type="range"
                min={0}
                max={timeline.totalDuration}
                step={0.02}
                value={currentTime}
                onChange={(e) => handleScrub(Number(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
              {/* Event Pin Dots on Scrubber */}
              {timeline.events.map((ev, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleScrub(ev.startTime + 0.5)}
                  title={`Jump to Event: ${ev.year} — ${ev.title}`}
                  style={{ left: `${(ev.startTime / Math.max(0.01, timeline.totalDuration)) * 100}%` }}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 border border-slate-950 hover:scale-125 transition-transform cursor-pointer"
                />
              ))}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
              <span>{formatSec(currentTime)}</span>
              <span>
                {timeline.events.length} event pause{timeline.events.length === 1 ? '' : 's'}
              </span>
              <span>{formatSec(timeline.totalDuration)}</span>
            </div>
          </div>

          {/* Primary Transport + Export Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExecute}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>EXECUTE</span>
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>

              {/* Speed Selector */}
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800">
                {SPEED_OPTIONS.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setPlaySpeed(spd)}
                    className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                      playSpeed === spd
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
                }
                title={settings.soundEnabled ? 'Mute audio' : 'Unmute audio'}
                className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
              >
                {settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-500" />
                )}
              </button>

              <button
                type="button"
                onClick={handleFullscreen}
                title="Fullscreen preview"
                className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>

            {/* Export Video & Thumbnail PNG */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportPng}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Export PNG</span>
              </button>

              <button
                type="button"
                onClick={handleExportVideo}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Video className="w-3.5 h-3.5" />
                <span>Export Video</span>
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* BOTTOM WORKSPACE DOCK: Step 2 Data Sheet & Step 3 Characters */}
      <div className="p-4 sm:p-5 bg-slate-950/90 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setBottomTab('data')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                bottomTab === 'data'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              2. Data Sheet ({rows.length} rows)
            </button>
            <button
              type="button"
              onClick={() => setBottomTab('characters')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                bottomTab === 'characters'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>3. Characters & Stickmen ({timeline.entityNames.length})</span>
            </button>
          </div>

          <span className="text-xs text-slate-500 hidden sm:inline">
            Changes update the live video canvas immediately · Press EXECUTE to replay from the opening card
          </span>
        </div>

        {bottomTab === 'data' ? (
          <DataSheetEditor
            rows={rows}
            errors={validationErrors}
            onChangeRows={setRows}
            onLoadPreset={handleLoadPreset}
          />
        ) : (
          <EntityCardsPanel
            entityNames={timeline.entityNames}
            entityConfigs={entityConfigs}
            logoImages={logoImages}
            showHost={settings.showHost}
            onToggleHost={(show) => setSettings((s) => ({ ...s, showHost: show }))}
            onUpdateEntity={handleUpdateEntity}
          />
        )}
      </div>
    </div>
  );
};
