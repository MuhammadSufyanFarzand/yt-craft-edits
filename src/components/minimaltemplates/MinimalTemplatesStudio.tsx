import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  Grid3X3,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Loader2,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Sliders,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { CopySet, Lang } from '../../lib/i18n';
import {
  MinimalHitBox,
  MinimalVideoExportResult,
  exportMinimalFullProjectPng,
  exportMinimalFullProjectVideo,
  renderMinimalFullProjectFrame,
  renderMinimalTemplateFrame,
  resolveMinimalSceneAtTime,
} from '../../lib/minimalTemplatesEngine';
import { downloadBlob } from '../../lib/zipBuilder';
import { formatBytes } from '../../types/batch';
import { MasterClipDraft } from '../../types/masterStudio';
import {
  MINIMAL_CATEGORIES,
  MINIMAL_DECOR_SHAPE_OPTIONS,
  MINIMAL_FONT_MAP,
  MINIMAL_FULL_TEMPLATES,
  MINIMAL_PROP_OPTIONS,
  MINIMAL_TEMPLATES,
  MINIMAL_TRANSITION_OPTIONS,
  MinimalAspect,
  MinimalBuiltInPropId,
  MinimalDecorAnim,
  MinimalDecorElement,
  MinimalDecorShapeType,
  MinimalDurationBucket,
  MinimalFontKey,
  MinimalFullTemplateDefinition,
  MinimalFullTemplateProject,
  MinimalGridStyle,
  MinimalMaskShape,
  MinimalSceneTransition,
  MinimalTemplateCategory,
  MinimalTemplateDefinition,
  MinimalTemplateId,
  MinimalTemplateSceneConfig,
  MinimalTemplateTone,
  MinimalTextAnim,
  MinimalTextElement,
  MinimalVideoScene,
  MinimalVisualAnim,
  MinimalVisualElement,
  createDefaultMinimalFullProject,
  createDefaultMinimalScene,
  getFullProjectDuration,
  getMinimalCanvasDims,
  getMinimalFullTemplateById,
} from '../../types/minimalTemplates';

interface MinimalTemplatesStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

type LeftTab = 'templates' | 'elements' | 'scene';

const QUICK_COLORS = [
  '#09090B',
  '#FFFFFF',
  '#EF4444',
  '#16A34A',
  '#2563EB',
  '#D97706',
  '#0EA5E9',
  '#E5FB12',
  '#FDBA74',
  '#52525B',
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

/** Lightweight cached Canvas thumbnail rendering Scene 1 of a Full 30–60s Minimal Video Template */
const MinimalFullTemplateThumb = React.memo(function MinimalFullTemplateThumb({
  template,
  aspect = '9:16',
}: {
  template: MinimalFullTemplateDefinition;
  aspect?: '9:16' | '4:5';
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const proj = template.buildProject();
    const firstScene = proj.scenes[0];
    if (!firstScene) return;
    const cfg = firstScene.sceneConfig;
    const previewTime =
      cfg.templateId === 'polarity-flip'
        ? 3.0
        : cfg.templateId === 'mosaic-3x3-grid'
          ? 2.1
          : cfg.templateId === 'orbiting-discography'
            ? 2.0
            : 1.6;
    renderMinimalTemplateFrame(ctx, canvas.width, canvas.height, cfg, previewTime, {
      isRecording: true,
    });
  }, [template]);

  return (
    <canvas
      ref={canvasRef}
      width={180}
      height={aspect === '4:5' ? 225 : 320}
      className="w-full h-full object-cover block"
    />
  );
});

/** Lightweight thumbnail for the "+ Add Scene" 30-layout picker */
const MinimalLayoutThumb = React.memo(function MinimalLayoutThumb({
  layout,
}: {
  layout: MinimalTemplateDefinition;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cfg = layout.buildDefaultConfig();
    renderMinimalTemplateFrame(ctx, canvas.width, canvas.height, cfg, 1.6, {
      isRecording: true,
    });
  }, [layout]);

  return (
    <canvas
      ref={canvasRef}
      width={140}
      height={180}
      className="w-full h-full object-cover block"
    />
  );
});

export function MinimalTemplatesStudio({
  lang,
  onChangeLang: _onChangeLang,
  copy: _copy,
  onSendToMaster,
}: MinimalTemplatesStudioProps) {
  const isUr = lang === 'ur';

  const [project, setProject] = useState<MinimalFullTemplateProject>(() =>
    createDefaultMinimalFullProject('ref-01-editorial-collage-36s')
  );
  const [activeSceneId, setActiveSceneId] = useState<string>(
    () => createDefaultMinimalFullProject('ref-01-editorial-collage-36s').scenes[0]?.id ?? ''
  );

  const [leftTab, setLeftTab] = useState<LeftTab>('templates');
  const [searchQuery, setSearchQuery] = useState('');
  const [durationFilter, setDurationFilter] = useState<'all' | 'ref-pack' | MinimalDurationBucket>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | MinimalTemplateCategory>('all');
  const [toneFilter, setToneFilter] = useState<'all' | MinimalTemplateTone>('all');
  const [galleryOpen, setGalleryOpen] = useState(false);

  // "+ Add Scene" layout picker modal
  const [addSceneModalOpen, setAddSceneModalOpen] = useState(false);
  const [addSceneSearch, setAddSceneSearch] = useState('');

  // Selected editable element inside the active scene (text, visual, OR single dot/shape decor)
  const [selectedEl, setSelectedEl] = useState<{
    kind: 'text' | 'visual' | 'decor';
    id: string;
  } | null>(null);

  // Uploaded replacement images keyed by unique dataUrl
  const [customImages, setCustomImages] = useState<Map<string, HTMLImageElement>>(() => new Map());

  // Playback state across the entire 30–60s multi-scene video
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [loop, setLoop] = useState<boolean>(true);

  // Export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [lastExport, setLastExport] = useState<MinimalVideoExportResult | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // Canvas, hitboxes, drag state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitBoxesRef = useRef<MinimalHitBox[]>([]);
  const draggingRef = useRef<{
    kind: 'text' | 'visual' | 'decor';
    id: string;
    sceneId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const projectRef = useRef(project);
  projectRef.current = project;
  const customImagesRef = useRef(customImages);
  customImagesRef.current = customImages;
  const selectedElRef = useRef(selectedEl);
  selectedElRef.current = selectedEl;
  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;
  const activeSceneIdRef = useRef(activeSceneId);
  activeSceneIdRef.current = activeSceneId;

  // Upload file input ref (replacing specific visual, replacing any decor/dot, or adding a new visual)
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<
    { kind: 'visual'; id: string | 'NEW' } | { kind: 'decor'; id: string }
  >({ kind: 'visual', id: 'NEW' });

  const totalDuration = useMemo(() => getFullProjectDuration(project), [project]);

  // Compute start/end ranges for every scene in the timeline
  const sceneRanges = useMemo(() => {
    let cursor = 0;
    return project.scenes.map((sc, idx) => {
      const start = cursor;
      const end = cursor + Math.max(1, sc.duration);
      cursor = end;
      return { scene: sc, index: idx, start, end };
    });
  }, [project.scenes]);

  const activeSceneIndex = useMemo(() => {
    const idx = project.scenes.findIndex((s) => s.id === activeSceneId);
    return idx >= 0 ? idx : 0;
  }, [project.scenes, activeSceneId]);

  const activeScene: MinimalVideoScene = project.scenes[activeSceneIndex] ?? project.scenes[0];

  const activeFullDef = useMemo(
    () => getMinimalFullTemplateById(project.fullTemplateId),
    [project.fullTemplateId]
  );

  // Ensure activeSceneId always exists when scenes change
  useEffect(() => {
    if (!project.scenes.some((s) => s.id === activeSceneId) && project.scenes.length > 0) {
      setActiveSceneId(project.scenes[0].id);
    }
  }, [project.scenes, activeSceneId]);

  // Duration & reference pack bucket counts
  const countRefPack = useMemo(
    () => MINIMAL_FULL_TEMPLATES.filter((t) => t.isReferencePack).length,
    []
  );
  const count30to45 = useMemo(
    () => MINIMAL_FULL_TEMPLATES.filter((t) => t.durationBucket === '30-45s').length,
    []
  );
  const count55to60 = useMemo(
    () => MINIMAL_FULL_TEMPLATES.filter((t) => t.durationBucket === '55-60s').length,
    []
  );

  // Instant full-text search across all 29 full-length video templates
  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MINIMAL_FULL_TEMPLATES.filter((tpl) => {
      if (durationFilter === 'ref-pack' && !tpl.isReferencePack) return false;
      if (durationFilter !== 'all' && durationFilter !== 'ref-pack' && tpl.durationBucket !== durationFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && tpl.category !== categoryFilter) return false;
      if (toneFilter !== 'all' && tpl.tone !== toneFilter) return false;
      if (!q) return true;
      const hay = [
        tpl.name,
        tpl.nameUr,
        tpl.description,
        tpl.descriptionUr,
        tpl.category,
        tpl.tone,
        tpl.durationBucket,
        tpl.isReferencePack ? 'exact ref reference pack' : '',
        ...tpl.tags,
      ]
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((term) => hay.includes(term));
    });
  }, [searchQuery, durationFilter, categoryFilter, toneFilter]);

  // Search filter for the "+ Add Scene" 30-layout modal
  const filteredAddLayouts = useMemo(() => {
    const q = addSceneSearch.trim().toLowerCase();
    if (!q) return MINIMAL_TEMPLATES;
    return MINIMAL_TEMPLATES.filter((t) => {
      const hay = [t.name, t.nameUr, t.category, ...t.tags].join(' ').toLowerCase();
      return q.split(/\s+/).every((term) => hay.includes(term));
    });
  }, [addSceneSearch]);

  // Switch full 30–60s template
  const applyFullTemplate = useCallback(
    (fullId: string) => {
      const next = createDefaultMinimalFullProject(fullId);
      next.aspect = projectRef.current.aspect;
      setProject(next);
      const first = next.scenes[0];
      if (first) {
        setActiveSceneId(first.id);
        const firstVis = first.sceneConfig.visuals[0];
        const firstTxt = first.sceneConfig.texts[0];
        setSelectedEl(
          firstVis
            ? { kind: 'visual', id: firstVis.id }
            : firstTxt
              ? { kind: 'text', id: firstTxt.id }
              : null
        );
      }
      setCurrentTime(0);
      setIsPlaying(true);
      setStatusNote(
        isUr
          ? `فل ٹیمپلیٹ لوڈ ہو گئی (${getFullProjectDuration(next)}s · ${next.scenes.length} سینز)`
          : `Loaded full template (${getFullProjectDuration(next)}s · ${next.scenes.length} scenes)`
      );
      window.setTimeout(() => setStatusNote(null), 2400);
    },
    [isUr]
  );

  // Jump playhead cleanly into a specific scene on click
  const jumpToScene = useCallback(
    (sceneId: string, pauseAfterJump = false) => {
      const found = sceneRanges.find((r) => r.scene.id === sceneId);
      if (!found) return;
      setActiveSceneId(sceneId);
      // Land right after entry transition so elements are sharp & immediately editable
      const settleOffset = Math.min(
        found.scene.duration * 0.4,
        Math.max(0.55, (found.scene.transitionDuration || 0.4) + 0.15)
      );
      const targetT = found.start + (pauseAfterJump ? settleOffset : 0.05);
      setCurrentTime(targetT);
      currentTimeRef.current = targetT;
      if (pauseAfterJump) setIsPlaying(false);
      const firstVis = found.scene.sceneConfig.visuals[0];
      const firstTxt = found.scene.sceneConfig.texts[0];
      setSelectedEl(
        firstVis
          ? { kind: 'visual', id: firstVis.id }
          : firstTxt
            ? { kind: 'text', id: firstTxt.id }
            : null
      );
    },
    [sceneRanges]
  );

  // Helpers to mutate the currently active scene cleanly
  const updateActiveScene = useCallback(
    (updater: (sc: MinimalVideoScene) => MinimalVideoScene) => {
      setProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((sc) =>
          sc.id === activeSceneIdRef.current ? updater(sc) : sc
        ),
      }));
    },
    []
  );

  const updateActiveSceneConfig = useCallback(
    (updater: (cfg: MinimalTemplateSceneConfig) => MinimalTemplateSceneConfig) => {
      updateActiveScene((sc) => ({
        ...sc,
        sceneConfig: updater(sc.sceneConfig),
      }));
    },
    [updateActiveScene]
  );

  // Render preview canvas loop across the full 30–60s video
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;

      const proj = projectRef.current;
      const totalDur = Math.max(1, getFullProjectDuration(proj));

      if (isPlaying) {
        let nextT = currentTimeRef.current + dt;
        if (nextT >= totalDur) {
          if (loop) {
            nextT = nextT % totalDur;
          } else {
            nextT = totalDur;
            setIsPlaying(false);
          }
        }
        currentTimeRef.current = nextT;
        setCurrentTime(nextT);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const { width, height } = getMinimalCanvasDims(proj.aspect);
        const previewW = Math.round(width * 0.5);
        const previewH = Math.round(height * 0.5);
        if (canvas.width !== previewW || canvas.height !== previewH) {
          canvas.width = previewW;
          canvas.height = previewH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const resolved = renderMinimalFullProjectFrame(
            ctx,
            previewW,
            previewH,
            proj,
            currentTimeRef.current,
            {
              customImages: customImagesRef.current,
              selectedElement: selectedElRef.current,
              hitBoxesOut: hitBoxesRef.current,
              isRecording: false,
            }
          );
          if (resolved && resolved.scene.id !== activeSceneIdRef.current) {
            activeSceneIdRef.current = resolved.scene.id;
            setActiveSceneId(resolved.scene.id);
          }
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, loop]);

  // Redraw immediately when paused and project/time/selection/images change
  useEffect(() => {
    if (isPlaying) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = getMinimalCanvasDims(project.aspect);
    const previewW = Math.round(width * 0.5);
    const previewH = Math.round(height * 0.5);
    if (canvas.width !== previewW || canvas.height !== previewH) {
      canvas.width = previewW;
      canvas.height = previewH;
    }
    renderMinimalFullProjectFrame(ctx, previewW, previewH, project, currentTime, {
      customImages,
      selectedElement: selectedEl,
      hitBoxesOut: hitBoxesRef.current,
      isRecording: false,
    });
  }, [project, currentTime, customImages, selectedEl, isPlaying]);

  // Direct Canvas Click-to-Select & Drag-to-Position on active scene (texts, visuals, AND every single dot/shape!)
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;

    const resolved = resolveMinimalSceneAtTime(project, currentTime);
    const targetScene = resolved.scene;
    if (targetScene.id !== activeSceneId) {
      setActiveSceneId(targetScene.id);
    }

    const boxes = hitBoxesRef.current;
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
        setSelectedEl({ kind: b.kind, id: b.id });
        setLeftTab('elements');
        const orig =
          b.kind === 'text'
            ? targetScene.sceneConfig.texts.find((t) => t.id === b.id)
            : b.kind === 'visual'
              ? targetScene.sceneConfig.visuals.find((v) => v.id === b.id)
              : (targetScene.sceneConfig.decors ?? []).find((d) => d.id === b.id);
        if (orig) {
          draggingRef.current = {
            kind: b.kind,
            id: b.id,
            sceneId: targetScene.id,
            startClientX: e.clientX,
            startClientY: e.clientY,
            origX: orig.x,
            origY: orig.y,
          };
          canvas.setPointerCapture(e.pointerId);
        }
        return;
      }
    }
    setSelectedEl(null);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = draggingRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = (e.clientX - drag.startClientX) / rect.width;
    const dy = (e.clientY - drag.startClientY) / rect.height;
    const nx = clamp(Number((drag.origX + dx).toFixed(3)), 0.01, 0.99);
    const ny = clamp(Number((drag.origY + dy).toFixed(3)), 0.01, 0.99);

    setProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((sc) => {
        if (sc.id !== drag.sceneId) return sc;
        if (drag.kind === 'text') {
          return {
            ...sc,
            sceneConfig: {
              ...sc.sceneConfig,
              texts: sc.sceneConfig.texts.map((t) =>
                t.id === drag.id ? { ...t, x: nx, y: ny } : t
              ),
            },
          };
        }
        if (drag.kind === 'decor') {
          return {
            ...sc,
            sceneConfig: {
              ...sc.sceneConfig,
              decors: (sc.sceneConfig.decors ?? []).map((d) =>
                d.id === drag.id ? { ...d, x: nx, y: ny } : d
              ),
            },
          };
        }
        return {
          ...sc,
          sceneConfig: {
            ...sc.sceneConfig,
            visuals: sc.sceneConfig.visuals.map((v) =>
              v.id === drag.id ? { ...v, x: nx, y: ny } : v
            ),
          },
        };
      }),
    }));
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingRef.current) {
      draggingRef.current = null;
      try {
        canvasRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  // Keyboard precision nudge (Arrow keys; Shift+Arrow for faster) & Delete/Backspace for any selected element
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const sel = selectedElRef.current;
      if (!sel) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.target as HTMLElement | null)?.isContentEditable) return;

      const step = e.shiftKey ? 0.015 : 0.003;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        setProject((prev) => ({
          ...prev,
          scenes: prev.scenes.map((sc) => {
            if (sc.id !== activeSceneIdRef.current) return sc;
            if (sel.kind === 'text') {
              return {
                ...sc,
                sceneConfig: {
                  ...sc.sceneConfig,
                  texts: sc.sceneConfig.texts.filter((t) => t.id !== sel.id),
                },
              };
            }
            if (sel.kind === 'visual') {
              return {
                ...sc,
                sceneConfig: {
                  ...sc.sceneConfig,
                  visuals: sc.sceneConfig.visuals.filter((v) => v.id !== sel.id),
                },
              };
            }
            return {
              ...sc,
              sceneConfig: {
                ...sc.sceneConfig,
                decors: (sc.sceneConfig.decors ?? []).filter((d) => d.id !== sel.id),
              },
            };
          }),
        }));
        setSelectedEl(null);
        return;
      } else {
        return;
      }

      e.preventDefault();
      setProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((sc) => {
          if (sc.id !== activeSceneIdRef.current) return sc;
          if (sel.kind === 'text') {
            return {
              ...sc,
              sceneConfig: {
                ...sc.sceneConfig,
                texts: sc.sceneConfig.texts.map((t) =>
                  t.id === sel.id
                    ? {
                        ...t,
                        x: clamp(Number((t.x + dx).toFixed(3)), 0.01, 0.99),
                        y: clamp(Number((t.y + dy).toFixed(3)), 0.01, 0.99),
                      }
                    : t
                ),
              },
            };
          }
          if (sel.kind === 'visual') {
            return {
              ...sc,
              sceneConfig: {
                ...sc.sceneConfig,
                visuals: sc.sceneConfig.visuals.map((v) =>
                  v.id === sel.id
                    ? {
                        ...v,
                        x: clamp(Number((v.x + dx).toFixed(3)), 0.01, 0.99),
                        y: clamp(Number((v.y + dy).toFixed(3)), 0.01, 0.99),
                      }
                    : v
                ),
              },
            };
          }
          return {
            ...sc,
            sceneConfig: {
              ...sc.sceneConfig,
              decors: (sc.sceneConfig.decors ?? []).map((d) =>
                d.id === sel.id
                  ? {
                      ...d,
                      x: clamp(Number((d.x + dx).toFixed(3)), 0.01, 0.99),
                      y: clamp(Number((d.y + dy).toFixed(3)), 0.01, 0.99),
                    }
                  : d
              ),
            },
          };
        }),
      }));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Element Mutation Helpers (for Active Scene)
  const updateText = (id: string, patch: Partial<MinimalTextElement>) => {
    updateActiveSceneConfig((cfg) => ({
      ...cfg,
      texts: cfg.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const updateVisual = (id: string, patch: Partial<MinimalVisualElement>) => {
    updateActiveSceneConfig((cfg) => ({
      ...cfg,
      visuals: cfg.visuals.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  };

  const updateDecor = (id: string, patch: Partial<MinimalDecorElement>) => {
    updateActiveSceneConfig((cfg) => ({
      ...cfg,
      decors: (cfg.decors ?? []).map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
  };

  const addDecorElement = (shape: MinimalDecorShapeType) => {
    const newId = `decor-${Date.now().toString(36)}`;
    const accent = activeScene.sceneConfig.accentColor || '#18181B';
    const meta = MINIMAL_DECOR_SHAPE_OPTIONS.find((o) => o.id === shape);
    const defaultsByShape: Partial<MinimalDecorElement> =
      shape === 'dot'
        ? { w: 0.032, h: 0.032, color: accent, layer: 'front' }
        : shape === 'ring' || shape === 'dashed-ring'
          ? { w: 0.34, h: 0.34, color: accent, strokeWidth: 0.004, dashed: shape === 'dashed-ring' }
          : shape === 'line'
            ? { w: 0.38, h: 0.008, color: accent, strokeWidth: 0.005, layer: 'front' }
            : shape === 'plus-cross' || shape === 'diamond-star'
              ? { w: 0.055, h: 0.055, color: accent, strokeWidth: 0.004, layer: 'front' }
              : shape === 'pill-card'
                ? { w: 0.42, h: 0.14, color: '#FFFFFF', color2: accent, strokeWidth: 0.003, cornerRadius: 0.25, labelText: 'Badge' }
                : shape === 'barcode'
                  ? { w: 0.26, h: 0.055, color: '#18181B', subText: 'No : 001248' }
                  : shape === 'map-pin'
                    ? { w: 0.075, h: 0.1, color: accent, color2: '#FFFFFF', layer: 'front' }
                    : shape === 'badge-circle'
                      ? { w: 0.09, h: 0.09, color: accent, color2: '#FFFFFF', labelText: '✓', layer: 'front' }
                      : { w: 0.24, h: 0.24, color: accent, color2: '#FFFFFF' };

    const newDecor: MinimalDecorElement = {
      id: newId,
      label: meta?.label ?? 'Custom Shape',
      shape,
      x: 0.5,
      y: 0.5,
      w: 0.16,
      h: 0.16,
      rotation: 0,
      color: accent,
      color2: '#FFFFFF',
      strokeWidth: 0.004,
      opacity: 1,
      blur: 0,
      dashed: false,
      cornerRadius: 0.2,
      layer: 'front',
      animation: 'pop',
      appearAt: 0.05,
      visible: true,
      ...defaultsByShape,
    };
    updateActiveSceneConfig((cfg) => ({
      ...cfg,
      showDecor: true,
      decors: [...(cfg.decors ?? []), newDecor],
    }));
    setSelectedEl({ kind: 'decor', id: newId });
    setLeftTab('elements');
  };

  const duplicateDecorElement = (id: string) => {
    const existing = (activeScene.sceneConfig.decors ?? []).find((d) => d.id === id);
    if (!existing) return;
    const cloneId = `decor-dup-${Date.now().toString(36)}`;
    const clone: MinimalDecorElement = {
      ...existing,
      id: cloneId,
      label: `${existing.label} Copy`,
      x: clamp(Number((existing.x + 0.04).toFixed(3)), 0.02, 0.98),
      y: clamp(Number((existing.y + 0.04).toFixed(3)), 0.02, 0.98),
    };
    updateActiveSceneConfig((cfg) => ({
      ...cfg,
      decors: [...(cfg.decors ?? []), clone],
    }));
    setSelectedEl({ kind: 'decor', id: cloneId });
  };

  const deleteDecorElement = (id: string) => {
    updateActiveSceneConfig((cfg) => ({
      ...cfg,
      decors: (cfg.decors ?? []).filter((d) => d.id !== id),
    }));
    if (selectedEl?.kind === 'decor' && selectedEl.id === id) setSelectedEl(null);
  };

  const addTextElement = () => {
    const newId = `text-${Date.now().toString(36)}`;
    const isDark =
      activeScene.sceneConfig.templateId === 'noir-crimson-punch' ||
      activeScene.sceneConfig.templateId === 'spotlight-fall' ||
      activeScene.sceneConfig.templateId === 'forex-film-noir' ||
      activeScene.sceneConfig.templateId === 'dark-masks-indifference' ||
      activeScene.sceneConfig.templateId === 'kinetic-glow-word';
    const newEl: MinimalTextElement = {
      id: newId,
      label: isUr ? 'نیا ٹیکسٹ' : 'Custom Text',
      text: isUr ? 'اپنا ٹیکسٹ لکھیں' : 'Your Headline',
      font: 'jakarta',
      italic: false,
      bold: true,
      uppercase: false,
      fontSize: 0.068,
      color: isDark ? '#FFFFFF' : '#111827',
      x: 0.5,
      y: 0.5,
      align: 'center',
      maxWidth: 0.84,
      opacity: 1,
      appearAt: 0.15,
      animDuration: 0.55,
      animation: 'blur-pop',
      visible: true,
    };
    updateActiveSceneConfig((cfg) => ({ ...cfg, texts: [...cfg.texts, newEl] }));
    setSelectedEl({ kind: 'text', id: newId });
    setLeftTab('elements');
  };

  const deleteTextElement = (id: string) => {
    updateActiveSceneConfig((cfg) => ({
      ...cfg,
      texts: cfg.texts.filter((t) => t.id !== id),
    }));
    if (selectedEl?.kind === 'text' && selectedEl.id === id) setSelectedEl(null);
  };

  const deleteVisualElement = (id: string) => {
    updateActiveSceneConfig((cfg) => ({
      ...cfg,
      visuals: cfg.visuals.filter((v) => v.id !== id),
    }));
    if (selectedEl?.kind === 'visual' && selectedEl.id === id) setSelectedEl(null);
  };

  // Trigger image upload to replace any visual, replace any decor/dot, OR add new custom visual
  const triggerUploadForVisual = (visualId: string | 'NEW') => {
    uploadTargetRef.current = { kind: 'visual', id: visualId };
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const triggerUploadForDecor = (decorId: string) => {
    uploadTargetRef.current = { kind: 'decor', id: decorId };
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const target = uploadTargetRef.current;
        setCustomImages((prev) => {
          const next = new Map(prev);
          next.set(dataUrl, img);
          return next;
        });

        if (target.kind === 'decor') {
          updateDecor(target.id, {
            customImageUrl: dataUrl,
            customImageName: file.name,
            visible: true,
          });
          setSelectedEl({ kind: 'decor', id: target.id });
          setStatusNote(
            isUr
              ? `شیپ/ڈاٹ کی جگہ آپ کی امیج لگ گئی: ${file.name}`
              : `Replaced shape with ${file.name}`
          );
        } else if (target.id === 'NEW') {
          const newId = `custom-${Date.now().toString(36)}`;
          const newVisual: MinimalVisualElement = {
            id: newId,
            label: file.name.replace(/\.[^.]+$/, '').slice(0, 26) || 'Uploaded Element',
            builtInProp: 'coffee-cup',
            customImageUrl: dataUrl,
            customImageName: file.name,
            x: 0.5,
            y: 0.5,
            scale: 0.44,
            rotation: 0,
            opacity: 1,
            grayscale: false,
            shadowStrength: 0.45,
            maskShape: 'none',
            cornerRadius: 12,
            appearAt: 0.15,
            animDuration: 0.6,
            animation: 'scale-pop',
            visible: true,
            role: 'extra',
          };
          updateActiveSceneConfig((cfg) => ({
            ...cfg,
            visuals: [...cfg.visuals, newVisual],
          }));
          setSelectedEl({ kind: 'visual', id: newId });
          setLeftTab('elements');
          setStatusNote(
            isUr
              ? `نیا ایلیمنٹ اپلوڈ ہو گیا: ${file.name}`
              : `Added custom element: ${file.name}`
          );
        } else {
          updateVisual(target.id, {
            customImageUrl: dataUrl,
            customImageName: file.name,
            visible: true,
          });
          setSelectedEl({ kind: 'visual', id: target.id });
          setStatusNote(
            isUr
              ? `ایلیمنٹ تبدیل ہو گیا: ${file.name}`
              : `Replaced element with ${file.name}`
          );
        }
        window.setTimeout(() => setStatusNote(null), 2600);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Multi-scene Timeline Actions: Add, Duplicate, Reorder, Delete, Swap Layout
  const handleAddSceneWithLayout = (layoutId: MinimalTemplateId) => {
    const cfg = createDefaultMinimalScene(layoutId);
    cfg.aspect = project.aspect;
    const def = MINIMAL_TEMPLATES.find((t) => t.id === layoutId);
    const num = String(project.scenes.length + 1).padStart(2, '0');
    const newScene: MinimalVideoScene = {
      id: `sc_${Date.now().toString(36)}_${layoutId}`,
      label: `${num} · ${def?.name.split(' ').slice(0, 3).join(' ') ?? 'Scene'}`,
      duration: 4.5,
      transitionIn: 'whip-left',
      transitionDuration: 0.45,
      sceneConfig: cfg,
    };

    const insertIdx = activeSceneIndex + 1;
    const nextStart =
      sceneRanges
        .slice(0, insertIdx)
        .reduce((acc, r) => acc + Math.max(1, r.scene.duration), 0) + 0.55;

    setProject((prev) => {
      const nextScenes = [...prev.scenes];
      nextScenes.splice(insertIdx, 0, newScene);
      return { ...prev, scenes: nextScenes };
    });
    setActiveSceneId(newScene.id);
    setCurrentTime(nextStart);
    currentTimeRef.current = nextStart;
    setIsPlaying(false);
    setAddSceneModalOpen(false);
    setStatusNote(isUr ? 'نیا سین ٹائم لائن میں ایڈ ہو گیا' : `Added scene: ${newScene.label}`);
    window.setTimeout(() => setStatusNote(null), 2200);
  };

  const handleDuplicateActiveScene = () => {
    const clone: MinimalVideoScene = {
      ...activeScene,
      id: `sc_dup_${Date.now().toString(36)}`,
      label: `${activeScene.label} (Copy)`,
      sceneConfig: {
        ...activeScene.sceneConfig,
        texts: activeScene.sceneConfig.texts.map((t) => ({ ...t })),
        visuals: activeScene.sceneConfig.visuals.map((v) => ({ ...v })),
        decors: (activeScene.sceneConfig.decors ?? []).map((d) => ({ ...d })),
      },
    };
    setProject((prev) => {
      const next = [...prev.scenes];
      next.splice(activeSceneIndex + 1, 0, clone);
      return { ...prev, scenes: next };
    });
    setActiveSceneId(clone.id);
    setStatusNote(isUr ? 'سین ڈپلیکیٹ ہو گیا' : 'Scene duplicated');
    window.setTimeout(() => setStatusNote(null), 1800);
  };

  const handleMoveActiveScene = (dir: -1 | 1) => {
    const targetIdx = activeSceneIndex + dir;
    if (targetIdx < 0 || targetIdx >= project.scenes.length) return;
    setProject((prev) => {
      const next = [...prev.scenes];
      const [moved] = next.splice(activeSceneIndex, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, scenes: next };
    });
  };

  const handleDeleteActiveScene = () => {
    if (project.scenes.length <= 1) return;
    const nextIdx = Math.max(0, activeSceneIndex - 1);
    const remaining = project.scenes.filter((s) => s.id !== activeScene.id);
    setProject((prev) => ({ ...prev, scenes: remaining }));
    setActiveSceneId(remaining[nextIdx]?.id ?? remaining[0].id);
    setSelectedEl(null);
  };

  const handleSwapActiveSceneLayout = (newLayoutId: MinimalTemplateId) => {
    const freshCfg = createDefaultMinimalScene(newLayoutId);
    freshCfg.aspect = project.aspect;
    freshCfg.duration = activeScene.duration;
    updateActiveScene((sc) => ({
      ...sc,
      sceneConfig: freshCfg,
    }));
    const firstVis = freshCfg.visuals[0];
    setSelectedEl(firstVis ? { kind: 'visual', id: firstVis.id } : null);
  };

  // Export PNG (current frame)
  const handleExportPng = async () => {
    try {
      const blob = await exportMinimalFullProjectPng(project, currentTime, customImages);
      downloadBlob(blob, `${project.fullTemplateId}-frame.png`);
      setStatusNote(isUr ? 'موجودہ فریم PNG ڈاؤنلوڈ ہو گئی!' : 'Current frame PNG downloaded!');
      window.setTimeout(() => setStatusNote(null), 2200);
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : 'PNG export failed');
    }
  };

  // Export Full 30–60s Multi-Scene Video
  const handleExportVideo = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportProgress(0);
    setIsPlaying(false);
    try {
      const res = await exportMinimalFullProjectVideo(project, customImages, (pct) => {
        setExportProgress(pct);
      });
      setLastExport(res);
      downloadBlob(res.blob, res.filename);
      setStatusNote(
        isUr
          ? `مکمل ویڈیو (${Math.round(res.durationSec)}s) ایکسپورٹ ہو گئی: ${res.filename}`
          : `Full ${Math.round(res.durationSec)}s video exported: ${res.filename}`
      );
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : 'Video export failed');
    } finally {
      setIsExporting(false);
    }
  };

  // Send Entire 30–60s Multi-Scene Minimal Video to Master Studio
  const handleSendToMaster = () => {
    if (!onSendToMaster) return;
    const totalDur = getFullProjectDuration(project);
    const clonedProject: MinimalFullTemplateProject = {
      ...project,
      scenes: project.scenes.map((sc) => ({
        ...sc,
        sceneConfig: {
          ...sc.sceneConfig,
          texts: sc.sceneConfig.texts.map((t) => ({ ...t })),
          visuals: sc.sceneConfig.visuals.map((v) => ({ ...v })),
          decors: (sc.sceneConfig.decors ?? []).map((d) => ({ ...d })),
        },
      })),
    };
    const draft: MasterClipDraft = {
      toolId: 'minimal-templates',
      name: `${isUr ? project.nameUr : project.name} (${Math.round(totalDur)}s)`,
      duration: totalDur,
      defaultTransparentBg: project.transparentBg,
      payload: {
        kind: 'minimal-template',
        project: clonedProject,
        config: clonedProject.scenes[0]?.sceneConfig,
        customImages: new Map(customImages),
      },
    };
    onSendToMaster(draft);
    setStatusNote(
      isUr
        ? `مکمل ${Math.round(totalDur)}s ویڈیو ماسٹر ٹائم لائن میں بھیج دی گئی!`
        : `Sent full ${Math.round(totalDur)}s video to Master Timeline!`
    );
    window.setTimeout(() => setStatusNote(null), 2600);
  };

  const selectedText =
    selectedEl?.kind === 'text'
      ? activeScene.sceneConfig.texts.find((t) => t.id === selectedEl.id) ?? null
      : null;
  const selectedVisual =
    selectedEl?.kind === 'visual'
      ? activeScene.sceneConfig.visuals.find((v) => v.id === selectedEl.id) ?? null
      : null;
  const selectedDecor =
    selectedEl?.kind === 'decor'
      ? (activeScene.sceneConfig.decors ?? []).find((d) => d.id === selectedEl.id) ?? null
      : null;

  const stageAspectStyle =
    project.aspect === '9:16'
      ? 'aspect-[9/16] max-h-[56vh] w-auto'
      : project.aspect === '16:9'
        ? 'aspect-video w-full max-w-[700px]'
        : 'aspect-square max-h-[54vh] w-auto';

  return (
    <div className="min-h-[calc(100vh-56px)] bg-zinc-50 text-zinc-900 flex flex-col">
      {/* Hidden File Input for custom image/PNG element upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelected}
        className="hidden"
      />

      {/* Clean Studio Top Action Bar */}
      <div className="bg-white border-b border-zinc-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-zinc-950 text-white flex items-center justify-center shrink-0">
            <LayoutGrid className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold text-zinc-950 truncate">
                {isUr ? 'منیمل ایڈیٹنگ فل ویڈیو ٹیمپلیٹس' : 'Minimal Editing Full Video Templates'}
              </h1>
              <span className="text-xs text-zinc-400 font-medium hidden sm:inline tabular-nums">
                · {MINIMAL_FULL_TEMPLATES.length} {isUr ? 'فل ٹیمپلیٹس (30–60s)' : 'Full Templates (30–60s)'}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 truncate tabular-nums">
              {isUr ? project.nameUr : project.name} · {Math.round(totalDuration)}s · {project.scenes.length}{' '}
              {isUr ? 'سینز' : 'scenes'} · {project.aspect}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-800 whitespace-nowrap shrink-0 transition"
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            {isUr
              ? `تمام ${MINIMAL_FULL_TEMPLATES.length} فل ٹیمپلیٹس`
              : `Browse All ${MINIMAL_FULL_TEMPLATES.length}`}
          </button>

          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-800 whitespace-nowrap shrink-0 transition"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            PNG
          </button>

          {onSendToMaster && (
            <button
              type="button"
              onClick={handleSendToMaster}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-700 whitespace-nowrap shrink-0 transition"
            >
              <Film className="w-3.5 h-3.5" />
              {isUr ? 'ماسٹر ٹائم لائن میں بھیجیں' : 'Send to Master'}
            </button>
          )}

          <button
            type="button"
            onClick={handleExportVideo}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition tabular-nums"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {Math.round(exportProgress)}%
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                {isUr
                  ? `فل ویڈیو ایکسپورٹ (${Math.round(totalDuration)}s)`
                  : `Export ${Math.round(totalDuration)}s Video`}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[400px_1fr] min-h-0">
        {/* LEFT INSPECTOR SIDEBAR */}
        <aside className="bg-white border-r border-zinc-200 flex flex-col min-h-0 max-h-[calc(100vh-112px)]">
          {/* 3 Clean Tabs */}
          <div className="grid grid-cols-3 border-b border-zinc-200 bg-zinc-50/70 p-1 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setLeftTab('templates')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                leftTab === 'templates'
                  ? 'bg-white text-zinc-950 shadow-xs border border-zinc-200'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              {isUr ? 'ٹیمپلیٹس' : 'Templates'}
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('elements')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                leftTab === 'elements'
                  ? 'bg-white text-zinc-950 shadow-xs border border-zinc-200'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              {isUr ? 'ایلیمنٹس' : 'Elements'}
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('scene')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                leftTab === 'scene'
                  ? 'bg-white text-zinc-950 shadow-xs border border-zinc-200'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              {isUr ? 'سین و اسٹائل' : 'Scene'}
            </button>
          </div>

          {/* TAB 1: SEARCHABLE 20 FULL-LENGTH VIDEO TEMPLATES (30–45s & 55–60s) */}
          {leftTab === 'templates' && (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="p-3 border-b border-zinc-100 space-y-2.5 shrink-0">
                {/* Full Search Input */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isUr
                        ? 'فل ٹیمپلیٹ سرچ کریں (30-45s, 60s, luxury, bio, agency...)'
                        : 'Search 30–60s templates (branding, luxury, bio, 60s...)'
                    }
                    className="w-full pl-8 pr-8 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Duration & Reference Pack Filter: All (29) | Exact 9 | 30–45s | 55–60s */}
                <div className="grid grid-cols-4 gap-1 bg-zinc-100 p-1 rounded-lg">
                  {(
                    [
                      ['all', isUr ? `تمام (${MINIMAL_FULL_TEMPLATES.length})` : `All (${MINIMAL_FULL_TEMPLATES.length})`],
                      ['ref-pack', isUr ? `ریفرنس (${countRefPack})` : `Exact (${countRefPack})`],
                      ['30-45s', `30–45s (${count30to45})`],
                      ['55-60s', `55–60s (${count55to60})`],
                    ] as Array<['all' | 'ref-pack' | MinimalDurationBucket, string]>
                  ).map(([bucket, label]) => (
                    <button
                      key={bucket}
                      type="button"
                      onClick={() => setDurationFilter(bucket)}
                      className={`py-1.5 rounded-md text-[10px] font-semibold transition whitespace-nowrap tabular-nums ${
                        durationFilter === bucket
                          ? 'bg-zinc-950 text-white shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Category Filter Row */}
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  {MINIMAL_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition ${
                        categoryFilter === cat.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                      }`}
                    >
                      {isUr ? cat.labelUr : cat.labelEn}
                    </button>
                  ))}
                </div>

                {/* Tone Filter & Match Count */}
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <div className="flex items-center gap-1">
                    {(['all', 'light', 'dark', 'accent'] as const).map((tn) => (
                      <button
                        key={tn}
                        type="button"
                        onClick={() => setToneFilter(tn)}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize transition ${
                          toneFilter === tn
                            ? 'bg-zinc-900 text-white'
                            : 'text-zinc-500 hover:bg-zinc-100'
                        }`}
                      >
                        {tn}
                      </button>
                    ))}
                  </div>
                  <span className="tabular-nums font-medium">
                    {filteredTemplates.length} / {MINIMAL_FULL_TEMPLATES.length}
                  </span>
                </div>
              </div>

              {/* Scrollable 2-Column Live Thumbnail Grid */}
              <div className="flex-1 overflow-y-auto p-3">
                {filteredTemplates.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-xs font-semibold text-zinc-700">
                      {isUr ? 'کوئی فل ٹیمپلیٹ نہیں ملی' : 'No matching full templates'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setDurationFilter('all');
                        setCategoryFilter('all');
                        setToneFilter('all');
                      }}
                      className="mt-2 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      {isUr ? 'فلٹرز ری سیٹ کریں' : 'Clear search & filters'}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {filteredTemplates.map((tpl) => {
                      const active = project.fullTemplateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => applyFullTemplate(tpl.id)}
                          className={`group text-left rounded-xl border overflow-hidden transition flex flex-col ${
                            active
                              ? 'border-blue-600 ring-2 ring-blue-600/20 bg-blue-50/30'
                              : 'border-zinc-200 hover:border-zinc-400 bg-white'
                          }`}
                        >
                          <div className="aspect-[4/5] w-full bg-zinc-100 overflow-hidden relative">
                            <MinimalFullTemplateThumb template={tpl} aspect="4:5" />
                            <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-zinc-950/85 text-white text-[10px] font-bold tabular-nums">
                              {tpl.durationSec}s
                            </span>
                            {active && (
                              <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-sm">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>
                          <div className="p-2">
                            <div className="text-[11px] font-bold text-zinc-900 leading-tight line-clamp-2">
                              {isUr ? tpl.nameUr : tpl.name}
                            </div>
                            <div className="text-[10px] text-zinc-500 mt-0.5 tabular-nums">
                              {tpl.sceneCount} {isUr ? 'سینز' : 'scenes'} · {tpl.durationBucket}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ACTIVE SCENE EDITABLE ELEMENTS (TEXTS & CUSTOM IMAGE UPLOADS) */}
          {leftTab === 'elements' && activeScene && (
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {/* Active Scene Switcher Header */}
              <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold uppercase tracking-wider text-zinc-500">
                    {isUr ? 'موجودہ سین ایڈٹ ہو رہا ہے' : 'Editing Active Scene'}
                  </span>
                  <span className="font-semibold text-zinc-700 tabular-nums">
                    {activeSceneIndex + 1} / {project.scenes.length} · {activeScene.duration.toFixed(1)}s
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activeSceneIndex === 0}
                    onClick={() =>
                      jumpToScene(project.scenes[Math.max(0, activeSceneIndex - 1)].id, true)
                    }
                    className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-40 text-zinc-700"
                    title="Previous Scene"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <select
                    value={activeScene.id}
                    onChange={(e) => jumpToScene(e.target.value, true)}
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-semibold border border-zinc-200 rounded-lg bg-white text-zinc-900"
                  >
                    {project.scenes.map((sc, i) => (
                      <option key={sc.id} value={sc.id}>
                        {String(i + 1).padStart(2, '0')} · {sc.label} ({sc.duration.toFixed(1)}s)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={activeSceneIndex >= project.scenes.length - 1}
                    onClick={() =>
                      jumpToScene(
                        project.scenes[Math.min(project.scenes.length - 1, activeSceneIndex + 1)].id,
                        true
                      )
                    }
                    className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-40 text-zinc-700"
                    title="Next Scene"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Visual Elements Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    {isUr ? 'ویژول ایلیمنٹس (اپنی امیج لگائیں)' : 'Visual Elements (Replaceable)'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => triggerUploadForVisual('NEW')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-950 hover:bg-zinc-800 text-white text-[11px] font-semibold transition"
                  >
                    <Upload className="w-3 h-3" />
                    {isUr ? '+ امیج اپلوڈ' : '+ Upload Element'}
                  </button>
                </div>

                {activeScene.sceneConfig.visuals.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-2">
                    {isUr
                      ? 'اس سین میں کوئی ویژول نہیں — اوپر بٹن سے اپنا ایلیمنٹ اپلوڈ کریں۔'
                      : 'No visuals in this scene yet. Upload your own PNG/image above.'}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {activeScene.sceneConfig.visuals.map((vis) => {
                      const isSel = selectedEl?.kind === 'visual' && selectedEl.id === vis.id;
                      return (
                        <div
                          key={vis.id}
                          onClick={() => setSelectedEl({ kind: 'visual', id: vis.id })}
                          className={`p-2 rounded-lg border cursor-pointer transition ${
                            isSel
                              ? 'border-blue-500 bg-blue-50/40'
                              : 'border-zinc-200 bg-white hover:border-zinc-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-zinc-900 truncate">
                                {vis.label}
                              </div>
                              <div className="text-[10px] text-zinc-500 truncate">
                                {vis.customImageName
                                  ? `${isUr ? 'کسٹم:' : 'Custom:'} ${vis.customImageName}`
                                  : `Prop: ${vis.builtInProp}`}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  triggerUploadForVisual(vis.id);
                                }}
                                title={isUr ? 'اپنی امیج سے تبدیل کریں' : 'Upload custom replacement image'}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-semibold"
                              >
                                <Upload className="w-3 h-3" />
                                {isUr ? 'تبدیل' : 'Replace'}
                              </button>
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  updateVisual(vis.id, { visible: !vis.visible });
                                }}
                                className="p-1 rounded hover:bg-zinc-100 text-zinc-500"
                              >
                                {vis.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  deleteVisualElement(vis.id);
                                }}
                                className="p-1 rounded hover:bg-red-50 text-zinc-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Selected Visual Detailed Inspector */}
                {selectedVisual && (
                  <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-900">
                        {isUr ? 'منتخب ایلیمنٹ کی سیٹنگز' : 'Visual Inspector'}
                      </span>
                      {selectedVisual.customImageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateVisual(selectedVisual.id, {
                              customImageUrl: undefined,
                              customImageName: undefined,
                            })
                          }
                          className="text-[11px] font-semibold text-red-600 hover:underline"
                        >
                          {isUr ? 'ڈیفالٹ بحال کریں' : 'Reset to Prop'}
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => triggerUploadForVisual(selectedVisual.id)}
                      className="w-full py-2 px-3 rounded-lg border border-dashed border-blue-400 bg-blue-50/60 hover:bg-blue-50 text-blue-700 text-xs font-semibold flex items-center justify-center gap-2 transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {selectedVisual.customImageUrl
                        ? isUr
                          ? 'دوسری امیج اپلوڈ کریں'
                          : 'Upload Different Image / PNG'
                        : isUr
                          ? 'اس ایلیمنٹ کی جگہ اپنی امیج اپلوڈ کریں'
                          : 'Upload Your Own Image / PNG Here'}
                    </button>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                        {isUr ? 'یا بلٹ ان پراپ منتخب کریں' : 'Or Swap Built-In Minimal Prop'}
                      </label>
                      <select
                        value={selectedVisual.builtInProp}
                        onChange={(e) =>
                          updateVisual(selectedVisual.id, {
                            builtInProp: e.target.value as MinimalBuiltInPropId,
                            customImageUrl: undefined,
                            customImageName: undefined,
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                      >
                        {MINIMAL_PROP_OPTIONS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.group} — {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'سائز' : 'Scale'}</span>
                          <span>{Math.round(selectedVisual.scale * 100)}%</span>
                        </label>
                        <input
                          type="range"
                          min={0.12}
                          max={1.25}
                          step={0.02}
                          value={selectedVisual.scale}
                          onChange={(e) =>
                            updateVisual(selectedVisual.id, { scale: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'روٹیشن' : 'Rotation'}</span>
                          <span>{Math.round(selectedVisual.rotation)}°</span>
                        </label>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={selectedVisual.rotation}
                          onChange={(e) =>
                            updateVisual(selectedVisual.id, { rotation: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'اوپیسٹی' : 'Opacity'}</span>
                          <span>{Math.round(selectedVisual.opacity * 100)}%</span>
                        </label>
                        <input
                          type="range"
                          min={0.1}
                          max={1}
                          step={0.05}
                          value={selectedVisual.opacity}
                          onChange={(e) =>
                            updateVisual(selectedVisual.id, { opacity: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'شیڈو' : 'Shadow'}</span>
                          <span>{Math.round(selectedVisual.shadowStrength * 100)}%</span>
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={selectedVisual.shadowStrength}
                          onChange={(e) =>
                            updateVisual(selectedVisual.id, { shadowStrength: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-zinc-600 mb-1">
                          {isUr ? 'ماسک شکل' : 'Frame Mask'}
                        </label>
                        <select
                          value={selectedVisual.maskShape}
                          onChange={(e) =>
                            updateVisual(selectedVisual.id, {
                              maskShape: e.target.value as MinimalMaskShape,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                        >
                          <option value="none">Free / Cutout</option>
                          <option value="rounded">Rounded Card</option>
                          <option value="circle">Circle Avatar</option>
                          <option value="square">Square Crop</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-zinc-600 mb-1">
                          {isUr ? 'اینیمیشن' : 'Motion Style'}
                        </label>
                        <select
                          value={selectedVisual.animation}
                          onChange={(e) =>
                            updateVisual(selectedVisual.id, {
                              animation: e.target.value as MinimalVisualAnim,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                        >
                          <option value="scale-pop">Scale Pop</option>
                          <option value="float">Gentle Float</option>
                          <option value="slide-in">Slide In</option>
                          <option value="spin-slow">Slow Orbit Spin</option>
                          <option value="pendulum">Pendulum Sway</option>
                          <option value="reveal-mask">Editorial Zoom</option>
                        </select>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedVisual.grayscale}
                        onChange={(e) =>
                          updateVisual(selectedVisual.id, { grayscale: e.target.checked })
                        }
                        className="rounded accent-zinc-900"
                      />
                      {isUr ? 'مونوکروم / بلیک اینڈ وائٹ اسٹائل' : 'Monochrome / B&W Editorial Tone'}
                    </label>
                  </div>
                )}
              </div>

              {/* Text Elements Section */}
              <div className="space-y-2 pt-2 border-t border-zinc-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    {isUr ? 'ٹیکسٹ ایلیمنٹس (ہر لفظ ایڈیٹیبل)' : 'Text Elements (Editable)'}
                  </h3>
                  <button
                    type="button"
                    onClick={addTextElement}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-[11px] font-semibold transition"
                  >
                    <Plus className="w-3 h-3" />
                    {isUr ? '+ ٹیکسٹ' : '+ Add Text'}
                  </button>
                </div>

                <div className="space-y-1.5">
                  {activeScene.sceneConfig.texts.map((tx) => {
                    const isSel = selectedEl?.kind === 'text' && selectedEl.id === tx.id;
                    return (
                      <div
                        key={tx.id}
                        onClick={() => setSelectedEl({ kind: 'text', id: tx.id })}
                        className={`p-2 rounded-lg border cursor-pointer transition ${
                          isSel
                            ? 'border-blue-500 bg-blue-50/40'
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1 flex items-center gap-2">
                            <Type className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-zinc-900 truncate">
                                {tx.text || '(Empty)'}
                              </div>
                              <div className="text-[10px] text-zinc-400 truncate">{tx.label}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                updateText(tx.id, { visible: !tx.visible });
                              }}
                              className="p-1 rounded hover:bg-zinc-100 text-zinc-500"
                            >
                              {tx.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                deleteTextElement(tx.id);
                              }}
                              className="p-1 rounded hover:bg-red-50 text-zinc-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Text Detailed Inspector */}
                {selectedText && (
                  <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
                    <div className="text-xs font-bold text-zinc-900">
                      {isUr ? 'ٹیکسٹ ایڈیٹر' : 'Text Inspector'} — {selectedText.label}
                    </div>

                    <textarea
                      rows={2}
                      value={selectedText.text}
                      onChange={(e) => updateText(selectedText.id, { text: e.target.value })}
                      className="w-full px-2.5 py-2 text-xs border border-zinc-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-zinc-600 mb-1">
                          {isUr ? 'فونٹ اسٹائل' : 'Typography'}
                        </label>
                        <select
                          value={selectedText.font}
                          onChange={(e) =>
                            updateText(selectedText.id, { font: e.target.value as MinimalFontKey })
                          }
                          className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                        >
                          {(Object.keys(MINIMAL_FONT_MAP) as MinimalFontKey[]).map((fk) => (
                            <option key={fk} value={fk}>
                              {MINIMAL_FONT_MAP[fk].label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-zinc-600 mb-1">
                          {isUr ? 'اینیمیشن' : 'Entrance'}
                        </label>
                        <select
                          value={selectedText.animation}
                          onChange={(e) =>
                            updateText(selectedText.id, {
                              animation: e.target.value as MinimalTextAnim,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                        >
                          <option value="blur-pop">Blur Pop</option>
                          <option value="slide-up">Slide Up</option>
                          <option value="typewriter">Typewriter</option>
                          <option value="scale-snap">Scale Snap</option>
                          <option value="count-up">Number Counter</option>
                          <option value="fade">Clean Fade</option>
                        </select>
                      </div>
                    </div>

                    {/* Style toggles */}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateText(selectedText.id, { bold: !selectedText.bold })}
                        className={`px-2.5 py-1 rounded text-xs font-bold border ${
                          selectedText.bold
                            ? 'bg-zinc-900 text-white border-zinc-900'
                            : 'bg-white text-zinc-700 border-zinc-200'
                        }`}
                      >
                        B
                      </button>
                      <button
                        type="button"
                        onClick={() => updateText(selectedText.id, { italic: !selectedText.italic })}
                        className={`px-2.5 py-1 rounded text-xs italic font-serif border ${
                          selectedText.italic
                            ? 'bg-zinc-900 text-white border-zinc-900'
                            : 'bg-white text-zinc-700 border-zinc-200'
                        }`}
                      >
                        I
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateText(selectedText.id, { uppercase: !selectedText.uppercase })
                        }
                        className={`px-2.5 py-1 rounded text-xs font-semibold border ${
                          selectedText.uppercase
                            ? 'bg-zinc-900 text-white border-zinc-900'
                            : 'bg-white text-zinc-700 border-zinc-200'
                        }`}
                      >
                        AA
                      </button>
                      <div className="flex-1" />
                      {(['left', 'center', 'right'] as const).map((al) => (
                        <button
                          key={al}
                          type="button"
                          onClick={() => updateText(selectedText.id, { align: al })}
                          className={`px-2 py-1 rounded text-[10px] font-semibold capitalize border ${
                            selectedText.align === al
                              ? 'bg-zinc-900 text-white border-zinc-900'
                              : 'bg-white text-zinc-600 border-zinc-200'
                          }`}
                        >
                          {al[0].toUpperCase()}
                        </button>
                      ))}
                    </div>

                    {/* Text Color */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] text-zinc-600">{isUr ? 'رنگ' : 'Text Color'}</span>
                        <input
                          type="color"
                          value={selectedText.color}
                          onChange={(e) => updateText(selectedText.id, { color: e.target.value })}
                          className="w-6 h-5 rounded border border-zinc-200 cursor-pointer"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {QUICK_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateText(selectedText.id, { color: hex })}
                            className={`w-5 h-5 rounded-full border ${
                              selectedText.color.toLowerCase() === hex.toLowerCase()
                                ? 'ring-2 ring-blue-500 ring-offset-1 border-zinc-400'
                                : 'border-zinc-300'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'فونٹ سائز' : 'Size'}</span>
                          <span>{Math.round(selectedText.fontSize * 1000)}</span>
                        </label>
                        <input
                          type="range"
                          min={0.022}
                          max={0.28}
                          step={0.004}
                          value={selectedText.fontSize}
                          onChange={(e) =>
                            updateText(selectedText.id, { fontSize: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'شروع وقت' : 'Appear'}</span>
                          <span>{selectedText.appearAt.toFixed(1)}s</span>
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0.5, activeScene.duration - 0.5)}
                          step={0.1}
                          value={selectedText.appearAt}
                          onChange={(e) =>
                            updateText(selectedText.id, { appearAt: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Shapes, Dots & Graphic Layers Section — EVERY SINGLE DOT & DETAIL EDITABLE */}
              <div className="space-y-2 pt-2 border-t border-zinc-200">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    {isUr
                      ? `شیپس، ڈاٹس اور ہر گرافک (${(activeScene.sceneConfig.decors ?? []).length})`
                      : `Shapes, Dots & Graphic Layers (${(activeScene.sceneConfig.decors ?? []).length})`}
                  </h3>
                </div>

                {/* Quick-Add Standalone Dot / Shape Strip */}
                <div className="flex items-center gap-1 flex-wrap">
                  {(
                    [
                      ['dot', '+ Dot'],
                      ['ring', '+ Ring'],
                      ['line', '+ Line'],
                      ['plus-cross', '+ Cross'],
                      ['diamond-star', '+ Star'],
                      ['pill-card', '+ Card'],
                      ['map-pin', '+ Pin'],
                      ['barcode', '+ Barcode'],
                    ] as Array<[MinimalDecorShapeType, string]>
                  ).map(([sh, lbl]) => (
                    <button
                      key={sh}
                      type="button"
                      onClick={() => addDecorElement(sh)}
                      className="px-2 py-1 rounded-md border border-zinc-200 bg-white hover:bg-zinc-950 hover:text-white hover:border-zinc-950 text-[10px] font-semibold text-zinc-700 whitespace-nowrap transition"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {(activeScene.sceneConfig.decors ?? []).length === 0 ? (
                  <p className="text-xs text-zinc-400 py-1.5">
                    {isUr
                      ? 'اوپر بٹن سے کوئی بھی ڈاٹ، رنگ، لائن یا شیپ ایڈ کریں۔'
                      : 'No shapes or dots in this scene yet — click any quick-add button above.'}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {(activeScene.sceneConfig.decors ?? []).map((dec) => {
                      const isSel = selectedEl?.kind === 'decor' && selectedEl.id === dec.id;
                      const shapeMeta = MINIMAL_DECOR_SHAPE_OPTIONS.find((o) => o.id === dec.shape);
                      return (
                        <div
                          key={dec.id}
                          onClick={() => setSelectedEl({ kind: 'decor', id: dec.id })}
                          className={`p-2 rounded-lg border cursor-pointer transition ${
                            isSel
                              ? 'border-blue-500 bg-blue-50/40'
                              : 'border-zinc-200 bg-white hover:border-zinc-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1 flex items-center gap-2">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-zinc-300 shrink-0"
                                style={{
                                  backgroundColor:
                                    dec.color === 'transparent' ? dec.color2 || '#18181B' : dec.color,
                                }}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-zinc-900 truncate">
                                  {dec.label}
                                </div>
                                <div className="text-[10px] text-zinc-400 truncate tabular-nums">
                                  {dec.customImageName
                                    ? `PNG: ${dec.customImageName}`
                                    : `${shapeMeta?.label ?? dec.shape} · ${dec.layer === 'front' ? 'Front' : 'Back'}`}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  triggerUploadForDecor(dec.id);
                                }}
                                title={isUr ? 'PNG سے تبدیل کریں' : 'Replace with PNG'}
                                className="p-1 rounded hover:bg-blue-50 text-zinc-500 hover:text-blue-600"
                              >
                                <Upload className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  duplicateDecorElement(dec.id);
                                }}
                                title={isUr ? 'ڈپلیکیٹ کریں' : 'Duplicate'}
                                className="p-1 rounded hover:bg-zinc-100 text-zinc-500"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  updateDecor(dec.id, { visible: !dec.visible });
                                }}
                                title={dec.visible ? 'Hide' : 'Show'}
                                className="p-1 rounded hover:bg-zinc-100 text-zinc-500"
                              >
                                {dec.visible ? (
                                  <Eye className="w-3.5 h-3.5" />
                                ) : (
                                  <EyeOff className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  deleteDecorElement(dec.id);
                                }}
                                title={isUr ? 'ڈیلیٹ کریں' : 'Delete'}
                                className="p-1 rounded hover:bg-red-50 text-zinc-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Selected Shape / Single-Dot Detailed Inspector */}
                {selectedDecor && (
                  <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-900 truncate">
                        {isUr ? 'ڈاٹ / شیپ انسپکٹر' : 'Shape & Dot Inspector'}
                      </span>
                      {selectedDecor.customImageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDecor(selectedDecor.id, {
                              customImageUrl: undefined,
                              customImageName: undefined,
                            })
                          }
                          className="text-[11px] font-semibold text-red-600 hover:underline whitespace-nowrap"
                        >
                          {isUr ? 'شیپ بحال کریں' : 'Reset to Shape'}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-zinc-600 mb-1">
                          {isUr ? 'ایلیمنٹ کا نام' : 'Layer Name'}
                        </label>
                        <input
                          type="text"
                          value={selectedDecor.label}
                          onChange={(e) => updateDecor(selectedDecor.id, { label: e.target.value })}
                          className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-zinc-600 mb-1">
                          {isUr ? 'شیپ کی قسم' : 'Shape Type'}
                        </label>
                        <select
                          value={selectedDecor.shape}
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, {
                              shape: e.target.value as MinimalDecorShapeType,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                        >
                          {MINIMAL_DECOR_SHAPE_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => triggerUploadForDecor(selectedDecor.id)}
                      className="w-full py-1.5 px-3 rounded-lg border border-dashed border-blue-400 bg-blue-50/60 hover:bg-blue-50 text-blue-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {selectedDecor.customImageUrl
                        ? isUr
                          ? 'دوسری PNG امیج لگائیں'
                          : 'Replace with Another PNG'
                        : isUr
                          ? 'اس ڈاٹ/شیپ کی جگہ اپنی PNG لگائیں'
                          : 'Replace Shape / Dot with Custom PNG'}
                    </button>

                    {/* Inner Text / SubText (editable on badges, pills, barcodes, watermarks, Bento widgets) */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-zinc-600 mb-1">
                          {isUr ? 'اندرونی ٹیکسٹ' : 'Inner Label Text'}
                        </label>
                        <input
                          type="text"
                          value={selectedDecor.labelText ?? ''}
                          placeholder="e.g. IG, ✓, A, ?"
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, { labelText: e.target.value })
                          }
                          className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-zinc-600 mb-1">
                          {isUr ? 'سیکنڈری ٹیکسٹ' : 'Sub Text / Code'}
                        </label>
                        <input
                          type="text"
                          value={selectedDecor.subText ?? ''}
                          placeholder="e.g. ORIGINAL"
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, { subText: e.target.value })
                          }
                          className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                        />
                      </div>
                    </div>

                    {/* Primary & Secondary Colors + Quick Swatches */}
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center justify-between bg-white px-2 py-1 rounded-lg border border-zinc-200">
                          <span className="text-[11px] text-zinc-600">
                            {isUr ? 'مین رنگ' : 'Primary'}
                          </span>
                          <input
                            type="color"
                            value={
                              selectedDecor.color.startsWith('#') ? selectedDecor.color : '#18181B'
                            }
                            onChange={(e) =>
                              updateDecor(selectedDecor.id, { color: e.target.value })
                            }
                            className="w-6 h-5 rounded border border-zinc-200 cursor-pointer"
                          />
                        </div>
                        <div className="flex items-center justify-between bg-white px-2 py-1 rounded-lg border border-zinc-200">
                          <span className="text-[11px] text-zinc-600">
                            {isUr ? 'دوسرا رنگ' : 'Accent / Border'}
                          </span>
                          <input
                            type="color"
                            value={
                              selectedDecor.color2 && selectedDecor.color2.startsWith('#')
                                ? selectedDecor.color2
                                : '#FFFFFF'
                            }
                            onChange={(e) =>
                              updateDecor(selectedDecor.id, { color2: e.target.value })
                            }
                            className="w-6 h-5 rounded border border-zinc-200 cursor-pointer"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {QUICK_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateDecor(selectedDecor.id, { color: hex })}
                            className={`w-5 h-5 rounded-full border ${
                              selectedDecor.color.toLowerCase() === hex.toLowerCase()
                                ? 'ring-2 ring-blue-500 ring-offset-1 border-zinc-400'
                                : 'border-zinc-300'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Exact X, Y, Width, Height, Rotation, Stroke, Opacity, Blur Sliders */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>X Pos</span>
                          <span>{Math.round(selectedDecor.x * 100)}%</span>
                        </label>
                        <input
                          type="range"
                          min={0.01}
                          max={0.99}
                          step={0.005}
                          value={selectedDecor.x}
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, { x: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>Y Pos</span>
                          <span>{Math.round(selectedDecor.y * 100)}%</span>
                        </label>
                        <input
                          type="range"
                          min={0.01}
                          max={0.99}
                          step={0.005}
                          value={selectedDecor.y}
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, { y: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'چوڑائی' : 'Width'}</span>
                          <span>{Math.round(selectedDecor.w * 100)}%</span>
                        </label>
                        <input
                          type="range"
                          min={0.008}
                          max={1.3}
                          step={0.006}
                          value={selectedDecor.w}
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, { w: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'اونچائی' : 'Height'}</span>
                          <span>{Math.round(selectedDecor.h * 100)}%</span>
                        </label>
                        <input
                          type="range"
                          min={0.008}
                          max={1.3}
                          step={0.006}
                          value={selectedDecor.h}
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, { h: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'روٹیشن' : 'Rotation'}</span>
                          <span>{Math.round(selectedDecor.rotation)}°</span>
                        </label>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={selectedDecor.rotation}
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, { rotation: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'اوپیسٹی' : 'Opacity'}</span>
                          <span>{Math.round(selectedDecor.opacity * 100)}%</span>
                        </label>
                        <input
                          type="range"
                          min={0.05}
                          max={1}
                          step={0.05}
                          value={selectedDecor.opacity}
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, { opacity: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'اسٹروک' : 'Stroke'}</span>
                          <span>{Math.round(selectedDecor.strokeWidth * 1000)}</span>
                        </label>
                        <input
                          type="range"
                          min={0.001}
                          max={0.08}
                          step={0.001}
                          value={selectedDecor.strokeWidth}
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, { strokeWidth: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                          <span>{isUr ? 'سافٹ بلر' : 'Soft Blur'}</span>
                          <span>{Math.round(selectedDecor.blur)}px</span>
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={32}
                          step={1}
                          value={selectedDecor.blur}
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, { blur: Number(e.target.value) })
                          }
                          className="w-full accent-zinc-900"
                        />
                      </div>
                    </div>

                    {/* Layer Order, Animation & Dashed Stroke */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-zinc-600 mb-1">
                          {isUr ? 'لیئر ترتیب' : 'Layer Order'}
                        </label>
                        <div className="grid grid-cols-2 gap-1">
                          {(['back', 'front'] as const).map((ly) => (
                            <button
                              key={ly}
                              type="button"
                              onClick={() => updateDecor(selectedDecor.id, { layer: ly })}
                              className={`py-1 rounded-md text-[11px] font-semibold capitalize border transition ${
                                selectedDecor.layer === ly
                                  ? 'bg-zinc-950 text-white border-zinc-950'
                                  : 'bg-white text-zinc-600 border-zinc-200'
                              }`}
                            >
                              {ly === 'back' ? 'Behind' : 'Front'}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] text-zinc-600 mb-1">
                          {isUr ? 'اینیمیشن' : 'Motion'}
                        </label>
                        <select
                          value={selectedDecor.animation}
                          onChange={(e) =>
                            updateDecor(selectedDecor.id, {
                              animation: e.target.value as MinimalDecorAnim,
                            })
                          }
                          className="w-full px-2 py-1 text-xs border border-zinc-200 rounded-lg bg-white"
                        >
                          <option value="none">Static</option>
                          <option value="pop">Scale Pop</option>
                          <option value="pulse">Soft Pulse</option>
                          <option value="float">Gentle Float</option>
                          <option value="spin">Continuous Spin</option>
                          <option value="orbit">Circular Orbit</option>
                        </select>
                      </div>
                    </div>

                    {selectedDecor.animation === 'orbit' && (
                      <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-zinc-200">
                        <div>
                          <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                            <span>Orbit Radius</span>
                            <span>{Math.round((selectedDecor.orbitRadius ?? 0.28) * 100)}%</span>
                          </label>
                          <input
                            type="range"
                            min={0.05}
                            max={0.55}
                            step={0.01}
                            value={selectedDecor.orbitRadius ?? 0.28}
                            onChange={(e) =>
                              updateDecor(selectedDecor.id, { orbitRadius: Number(e.target.value) })
                            }
                            className="w-full accent-zinc-900"
                          />
                        </div>
                        <div>
                          <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                            <span>Orbit Speed</span>
                            <span>{(selectedDecor.orbitSpeed ?? 0.5).toFixed(2)}x</span>
                          </label>
                          <input
                            type="range"
                            min={-2}
                            max={2}
                            step={0.05}
                            value={selectedDecor.orbitSpeed ?? 0.5}
                            onChange={(e) =>
                              updateDecor(selectedDecor.id, { orbitSpeed: Number(e.target.value) })
                            }
                            className="w-full accent-zinc-900"
                          />
                        </div>
                      </div>
                    )}

                    <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedDecor.dashed}
                        onChange={(e) =>
                          updateDecor(selectedDecor.id, { dashed: e.target.checked })
                        }
                        className="rounded accent-zinc-900"
                      />
                      {isUr ? 'ڈیشڈ / ڈاٹڈ آؤٹ لائن' : 'Dashed / Dotted Stroke Style'}
                    </label>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: FULL VIDEO & ACTIVE SCENE SETTINGS */}
          {leftTab === 'scene' && activeScene && (
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {/* Global Full-Video Controls */}
              <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  {isUr ? 'مکمل ویڈیو سیٹنگز' : 'Full Video Settings'}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 mb-1.5">
                    {isUr ? 'اسکرین ریشو' : 'Aspect Ratio'}
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['9:16', '16:9', '1:1'] as MinimalAspect[]).map((asp) => (
                      <button
                        key={asp}
                        type="button"
                        onClick={() => setProject((p) => ({ ...p, aspect: asp }))}
                        className={`py-1.5 rounded-lg text-xs font-semibold border transition ${
                          project.aspect === asp
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                        }`}
                      >
                        {asp}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                      <span>{isUr ? 'موشن اسپیڈ' : 'Motion Speed'}</span>
                      <span>{project.speed.toFixed(1)}x</span>
                    </label>
                    <input
                      type="range"
                      min={0.5}
                      max={2}
                      step={0.1}
                      value={project.speed}
                      onChange={(e) =>
                        setProject((p) => ({ ...p, speed: Number(e.target.value) }))
                      }
                      className="w-full accent-zinc-900"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={project.transparentBg}
                        onChange={(e) =>
                          setProject((p) => ({ ...p, transparentBg: e.target.checked }))
                        }
                        className="rounded accent-zinc-900"
                      />
                      {isUr ? 'ٹرانسپیرنٹ BG' : 'Transparent BG'}
                    </label>
                  </div>
                </div>
              </div>

              {/* Active Scene Settings & Transitions */}
              <div className="p-3 rounded-xl bg-white border border-zinc-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    {isUr ? `سین ${activeSceneIndex + 1} سیٹنگز` : `Scene ${activeSceneIndex + 1} Settings`}
                  </span>
                  <span className="text-[11px] font-semibold text-zinc-700 tabular-nums">
                    {activeScene.duration.toFixed(1)}s
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-600 mb-1">
                    {isUr ? 'سین کا نام' : 'Scene Label'}
                  </label>
                  <input
                    type="text"
                    value={activeScene.label}
                    onChange={(e) =>
                      updateActiveScene((sc) => ({ ...sc, label: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-600 mb-1">
                    {isUr ? 'سین لے آؤٹ تبدیل کریں (30 اسٹائلز)' : 'Scene Layout Style (30 Layouts)'}
                  </label>
                  <select
                    value={activeScene.sceneConfig.templateId}
                    onChange={(e) =>
                      handleSwapActiveSceneLayout(e.target.value as MinimalTemplateId)
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                  >
                    {MINIMAL_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {isUr ? t.nameUr : t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                      <span>{isUr ? 'سین دورانیہ' : 'Scene Duration'}</span>
                      <span>{activeScene.duration.toFixed(1)}s</span>
                    </label>
                    <input
                      type="range"
                      min={2.0}
                      max={10.0}
                      step={0.5}
                      value={activeScene.duration}
                      onChange={(e) =>
                        updateActiveScene((sc) => ({
                          ...sc,
                          duration: Number(e.target.value),
                          sceneConfig: {
                            ...sc.sceneConfig,
                            duration: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">
                      {isUr ? 'ٹرانزیشن اسٹائل' : 'Entry Transition'}
                    </label>
                    <select
                      value={activeScene.transitionIn}
                      onChange={(e) =>
                        updateActiveScene((sc) => ({
                          ...sc,
                          transitionIn: e.target.value as MinimalSceneTransition,
                        }))
                      }
                      className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                    >
                      {MINIMAL_TRANSITION_OPTIONS.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {isUr ? tr.labelUr : tr.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Colors for Active Scene */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div>
                    <label className="block text-[10px] text-zinc-500 mb-1">BG Top</label>
                    <input
                      type="color"
                      value={activeScene.sceneConfig.bgColor}
                      onChange={(e) =>
                        updateActiveSceneConfig((cfg) => ({ ...cfg, bgColor: e.target.value }))
                      }
                      className="w-full h-8 rounded border border-zinc-200 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-500 mb-1">BG Bottom</label>
                    <input
                      type="color"
                      value={activeScene.sceneConfig.bgColor2}
                      onChange={(e) =>
                        updateActiveSceneConfig((cfg) => ({ ...cfg, bgColor2: e.target.value }))
                      }
                      className="w-full h-8 rounded border border-zinc-200 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-500 mb-1">Accent</label>
                    <input
                      type="color"
                      value={activeScene.sceneConfig.accentColor}
                      onChange={(e) =>
                        updateActiveSceneConfig((cfg) => ({ ...cfg, accentColor: e.target.value }))
                      }
                      className="w-full h-8 rounded border border-zinc-200 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">
                      {isUr ? 'بیک گراؤنڈ گرڈ' : 'Studio Grid'}
                    </label>
                    <select
                      value={activeScene.sceneConfig.gridStyle}
                      onChange={(e) =>
                        updateActiveSceneConfig((cfg) => ({
                          ...cfg,
                          gridStyle: e.target.value as MinimalGridStyle,
                        }))
                      }
                      className="w-full px-2 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                    >
                      <option value="none">Clean Studio (None)</option>
                      <option value="square-grid">Graph Paper Grid</option>
                      <option value="plus-dot-grid">Plus & Dot Radial</option>
                      <option value="dashed-grid">Dashed Blueprint</option>
                      <option value="sun-rays">Sunlight Rays</option>
                      <option value="window-shadow">Window Shadow</option>
                    </select>
                  </div>
                  <div>
                    <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                      <span>{isUr ? 'گرڈ اوپیسٹی' : 'Grid Opacity'}</span>
                      <span>{Math.round(activeScene.sceneConfig.gridOpacity * 100)}%</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={activeScene.sceneConfig.gridOpacity}
                      onChange={(e) =>
                        updateActiveSceneConfig((cfg) => ({
                          ...cfg,
                          gridOpacity: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-zinc-900 mt-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-zinc-600 mb-1">
                      {isUr ? 'گرڈ کا رنگ' : 'Grid Color'}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={activeScene.sceneConfig.gridColor || '#18181B'}
                        onChange={(e) =>
                          updateActiveSceneConfig((cfg) => ({
                            ...cfg,
                            gridColor: e.target.value,
                          }))
                        }
                        className="w-8 h-7 rounded border border-zinc-200 cursor-pointer"
                      />
                      {activeScene.sceneConfig.gridColor && (
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveSceneConfig((cfg) => ({
                              ...cfg,
                              gridColor: undefined,
                            }))
                          }
                          className="text-[10px] font-semibold text-zinc-500 hover:text-zinc-900 underline"
                        >
                          Auto
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="flex justify-between text-[11px] text-zinc-600 mb-1 tabular-nums">
                      <span>{isUr ? 'گرڈ سائز' : 'Grid Spacing'}</span>
                      <span>{(activeScene.sceneConfig.gridScale ?? 1).toFixed(2)}x</span>
                    </label>
                    <input
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.05}
                      value={activeScene.sceneConfig.gridScale ?? 1}
                      onChange={(e) =>
                        updateActiveSceneConfig((cfg) => ({
                          ...cfg,
                          gridScale: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-zinc-900 mt-1"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeScene.sceneConfig.showDecor}
                    onChange={(e) =>
                      updateActiveSceneConfig((cfg) => ({ ...cfg, showDecor: e.target.checked }))
                    }
                    className="rounded accent-zinc-900"
                  />
                  {isUr ? 'تمام شیپس اور ڈاٹس دکھائیں' : 'Show Shapes, Dots & Graphic Layers'}
                </label>
              </div>

              <button
                type="button"
                onClick={() => applyFullTemplate(project.fullTemplateId)}
                className="w-full py-2 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-700 flex items-center justify-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {isUr ? 'مکمل ٹیمپلیٹ ڈیفالٹ بحال کریں' : 'Reset Full Template to Default'}
              </button>
            </div>
          )}
        </aside>

        {/* RIGHT STAGE: LIVE FULL-VIDEO CANVAS + TRANSPORT + MULTI-SCENE TIMELINE STRIP */}
        <main className="flex flex-col min-w-0 min-h-0 p-3 sm:p-5 gap-3 bg-zinc-100/70">
          {/* Status Toast */}
          {statusNote && (
            <div className="px-3.5 py-2 rounded-lg bg-zinc-950 text-white text-xs font-medium flex items-center justify-between shadow-sm">
              <span>{statusNote}</span>
              <button
                type="button"
                onClick={() => setStatusNote(null)}
                className="text-zinc-400 hover:text-white ml-2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Stage Header Info */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold text-zinc-900 truncate">
                {isUr ? activeFullDef.nameUr : activeFullDef.name}
              </span>
              <span className="text-zinc-400">·</span>
              <span className="text-zinc-600 font-medium truncate">
                {activeScene?.label}
              </span>
            </div>
            <div className="text-[11px] text-zinc-500">
              {isUr
                ? 'کینوس پر کسی بھی ٹیکسٹ، امیج، شیپ یا سنگل ڈاٹ کو کلک کر کے ڈریگ کریں · Arrow keys سے باریک سیٹ کریں'
                : 'Click & drag any text, photo, shape, or single dot · Arrow keys nudge · Del removes'}
            </div>
          </div>

          {/* Center Preview Canvas */}
          <div className="flex-1 flex items-center justify-center min-h-[300px]">
            <div
              className={`relative rounded-2xl overflow-hidden shadow-xl border border-zinc-200/90 bg-white ${stageAspectStyle}`}
              style={
                project.transparentBg
                  ? {
                      backgroundImage:
                        'linear-gradient(45deg,#e4e4e7 25%,transparent 25%),linear-gradient(-45deg,#e4e4e7 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e4e4e7 75%),linear-gradient(-45deg,transparent 75%,#e4e4e7 75%)',
                      backgroundSize: '18px 18px',
                      backgroundPosition: '0 0,0 9px,9px -9px,-9px 0',
                    }
                  : undefined
              }
            >
              <canvas
                ref={canvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                className="w-full h-full block cursor-move touch-none"
              />
            </div>
          </div>

          {/* Transport Bar + Full Video Scrubber */}
          <div className="bg-white border border-zinc-200 rounded-xl px-3.5 py-2.5 shadow-xs space-y-2.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!isPlaying && currentTime >= totalDuration - 0.05) {
                    setCurrentTime(0);
                    currentTimeRef.current = 0;
                  }
                  setIsPlaying((p) => !p);
                }}
                className="w-8 h-8 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white flex items-center justify-center shrink-0 transition"
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCurrentTime(0);
                  currentTimeRef.current = 0;
                  setIsPlaying(true);
                }}
                className="p-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 text-zinc-600 shrink-0"
                title={isUr ? 'شروع سے چلائیں' : 'Restart Full Video'}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <input
                type="range"
                min={0}
                max={totalDuration}
                step={0.05}
                value={clamp(currentTime, 0, totalDuration)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setIsPlaying(false);
                  setCurrentTime(val);
                  currentTimeRef.current = val;
                  const res = resolveMinimalSceneAtTime(project, val);
                  if (res.scene.id !== activeSceneId) {
                    setActiveSceneId(res.scene.id);
                  }
                }}
                className="flex-1 accent-zinc-950 cursor-pointer"
              />

              <span className="text-xs font-mono font-semibold text-zinc-700 tabular-nums whitespace-nowrap shrink-0">
                {formatTime(currentTime)} / {formatTime(totalDuration)}
              </span>

              <button
                type="button"
                onClick={() => setLoop((l) => !l)}
                className={`p-1.5 rounded-lg border shrink-0 transition ${
                  loop
                    ? 'border-zinc-900 bg-zinc-900 text-white'
                    : 'border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50'
                }`}
                title="Loop Full Video"
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* MULTI-SCENE TIMELINE STRIP */}
            <div className="pt-2 border-t border-zinc-100 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-zinc-600 tabular-nums">
                  <span className="text-zinc-900 font-bold">
                    {isUr ? 'ملٹی سین ٹائم لائن' : 'Multi-Scene Timeline'}
                  </span>
                  <span className="text-zinc-400">·</span>
                  <span>
                    {project.scenes.length} {isUr ? 'سینز' : 'scenes'} · {totalDuration.toFixed(1)}s
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setAddSceneModalOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-950 hover:bg-zinc-800 text-white text-[11px] font-semibold whitespace-nowrap shrink-0 transition"
                  >
                    <Plus className="w-3 h-3" />
                    {isUr ? 'سین ایڈ کریں' : 'Add Scene'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDuplicateActiveScene}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-[11px] font-semibold whitespace-nowrap shrink-0"
                    title={isUr ? 'موجودہ سین ڈپلیکیٹ کریں' : 'Duplicate Scene'}
                  >
                    <Copy className="w-3 h-3" />
                    {isUr ? 'کاپی' : 'Duplicate'}
                  </button>
                  <button
                    type="button"
                    disabled={activeSceneIndex === 0}
                    onClick={() => handleMoveActiveScene(-1)}
                    className="p-1 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-35 text-zinc-700"
                    title="Move Scene Left"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={activeSceneIndex >= project.scenes.length - 1}
                    onClick={() => handleMoveActiveScene(1)}
                    className="p-1 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-35 text-zinc-700"
                    title="Move Scene Right"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={project.scenes.length <= 1}
                    onClick={handleDeleteActiveScene}
                    className="p-1 rounded-md border border-zinc-200 bg-white hover:bg-red-50 hover:border-red-200 disabled:opacity-35 text-zinc-500 hover:text-red-600"
                    title="Delete Scene"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Scrollable Scene Blocks */}
              <div className="flex items-stretch gap-1.5 overflow-x-auto pb-1">
                {sceneRanges.map(({ scene, index, start, end }) => {
                  const isActive = scene.id === activeScene?.id;
                  const pctInScene =
                    currentTime >= start && currentTime <= end
                      ? clamp((currentTime - start) / Math.max(0.1, end - start), 0, 1) * 100
                      : currentTime > end
                        ? 100
                        : 0;
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => {
                        jumpToScene(scene.id, true);
                        setLeftTab('elements');
                      }}
                      className={`relative shrink-0 w-[134px] text-left rounded-lg border px-2.5 py-2 transition overflow-hidden ${
                        isActive
                          ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/20'
                          : 'border-zinc-200 bg-zinc-50/80 hover:border-zinc-400 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] tabular-nums">
                        <span
                          className={`font-bold ${isActive ? 'text-blue-700' : 'text-zinc-500'}`}
                        >
                          S{String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="text-zinc-500 font-medium">
                          {scene.duration.toFixed(1)}s
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-zinc-900 truncate mt-0.5">
                        {scene.label.replace(/^\d+\s*·\s*/, '')}
                      </div>
                      <div className="text-[9px] text-zinc-400 truncate mt-0.5 tabular-nums">
                        {formatTime(start)} · {scene.transitionIn}
                      </div>
                      {/* Subtle live progress underline */}
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-zinc-200/70">
                        <div
                          className={`h-full transition-all duration-75 ${
                            isActive ? 'bg-blue-600' : 'bg-zinc-400/70'
                          }`}
                          style={{ width: `${pctInScene}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {lastExport && (
              <div className="pt-1 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-500 tabular-nums">
                <span>
                  {isUr ? 'آخری ایکسپورٹ:' : 'Last export:'}{' '}
                  <strong className="text-zinc-800">{lastExport.filename}</strong> (
                  {formatBytes(lastExport.blob.size)} · {Math.round(lastExport.durationSec)}s)
                </span>
                <button
                  type="button"
                  onClick={() => downloadBlob(lastExport.blob, lastExport.filename)}
                  className="text-blue-600 font-semibold hover:underline"
                >
                  {isUr ? 'دوبارہ ڈاؤنلوڈ' : 'Download again'}
                </button>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* BROWSE ALL 20 FULL VIDEO TEMPLATES GALLERY MODAL */}
      {galleryOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setGalleryOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-zinc-200 shadow-2xl w-full max-w-6xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-zinc-950">
                  {isUr
                    ? `تمام ${MINIMAL_FULL_TEMPLATES.length} فل ویڈیو منیمل ٹیمپلیٹس (بشمول 9 سیم ٹو سیم ریفرنس)`
                    : `All ${MINIMAL_FULL_TEMPLATES.length} Full-Length Minimal Video Templates (incl. 9 Exact Ref)`}
                </h2>
                <p className="text-xs text-zinc-500">
                  {isUr
                    ? 'کوئی بھی ٹیمپلیٹ ریپیٹ نہیں — ہر سین اور ہر ایلیمنٹ 100% ایڈیٹیبل اور ریپلیس ایبل ہے۔'
                    : 'Zero repeated templates — every scene, transition, text, and visual element is 100% editable.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGalleryOpen(false)}
                className="p-2 rounded-lg hover:bg-zinc-100 text-zinc-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-zinc-100 flex flex-wrap items-center gap-2.5 bg-zinc-50">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isUr ? 'ٹیمپلیٹ سرچ کریں...' : 'Search by topic, style, or duration...'}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              {/* Duration & Ref Pack filter buttons in modal */}
              <div className="flex items-center gap-1 bg-zinc-200/70 p-1 rounded-lg">
                {(
                  [
                    ['all', `All (${MINIMAL_FULL_TEMPLATES.length})`],
                    ['ref-pack', isUr ? `ریفرنس (${countRefPack})` : `Exact Ref (${countRefPack})`],
                    ['30-45s', `30–45s (${count30to45})`],
                    ['55-60s', `55–60s (${count55to60})`],
                  ] as Array<['all' | 'ref-pack' | MinimalDurationBucket, string]>
                ).map(([bucket, label]) => (
                  <button
                    key={bucket}
                    type="button"
                    onClick={() => setDurationFilter(bucket)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap tabular-nums transition ${
                      durationFilter === bucket
                        ? 'bg-zinc-950 text-white'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {MINIMAL_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      categoryFilter === cat.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                    }`}
                  >
                    {isUr ? cat.labelUr : cat.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
                {filteredTemplates.map((tpl) => {
                  const active = project.fullTemplateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        applyFullTemplate(tpl.id);
                        setGalleryOpen(false);
                      }}
                      className={`text-left rounded-xl border overflow-hidden transition flex flex-col bg-white hover:shadow-md ${
                        active
                          ? 'border-blue-600 ring-2 ring-blue-600/25'
                          : 'border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      <div className="aspect-[9/16] w-full bg-zinc-100 overflow-hidden relative">
                        <MinimalFullTemplateThumb template={tpl} aspect="9:16" />
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-zinc-950/90 text-white text-[11px] font-bold tabular-nums">
                          {tpl.durationSec}s · {tpl.sceneCount} scenes
                        </span>
                      </div>
                      <div className="p-2.5">
                        <div className="text-xs font-bold text-zinc-900 leading-snug">
                          {isUr ? tpl.nameUr : tpl.name}
                        </div>
                        <div className="text-[11px] text-zinc-500 line-clamp-2 mt-0.5">
                          {isUr ? tpl.descriptionUr : tpl.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* "+ ADD SCENE" 30-LAYOUT PICKER MODAL */}
      {addSceneModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAddSceneModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-zinc-200 shadow-2xl w-full max-w-4xl max-h-[82vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-zinc-950">
                  {isUr ? 'ٹائم لائن میں نیا سین ایڈ کریں (30 منیمل لے آؤٹس)' : 'Add New Scene to Video Timeline (30 Minimal Layouts)'}
                </h2>
                <p className="text-xs text-zinc-500">
                  {isUr
                    ? 'کوئی بھی اسٹائل منتخب کریں — یہ موجودہ سین کے فوراً بعد ایڈ ہو جائے گا۔'
                    : 'Pick any modular minimal scene layout to insert right after your active scene.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddSceneModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-2.5 border-b border-zinc-100 bg-zinc-50">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={addSceneSearch}
                  onChange={(e) => setAddSceneSearch(e.target.value)}
                  placeholder={isUr ? 'لے آؤٹ سرچ کریں...' : 'Search 30 minimal scene layouts...'}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {filteredAddLayouts.map((layout) => (
                  <button
                    key={layout.id}
                    type="button"
                    onClick={() => handleAddSceneWithLayout(layout.id)}
                    className="text-left rounded-xl border border-zinc-200 hover:border-blue-500 hover:ring-2 hover:ring-blue-500/20 overflow-hidden bg-white transition flex flex-col"
                  >
                    <div className="aspect-[4/5] w-full bg-zinc-100 overflow-hidden">
                      <MinimalLayoutThumb layout={layout} />
                    </div>
                    <div className="p-2">
                      <div className="text-[11px] font-bold text-zinc-900 leading-tight line-clamp-2">
                        {isUr ? layout.nameUr : layout.name}
                      </div>
                      <div className="text-[10px] text-zinc-400 capitalize mt-0.5">
                        {layout.category}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
