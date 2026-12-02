import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, loadImageElement, processCartoonImage } from '../lib/bgRemover';
import { renderBRollFrame } from '../lib/brollEngine';
import { renderBRollSampleDataUrl } from '../lib/brollSamples';
import { renderFlowFrame } from '../lib/flowEngine';
import { FLOW_TEMPLATES } from '../lib/flowTemplates';
import { drawSampleRocket } from '../lib/sampleCartoons';
import { renderFramesScene } from '../lib/framesEngine';
import { renderCalendarFrame } from '../lib/calendarEngine';
import { renderChartFrame } from '../lib/chartsEngine';
import { renderMapNetworkFrame } from '../lib/mapNetworkEngine';
import { renderMotionIconFrame } from '../lib/motionIconsEngine';
import { renderSliceRiseFrame } from '../lib/sliceriseEngine';
import { getSliceSampleImage } from '../lib/sliceriseSamples';
import { renderText3DScene } from '../lib/text3dEngine';
import { renderText3DSampleDataUrl } from '../lib/text3dSamples';
import { BRollItem, DEFAULT_BROLL_CONFIG } from '../types/broll';
import { createDefaultCalendarConfig } from '../types/calendar';
import { createDefaultChartConfig } from '../types/charts';
import { createDefaultMapNetworkConfig } from '../types/mapnetwork';
import { createDefaultMotionIconConfig } from '../types/motionicons';
import { DEFAULT_FLOW_CONFIG } from '../types/flow';
import { DEFAULT_FRAMES_CONFIG, FRAME_TEMPLATES } from '../types/frames';
import { DEFAULT_SLICE_CONFIG } from '../types/slicerise';
import { createDefaultText3DLayer } from '../types/text3d';

/**
 * Live procedural visual preview for Tool Card 1: Bulk Multi-Color Background Remover.
 * Renders a crisp split transition from Chroma Green to transparent checkerboard PNG.
 */
export function BgRemoverCardPreview() {
  const [beforeUrl, setBeforeUrl] = useState<string>('');
  const [afterUrl, setAfterUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const build = async () => {
      const size = 440;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#16C458';
      ctx.fillRect(0, 0, size, size);
      ctx.save();
      ctx.scale(size / 720, size / 720);
      drawSampleRocket(ctx);
      ctx.restore();

      const orig = c.toDataURL('image/png');
      const img = await loadImageElement(orig);
      if (cancelled) return;

      const res = processCartoonImage(img, {
        ...DEFAULT_SETTINGS,
        colorPreset: 'green',
      });
      if (!cancelled) {
        setBeforeUrl(orig);
        setAfterUrl(res.canvas.toDataURL('image/png'));
      }
    };
    build();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative h-56 w-full checker-light overflow-hidden border-b border-slate-200">
      {afterUrl && (
        <img
          src={afterUrl}
          alt="Transparent cartoon cutout preview"
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain p-4"
        />
      )}
      {beforeUrl && (
        <div
          className="absolute inset-0 bg-[#16C458] overflow-hidden"
          style={{ clipPath: 'inset(0 52% 0 0)' }}
        >
          <img
            src={beforeUrl}
            alt="Original green background cartoon"
            draggable={false}
            className="w-full h-full object-contain p-4"
          />
        </div>
      )}
      <div className="absolute inset-y-0 left-[48%] w-0.5 bg-slate-900/75" />

      {/* Subtle color swatch row showing supported backdrop colors */}
      <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-white/95 border border-slate-200 rounded-md px-2 py-1" dir="ltr">
        <span className="w-2.5 h-2.5 rounded-full border border-slate-300 bg-white" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#16C458]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
      </div>
    </div>
  );
}

/**
 * Live procedural visual preview for Tool Card 2: B-Roll Highlight & Blotch Animator.
 * Renders the vintage map with an outlined translucent crimson province + amber & blue blotches
 * and a clean mini timeline bar at the bottom.
 */
export function BRollCardPreview() {
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const build = async () => {
      const mapUrl = renderBRollSampleDataUrl('vintage-map');
      const img = await loadImageElement(mapUrl);
      if (cancelled) return;

      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 428;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const demoItems: BRollItem[] = [
        {
          id: 'r1',
          type: 'region',
          label: 'Region 1',
          points: [
            { x: 0.43, y: 0.14 },
            { x: 0.64, y: 0.17 },
            { x: 0.65, y: 0.49 },
            { x: 0.42, y: 0.52 },
            { x: 0.45, y: 0.34 },
          ],
          color: '#EF4444',
          opacity: 0.42,
          strokeWidth: 4,
          showOutline: true,
          radius: 0.06,
          seed: 42,
          blendMode: 'multiply',
          startTime: 0,
          animDuration: 0.8,
          endTime: 8,
          visible: true,
        },
        {
          id: 'b1',
          type: 'blotch',
          label: 'Watercolor 1',
          points: [{ x: 0.24, y: 0.35 }],
          color: '#F59E0B',
          opacity: 0.62,
          strokeWidth: 4,
          showOutline: false,
          radius: 0.095,
          blotchVariant: 'watercolor',
          seed: 109,
          blendMode: 'multiply',
          startTime: 0.2,
          animDuration: 0.5,
          endTime: 8,
          visible: true,
        },
        {
          id: 'b2',
          type: 'blotch',
          label: 'Splatter 2',
          points: [{ x: 0.75, y: 0.61 }],
          color: '#2563EB',
          opacity: 0.58,
          strokeWidth: 4,
          showOutline: false,
          radius: 0.095,
          blotchVariant: 'splatter',
          seed: 317,
          blendMode: 'multiply',
          startTime: 0.4,
          animDuration: 0.5,
          endTime: 8,
          visible: true,
        },
        {
          id: 'b3',
          type: 'blotch',
          label: 'Ink Bleed 3',
          points: [{ x: 0.52, y: 0.74 }],
          color: '#EF4444',
          opacity: 0.56,
          strokeWidth: 4,
          showOutline: false,
          radius: 0.082,
          blotchVariant: 'bleed',
          seed: 882,
          blendMode: 'multiply',
          startTime: 0.6,
          animDuration: 0.5,
          endTime: 8,
          visible: true,
        },
      ];

      renderBRollFrame(
        ctx,
        canvas.width,
        canvas.height,
        img,
        demoItems,
        { ...DEFAULT_BROLL_CONFIG, kenBurns: false },
        3.5,
        { isRecording: true }
      );

      if (!cancelled) {
        setPreviewUrl(canvas.toDataURL('image/png'));
      }
    };
    build();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative h-56 w-full bg-slate-100 overflow-hidden border-b border-slate-200">
      {previewUrl && (
        <img
          src={previewUrl}
          alt="Map highlight region and color blotches B-roll preview"
          draggable={false}
          className="w-full h-full object-cover"
        />
      )}

      {/* Subtle mini timeline graphic strip at bottom edge */}
      <div
        className="absolute inset-x-3 bottom-3 bg-white/95 border border-slate-200 rounded-md px-2.5 py-1.5 flex items-center gap-2"
        dir="ltr"
      >
        <span className="text-[10px] font-mono tabular-nums text-slate-500 shrink-0">03.5s</span>
        <div className="flex-1 flex flex-col gap-1">
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full w-4/5 bg-red-500/75 rounded-full" />
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-1">
            <div className="h-full w-1/4 ml-[12%] bg-amber-500/80 rounded-full" />
            <div className="h-full w-1/3 bg-blue-600/80 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Live procedural visual preview for Tool Card 3: Animated Diagram & Lifecycle B-Roll Maker.
 * Renders the 4-step circular lifecycle diagram with curved arrows and center timeline text.
 */
export function FlowDiagramCardPreview() {
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    const tmpl = FLOW_TEMPLATES[0];
    const data = tmpl.build();
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 428;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    renderFlowFrame(
      ctx,
      canvas.width,
      canvas.height,
      data.frames,
      data.arrows,
      data.texts,
      { ...DEFAULT_FLOW_CONFIG, duration: tmpl.recommendedDuration },
      7.2,
      new Map(),
      { isRecording: true }
    );
    setPreviewUrl(canvas.toDataURL('image/png'));
  }, []);

  return (
    <div className="relative h-56 w-full bg-[#F8F7F2] overflow-hidden border-b border-slate-200">
      {previewUrl && (
        <img
          src={previewUrl}
          alt="Circular 4-frame lifecycle diagram B-roll preview"
          draggable={false}
          className="w-full h-full object-cover"
        />
      )}

      {/* Subtle mini multi-track timeline strip */}
      <div
        className="absolute inset-x-3 bottom-3 bg-white/95 border border-slate-200 rounded-md px-2.5 py-1.5 flex items-center gap-2"
        dir="ltr"
      >
        <span className="text-[10px] font-mono tabular-nums text-slate-500 shrink-0">07.2s</span>
        <div className="flex-1 flex flex-col gap-1">
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-1">
            <div className="h-full w-1/5 bg-emerald-500/80 rounded-full" />
            <div className="h-full w-1/5 bg-blue-600/80 rounded-full" />
            <div className="h-full w-1/5 bg-amber-500/80 rounded-full" />
            <div className="h-full w-1/5 bg-purple-600/80 rounded-full" />
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full w-3/5 ml-[15%] bg-indigo-500/75 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Live procedural visual preview for Tool Card 4: 3D Perspective & Road Text Studio.
 * Renders the winding alpine road with curved 3D extruded yellow text hugging the asphalt bend.
 */
export function Text3DCardPreview() {
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const build = async () => {
      if (typeof document !== 'undefined' && document.fonts) {
        try {
          await document.fonts.ready;
        } catch {
          // ignore
        }
      }
      const roadUrl = renderText3DSampleDataUrl('winding-road');
      const img = await loadImageElement(roadUrl);
      if (cancelled) return;

      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 428;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const layer = createDefaultText3DLayer('t3d-card-prev', 'road-curve', 8, 'NEXT TURN AHEAD');
      renderText3DScene(ctx, canvas.width, canvas.height, img, [layer], 3.0, 8, {
        isRecording: true,
      });

      if (!cancelled) {
        setPreviewUrl(canvas.toDataURL('image/png'));
      }
    };
    build();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative h-56 w-full bg-slate-900 overflow-hidden border-b border-slate-200">
      {previewUrl && (
        <img
          src={previewUrl}
          alt="Curved 3D perspective road text preview"
          draggable={false}
          className="w-full h-full object-cover"
        />
      )}

      {/* Subtle mini 3D style & angle readout strip */}
      <div
        className="absolute inset-x-3 bottom-3 bg-white/95 border border-slate-200 rounded-md px-2.5 py-1.5 flex items-center justify-between gap-2"
        dir="ltr"
      >
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FACC15] border border-black/15" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#22D3EE]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B6B]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#E2E8F0] border border-slate-300" />
        </div>
        <span className="text-[10px] font-mono tabular-nums text-slate-600">
          3D Pitch 62° · Curve +56 · PNG &amp; Video
        </span>
      </div>
    </div>
  );
}

/**
 * Live procedural visual preview for Tool Card 5: Animated Screen Frames Studio.
 * Renders floating animated dual-inset frames over a transparent checkerboard canvas.
 */
export function FramesCardPreview() {
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const render = () => {
      const tmpl = FRAME_TEMPLATES[3]; // Top & Bottom Editorial dual frames
      const frames = tmpl.build();
      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 428;
      const ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return;

      renderFramesScene(
        ctx,
        canvas.width,
        canvas.height,
        frames,
        { ...DEFAULT_FRAMES_CONFIG, bgMode: 'transparent' },
        3.6,
        new Map(),
        { isRecording: true }
      );
      if (!cancelled) {
        setPreviewUrl(canvas.toDataURL('image/png'));
      }
    };
    const t = setTimeout(render, 90);
    render();
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  return (
    <div className="relative h-56 w-full checker-light overflow-hidden border-b border-slate-200">
      {previewUrl && (
        <img
          src={previewUrl}
          alt="Animated transparent screen frames overlay preview"
          draggable={false}
          className="w-full h-full object-contain"
        />
      )}

      {/* Subtle mini transparency & slide-direction indicator strip */}
      <div
        className="absolute inset-x-3 bottom-3 bg-white/95 border border-slate-200 rounded-md px-2.5 py-1.5 flex items-center justify-between gap-2"
        dir="ltr"
      >
        <span className="text-[10px] font-mono tabular-nums text-slate-600">
          Alpha BG · Slide L/R/T/B · Zoom
        </span>
        <span className="text-[10px] font-mono tabular-nums text-blue-600 font-semibold">
          WebM / PNG
        </span>
      </div>
    </div>
  );
}

/**
 * Live procedural visual preview for Tool Card 6: Building & Object Slice-Rise Animator.
 * Renders the 25-floor Burj skyscraper mid-rise with sandy dust clouds & shockwave rings.
 */
export function SliceRiseCardPreview() {
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const render = () => {
      const tower = getSliceSampleImage('burj-tower');
      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 428;
      const ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return;

      renderSliceRiseFrame(
        ctx,
        canvas.width,
        canvas.height,
        tower,
        {
          ...DEFAULT_SLICE_CONFIG,
          sliceCount: 25,
          showCutGuides: false,
          bgMode: 'gradient',
          bgGradientId: 'dubai-sky',
        },
        1.95,
        { isRecording: true }
      );
      if (!cancelled) {
        setPreviewUrl(canvas.toDataURL('image/png'));
      }
    };
    const t = setTimeout(render, 100);
    render();
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  return (
    <div className="relative h-56 w-full bg-sky-100 overflow-hidden border-b border-slate-200">
      {previewUrl && (
        <img
          src={previewUrl}
          alt="25-floor sliced skyscraper rising with dust cloud effect preview"
          draggable={false}
          className="w-full h-full object-cover"
        />
      )}

      {/* Subtle mini slice & FX indicator strip */}
      <div
        className="absolute inset-x-3 bottom-3 bg-white/95 border border-slate-200 rounded-md px-2.5 py-1.5 flex items-center justify-between gap-2"
        dir="ltr"
      >
        <span className="text-[10px] font-mono tabular-nums text-slate-600">
          25 Floors · Dust + Smoke + Shake
        </span>
        <span className="text-[10px] font-mono tabular-nums text-blue-600 font-semibold">
          1080p
        </span>
      </div>
    </div>
  );
}

/**
 * Live procedural visual preview for Tool Card 7: Animated Graphs & Data Charts Studio.
 * Renders the rising 10,000 vs 90,000 bar chart with badges & live numbers.
 */
export function ChartsCardPreview() {
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const render = () => {
      const cfg = createDefaultChartConfig('16:9');
      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 428;
      const ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return;

      renderChartFrame(ctx, canvas.width, canvas.height, cfg, 4.2, { isRecording: true });
      if (!cancelled) {
        setPreviewUrl(canvas.toDataURL('image/png'));
      }
    };
    const t = setTimeout(render, 100);
    render();
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  return (
    <div className="relative h-56 w-full bg-slate-950 overflow-hidden border-b border-slate-200">
      {previewUrl && (
        <img
          src={previewUrl}
          alt="Animated 10,000 vs 90,000 rising bar graph with bar badges preview"
          draggable={false}
          className="w-full h-full object-cover"
        />
      )}

      {/* Subtle mini timeline readout strip */}
      <div
        className="absolute inset-x-3 bottom-3 bg-white/95 border border-slate-200 rounded-md px-2.5 py-1.5 flex items-center justify-between gap-2"
        dir="ltr"
      >
        <span className="text-[10px] font-mono tabular-nums text-slate-700">
          10,000 vs 90,000 · Bar / Race / Line / Donut
        </span>
        <span className="text-[10px] font-mono tabular-nums text-blue-600 font-semibold">
          16:9 · 9:16
        </span>
      </div>
    </div>
  );
}

/**
 * Live procedural visual preview for Tool Card 8: Animated Calendar & Date Reveal Studio.
 * Renders the full monthly calendar sheet with hand-drawn red marker circle locking onto a date.
 */
export function CalendarCardPreview() {
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const render = () => {
      const cfg = createDefaultCalendarConfig('16:9');
      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 428;
      const ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return;

      renderCalendarFrame(ctx, canvas.width, canvas.height, cfg, 2.4, { isRecording: true });
      if (!cancelled) {
        setPreviewUrl(canvas.toDataURL('image/png'));
      }
    };
    const t = setTimeout(render, 100);
    render();
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  return (
    <div className="relative h-56 w-full bg-[#F8FAFC] overflow-hidden border-b border-slate-200">
      {previewUrl && (
        <img
          src={previewUrl}
          alt="Animated monthly calendar with hand-drawn circle date reveal preview"
          draggable={false}
          className="w-full h-full object-cover"
        />
      )}

      {/* Subtle mini template count & styles readout strip */}
      <div
        className="absolute inset-x-3 bottom-3 bg-white/95 border border-slate-200 rounded-md px-2.5 py-1.5 flex items-center justify-between gap-2"
        dir="ltr"
      >
        <span className="text-[10px] font-mono tabular-nums text-slate-700">
          120 Templates · Circle / Roll / Flip / Full Grid
        </span>
        <span className="text-[10px] font-mono tabular-nums text-blue-600 font-semibold">
          16:9 · 9:16
        </span>
      </div>
    </div>
  );
}

/**
 * Live procedural visual preview for Tool Card 9: Map Locations & Branch Network B-Roll.
 * Renders the central Main HQ radiating animated curved route arrows to 5 city branches.
 */
export function MapNetworkCardPreview() {
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const render = () => {
      const cfg = createDefaultMapNetworkConfig('16:9');
      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 428;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      renderMapNetworkFrame(ctx, canvas.width, canvas.height, cfg, 4.8, { isRecording: true });
      if (!cancelled) {
        setPreviewUrl(canvas.toDataURL('image/png'));
      }
    };
    const t = setTimeout(render, 100);
    render();
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  return (
    <div className="relative h-56 w-full bg-slate-950 overflow-hidden border-b border-slate-200">
      {previewUrl && (
        <img
          src={previewUrl}
          alt="Animated map locations with Main HQ connected to regional branches preview"
          draggable={false}
          className="w-full h-full object-cover"
        />
      )}

      <div
        className="absolute inset-x-3 bottom-3 bg-white/95 border border-slate-200 rounded-md px-2.5 py-1.5 flex items-center justify-between gap-2"
        dir="ltr"
      >
        <span className="text-[10px] font-mono tabular-nums text-slate-700">
          Main HQ → Branches · 1-by-1 / All Together
        </span>
        <span className="text-[10px] font-mono tabular-nums text-blue-600 font-semibold">
          16:9 · 9:16
        </span>
      </div>
    </div>
  );
}

/**
 * Live procedural visual preview for Tool Card 10: 3D Motion Icons Studio (1,670+ Icons).
 * Composites 3 gleaming extruded 3D icons (Question Mark, Warning Triangle, Magnifying Zoom) over a sleek dark studio backdrop.
 */
export function MotionIconsCardPreview() {
  const [previewUrl, setPreviewUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const render = () => {
      const w = 760;
      const h = 428;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Dark studio gradient base
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 30, w * 0.5, h * 0.5, w * 0.65);
      bg.addColorStop(0, '#1E293B');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const renderMini = (
        overrides: Partial<ReturnType<typeof createDefaultMotionIconConfig>>,
        dx: number,
        dy: number,
        sampleT: number
      ) => {
        const sub = document.createElement('canvas');
        sub.width = 460;
        sub.height = 428;
        const sctx = sub.getContext('2d', { alpha: true });
        if (!sctx) return;
        const cfg = {
          ...createDefaultMotionIconConfig('16:9'),
          bgMode: 'transparent' as const,
          showLabel: false,
          scale: 1.02,
          ...overrides,
        };
        renderMotionIconFrame(sctx, sub.width, sub.height, cfg, sampleT, { isRecording: true });
        ctx.drawImage(sub, dx, dy);
      };

      // Left: 3D Cobalt Question Mark
      renderMini(
        {
          iconId: 'sig-question-bold',
          animation: 'pop-hover',
          material: 'glossy',
          plateShape: 'rounded-tile',
          primaryColor: '#2563EB',
          secondaryColor: '#7C3AED',
          tiltY: 22,
          tiltX: 12,
          showParticles: false,
          showRings: false,
          scale: 0.78,
        },
        -45,
        -12,
        1.2
      );

      // Right: 3D Magnifying Glass Zoom
      renderMini(
        {
          iconId: 'sig-zoom-magnifying',
          animation: 'magnify-scan',
          material: 'glass',
          plateShape: 'circle-coin',
          primaryColor: '#0EA5E9',
          secondaryColor: '#2563EB',
          tiltY: -22,
          tiltX: 10,
          showParticles: false,
          showRings: false,
          scale: 0.78,
        },
        345,
        -12,
        0.9
      );

      // Center Hero: 3D Warning Hazard Triangle
      renderMini(
        {
          iconId: 'sig-warning-triangle',
          animation: 'warning-shake',
          material: 'hazard',
          plateShape: 'warning-triangle',
          primaryColor: '#FACC15',
          secondaryColor: '#DC2626',
          tiltY: -14,
          tiltX: 10,
          scale: 1.0,
        },
        150,
        -16,
        1.15
      );

      if (!cancelled) {
        setPreviewUrl(canvas.toDataURL('image/png'));
      }
    };
    const t = setTimeout(render, 100);
    render();
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  return (
    <div className="relative h-56 w-full bg-slate-950 overflow-hidden border-b border-slate-200">
      {previewUrl && (
        <img
          src={previewUrl}
          alt="3D extruded Question Mark, Warning Triangle, and Magnifying Zoom animated icons preview"
          draggable={false}
          className="w-full h-full object-cover"
        />
      )}

      <div
        className="absolute inset-x-3 bottom-3 bg-white/95 border border-slate-200 rounded-md px-2.5 py-1.5 flex items-center justify-between gap-2"
        dir="ltr"
      >
        <span className="text-[10px] font-mono tabular-nums text-slate-700">
          1,673 Icons · 14 3D Motions · Alpha WebM
        </span>
        <span className="text-[10px] font-mono tabular-nums text-blue-600 font-semibold">
          3D Studio
        </span>
      </div>
    </div>
  );
}

/** Visual Card Preview for the Central Master Video Studio (All 10 Tools Linked) */
export function MasterStudioCardPreview() {
  return (
    <div
      className="relative h-56 lg:h-full min-h-[240px] w-full bg-slate-950 overflow-hidden p-4 flex flex-col justify-between gap-3"
      dir="ltr"
    >
      {/* Mini Composited Video Monitor */}
      <div className="relative flex-1 rounded-xl border border-slate-700/80 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 overflow-hidden p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span>1920×1080 · 30 FPS</span>
          <span className="text-emerald-400 font-semibold">ALPHA COMPOSITOR</span>
        </div>

        {/* Floating Transparent Tool Overlays Preview */}
        <div className="grid grid-cols-3 gap-2 items-center my-1">
          <div className="rounded-lg border border-blue-400/50 bg-blue-600/20 px-2.5 py-2 text-center">
            <div className="text-[10px] font-bold text-white">3D ICON</div>
            <div className="text-[9px] font-mono text-blue-200">ALPHA</div>
          </div>
          <div className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-2.5 py-2 text-center">
            <div className="text-[10px] font-bold text-white">CALENDAR</div>
            <div className="text-[9px] font-mono text-sky-200">120+ TEMPLATES</div>
          </div>
          <div className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-2 text-center">
            <div className="text-[10px] font-bold text-white">GRAPHS</div>
            <div className="text-[9px] font-mono text-emerald-200">LIVE DATA</div>
          </div>
        </div>

        <div className="text-[10px] font-mono text-slate-300 flex items-center justify-between">
          <span>Main Video + 11 Linked Tools</span>
          <span className="text-amber-300">00:04.2 / 00:15.0</span>
        </div>
      </div>

      {/* Mini Multi-Track Timeline */}
      <div className="space-y-1.5 relative">
        {/* Playhead needle */}
        <div className="absolute top-0 bottom-0 left-[44%] w-0.5 bg-red-500 z-10" />
        {/* V3 Overlay Track */}
        <div className="h-4 rounded bg-slate-900 border border-slate-800 relative overflow-hidden">
          <div className="absolute left-[14%] w-[26%] inset-y-0.5 rounded-xs bg-indigo-500 px-1.5 flex items-center text-[8px] font-mono font-bold text-white truncate">
            Laptop Open
          </div>
          <div className="absolute left-[46%] w-[24%] inset-y-0.5 rounded-xs bg-blue-600 px-1.5 flex items-center text-[8px] font-mono font-bold text-white truncate">
            3D Icon
          </div>
          <div className="absolute left-[74%] w-[22%] inset-y-0.5 rounded-xs bg-sky-500 px-1.5 flex items-center text-[8px] font-mono font-bold text-white truncate">
            Calendar
          </div>
        </div>
        {/* V1 Video Track */}
        <div className="h-4 rounded bg-slate-900 border border-slate-800 relative overflow-hidden">
          <div className="absolute left-0 w-[92%] inset-y-0.5 rounded-xs bg-slate-700 px-1.5 flex items-center text-[8px] font-mono text-slate-200">
            V1 · Main Video Footage.mp4
          </div>
        </div>
        {/* A1 Audio Waveform Track */}
        <div className="h-4 rounded bg-slate-900 border border-slate-800 relative overflow-hidden">
          <div className="absolute left-0 w-[96%] inset-y-0.5 rounded-xs bg-emerald-700/90 px-1.5 flex items-center text-[8px] font-mono text-emerald-100">
            A1 · Background_Music.mp3
          </div>
        </div>
      </div>
    </div>
  );
}

/** Card 11 Preview: 3D Opening Laptop + Book + Phone with Video Playing Inside */
export function ObjectRevealCardPreview() {
  return (
    <div
      className="relative h-48 w-full bg-slate-950 border-b border-slate-200 overflow-hidden flex items-center justify-center p-4"
      dir="ltr"
    >
      {/* Subtle studio radial backdrop */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(99, 102, 241, 0.24), rgba(2, 6, 23, 0.96) 72%)',
        }}
      />

      <svg
        viewBox="0 0 360 175"
        className="relative z-10 w-full h-full max-w-[330px]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="orLidMetal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="50%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <linearGradient id="orScreenVid" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="50%" stopColor="#312E81" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="orBookCov" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#991B1B" />
            <stop offset="100%" stopColor="#450A0A" />
          </linearGradient>
        </defs>

        {/* Left Mini Open Book */}
        <g transform="translate(20, 44)">
          <rect x="0" y="10" width="54" height="68" rx="4" fill="url(#orBookCov)" />
          <rect x="4" y="13" width="22" height="62" rx="2" fill="#FAF6EE" />
          <rect x="28" y="13" width="22" height="62" rx="2" fill="#EFF6FF" />
          <rect x="31" y="18" width="16" height="24" rx="2" fill="#3B82F6" />
          <line x1="27" y1="11" x2="27" y2="76" stroke="#1E293B" strokeWidth="1.5" />
          <text x="27" y="92" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="monospace">
            BOOK
          </text>
        </g>

        {/* Center Hero Opening 3D Laptop with Video Playing Inside */}
        <g transform="translate(94, 16)">
          {/* Floor shadow */}
          <ellipse cx="86" cy="134" rx="78" ry="10" fill="rgba(0,0,0,0.55)" />
          {/* Hinged Screen Bezel */}
          <rect x="18" y="8" width="136" height="86" rx="7" fill="#0F172A" stroke="#64748B" strokeWidth="1.5" />
          {/* Active Video Screen */}
          <rect x="24" y="14" width="124" height="72" rx="3" fill="url(#orScreenVid)" />
          {/* Animated Video Bars & Play Indicator inside Laptop Screen */}
          <rect x="34" y="54" width="14" height="24" rx="2" fill="#38BDF8" />
          <rect x="54" y="42" width="14" height="36" rx="2" fill="#6366F1" />
          <rect x="74" y="34" width="14" height="44" rx="2" fill="#38BDF8" />
          <rect x="94" y="48" width="14" height="30" rx="2" fill="#818CF8" />
          <rect x="114" y="28" width="14" height="50" rx="2" fill="#38BDF8" />
          <circle cx="86" cy="48" r="11" fill="rgba(255,255,255,0.22)" />
          <polygon points="83,43 92,48 83,53" fill="#FFFFFF" />
          {/* 3D Perspective Keyboard Deck */}
          <polygon points="18,95 154,95 170,126 2,126" fill="url(#orLidMetal)" />
          <polygon points="28,100 144,100 151,115 21,115" fill="#0F172A" opacity="0.82" />
          <polygon points="68,118 104,118 106,124 66,124" fill="#1E293B" opacity="0.45" />
          <rect x="2" y="126" width="168" height="4" rx="2" fill="#94A3B8" />
          <text x="86" y="147" textAnchor="middle" fill="#CBD5E1" fontSize="8.5" fontWeight="700" fontFamily="monospace">
            LAPTOP · VIDEO INSIDE
          </text>
        </g>

        {/* Right Mini Smartphone Turn-On */}
        <g transform="translate(284, 38)">
          <rect x="4" y="8" width="46" height="80" rx="9" fill="#0F172A" stroke="#64748B" strokeWidth="1.5" />
          <rect x="8" y="13" width="38" height="70" rx="6" fill="#1E3A8A" />
          <rect x="20" y="16" width="14" height="3.5" rx="1.75" fill="#020617" />
          <circle cx="27" cy="48" r="8" fill="rgba(56,189,248,0.35)" />
          <polygon points="25,44 31,48 25,52" fill="#FFFFFF" />
          <text x="27" y="101" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="monospace">
            MOBILE
          </text>
        </g>
      </svg>
    </div>
  );
}

/** Card 12 Preview: RaceStory Studio — Stickman Mountain Climb & 32 Animated Data Video Templates */
export function RaceStoryCardPreview() {
  return (
    <div
      className="relative h-48 w-full bg-slate-950 border-b border-slate-200 overflow-hidden flex items-center justify-center p-4"
      dir="ltr"
    >
      <svg viewBox="0 0 360 175" className="w-full h-full max-w-[340px]" aria-hidden="true">
        <defs>
          <linearGradient id="rsSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0B1528" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="360" height="175" rx="10" fill="url(#rsSky)" />
        {/* Mountain Peak */}
        <polygon points="180,26 62,154 180,154" fill="#334155" />
        <polygon points="180,26 298,154 180,154" fill="#1E293B" />
        <polygon points="180,26 146,64 166,58 180,68 196,57 214,64" fill="#F8FAFC" />
        {/* Summit Flag */}
        <line x1="180" y1="26" x2="180" y2="8" stroke="#E2E8F0" strokeWidth="2.5" />
        <polygon points="181,9 204,14 181,20" fill="#F59E0B" />
        {/* Climbing Stickman #1 Leader with Crown */}
        <g transform="translate(178, 66)">
          <polygon points="-7,-29 -5,-35 -2,-31 0,-37 2,-31 5,-35 7,-29" fill="#FACC15" />
          <circle cx="0" cy="-21" r="6" fill="#FFFFFF" stroke="#F43F5E" strokeWidth="2.2" />
          <line x1="0" y1="-15" x2="0" y2="-4" stroke="#F43F5E" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="0" y1="-12" x2="-9" y2="-22" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="0" y1="-12" x2="9" y2="-22" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="0" y1="-4" x2="-6" y2="7" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="0" y1="-4" x2="6" y2="7" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        {/* Stickman #2 Climbing Left */}
        <g transform="translate(132, 108)">
          <circle cx="0" cy="-21" r="5.5" fill="#FFFFFF" stroke="#3B82F6" strokeWidth="2" />
          <line x1="0" y1="-15" x2="0" y2="-4" stroke="#3B82F6" strokeWidth="4" strokeLinecap="round" />
          <line x1="0" y1="-12" x2="8" y2="-19" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="0" y1="-4" x2="-6" y2="6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="0" y1="-4" x2="5" y2="6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </g>
        {/* Stickman #3 Climbing Right */}
        <g transform="translate(226, 122)">
          <circle cx="0" cy="-21" r="5.5" fill="#FFFFFF" stroke="#10B981" strokeWidth="2" />
          <line x1="0" y1="-15" x2="0" y2="-4" stroke="#10B981" strokeWidth="4" strokeLinecap="round" />
          <line x1="0" y1="-12" x2="-8" y2="-18" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="0" y1="-4" x2="-5" y2="6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="0" y1="-4" x2="6" y2="6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </g>
        {/* Year HUD */}
        <text x="342" y="34" textAnchor="end" fill="#FFFFFF" fontSize="22" fontWeight="800" fontFamily="monospace">
          2020
        </text>
        <text x="18" y="28" fill="#94A3B8" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          32 TEMPLATES · STICKMEN
        </text>
        <text x="180" y="166" textAnchor="middle" fill="#CBD5E1" fontSize="9" fontWeight="700" fontFamily="monospace">
          MOUNTAIN · LADDER · TRACK · SKYLINE · SCOREBOARD
        </text>
      </svg>
    </div>
  );
}

/** Card 13 Preview: Keyframe Transitions & Video FX Studio (Zoom, Fade, Seamless, Linear Mask, Ghost) */
export function KeyframeFxCardPreview() {
  return (
    <div
      className="relative h-48 w-full bg-slate-950 border-b border-slate-200 overflow-hidden flex items-center justify-center p-4"
      dir="ltr"
    >
      <svg viewBox="0 0 360 175" className="w-full h-full max-w-[340px]" aria-hidden="true">
        <defs>
          <linearGradient id="kfClipA" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9D174D" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id="kfClipB" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0F766E" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="360" height="175" rx="10" fill="#090D16" />
        {/* Split Linear Mask Wipe Preview Frame */}
        <g transform="translate(36, 14)">
          <rect x="0" y="0" width="288" height="96" rx="8" fill="url(#kfClipA)" />
          <polygon points="0,0 185,0 115,96 0,96" fill="url(#kfClipB)" />
          <line x1="185" y1="0" x2="115" y2="96" stroke="#FACC15" strokeWidth="2.5" strokeDasharray="6 4" />
          <circle cx="150" cy="48" r="5" fill="#FACC15" />
          <text x="12" y="18" fill="#E2E8F0" fontSize="9" fontWeight="700" fontFamily="monospace">
            OVERLAY B · MASK
          </text>
          <text x="276" y="86" textAnchor="end" fill="#FEF08A" fontSize="9" fontWeight="700" fontFamily="monospace">
            MAIN CLIP A
          </text>
        </g>
        {/* Mini Keyframe Diamond Timeline */}
        <g transform="translate(36, 122)">
          <rect x="0" y="0" width="288" height="14" rx="4" fill="#1E293B" />
          <rect x="64" y="2" width="222" height="10" rx="3" fill="rgba(16,185,129,0.45)" />
          {/* Keyframe Diamonds */}
          {[28, 86, 144, 206, 260].map((kx) => (
            <polygon
              key={kx}
              points={`${kx},1 ${kx + 6},7 ${kx},13 ${kx - 6},7`}
              fill="#FACC15"
            />
          ))}
          <text x="144" y="34" textAnchor="middle" fill="#CBD5E1" fontSize="9" fontWeight="700" fontFamily="monospace">
            ZOOM · FADE · SEAMLESS · LINEAR MASK · GHOST
          </text>
        </g>
      </svg>
    </div>
  );
}

/** Card 14 Preview: Editable Buildings Studio (Company HQs, Apartments, Houses — Lights, Door, Name, Logo) */
export function BuildingStudioCardPreview() {
  return (
    <div
      className="relative h-48 w-full bg-slate-950 border-b border-slate-200 overflow-hidden flex items-center justify-center p-4"
      dir="ltr"
    >
      <svg viewBox="0 0 360 175" className="w-full h-full max-w-[340px]" aria-hidden="true">
        <defs>
          <linearGradient id="bldNight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#020617" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="360" height="175" rx="10" fill="url(#bldNight)" />
        {/* Moon & Stars */}
        <circle cx="308" cy="30" r="10" fill="#FEF08A" opacity="0.9" />
        <circle cx="48" cy="24" r="1.5" fill="#FFFFFF" opacity="0.7" />
        <circle cx="84" cy="40" r="1.2" fill="#FFFFFF" opacity="0.5" />
        <circle cx="268" cy="20" r="1.5" fill="#FFFFFF" opacity="0.7" />

        {/* Ground Sidewalk */}
        <rect x="0" y="148" width="360" height="27" fill="#0F172A" />
        <rect x="0" y="148" width="360" height="4" fill="#334155" />

        {/* Left Mini House */}
        <g transform="translate(26, 90)">
          <polygon points="-4,18 28,-2 60,18" fill="#7C2D12" />
          <rect x="2" y="18" width="52" height="40" rx="2" fill="#FEF3C7" />
          <rect x="9" y="25" width="12" height="12" rx="1.5" fill="#FDE047" />
          <rect x="35" y="25" width="12" height="12" rx="1.5" fill="#0F172A" />
          <rect x="22" y="40" width="12" height="18" fill="#78350F" />
        </g>

        {/* Center Hero Editable Company HQ Tower */}
        <g transform="translate(114, 24)">
          {/* Rooftop Company Sign */}
          <rect x="20" y="0" width="92" height="18" rx="4" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.8" />
          <text x="66" y="12" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
            APEX TECH
          </text>
          {/* Building Body */}
          <rect x="10" y="22" width="112" height="102" rx="3" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="1.5" />
          {/* Lit & Unlit Interactive Windows Grid */}
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const lit = (r + c) % 3 !== 0;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={20 + c * 24}
                  y={30 + r * 16}
                  width="18"
                  height="11"
                  rx="1.5"
                  fill={lit ? '#FDE047' : '#0F172A'}
                  stroke="#38BDF8"
                  strokeWidth="0.7"
                />
              );
            })
          )}
          {/* Open Glowing Entrance Door */}
          <rect x="48" y="96" width="36" height="28" fill="#FDE047" stroke="#38BDF8" strokeWidth="1.5" />
          <rect x="48" y="96" width="7" height="28" fill="#1E40AF" opacity="0.85" />
          <rect x="77" y="96" width="7" height="28" fill="#1E40AF" opacity="0.85" />
          <polygon points="48,124 84,124 94,132 38,132" fill="#FDE047" opacity="0.28" />
        </g>

        {/* Right Mini Apartment Block */}
        <g transform="translate(264, 58)">
          <rect x="0" y="0" width="62" height="90" rx="2" fill="#9A3412" stroke="#E2E8F0" strokeWidth="1.2" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={7 + c * 17}
                y={8 + r * 16}
                width="13"
                height="10"
                rx="1"
                fill={(r * 3 + c) % 2 === 0 ? '#FDE047' : '#0F172A'}
              />
            ))
          )}
          <rect x="23" y="72" width="16" height="18" fill="#1E293B" />
        </g>

        <text x="180" y="166" textAnchor="middle" fill="#CBD5E1" fontSize="8.8" fontWeight="700" fontFamily="monospace">
          12 BUILDINGS · CLICK LIGHTS &amp; DOOR · NAME + LOGO · PNG &amp; TIMELINE
        </text>
      </svg>
    </div>
  );
}

/** Card 15 Preview: Text-Through Zoom Reveal Studio (2023 -> Image & Image -> 2023) */
export function TextMaskCardPreview() {
  return (
    <div
      className="relative h-48 w-full bg-slate-950 border-b border-slate-200 overflow-hidden flex items-center justify-center p-4"
      dir="ltr"
    >
      <svg viewBox="0 0 360 175" className="w-full h-full max-w-[340px]" aria-hidden="true">
        <defs>
          <linearGradient id="tmSunset" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="45%" stopColor="#EA580C" />
            <stop offset="85%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#FEF08A" />
          </linearGradient>
          <clipPath id="tmTextClip">
            <text
              x="180"
              y="108"
              textAnchor="middle"
              fontSize="84"
              fontWeight="900"
              fontFamily="Impact, Arial Black, sans-serif"
              letterSpacing="4"
            >
              2023
            </text>
          </clipPath>
        </defs>
        <rect x="0" y="0" width="360" height="175" rx="10" fill="#05070E" />
        {/* Radiating zoom speed lines from behind 2023 */}
        <g stroke="#38BDF8" strokeOpacity="0.24" strokeWidth="1.2">
          <line x1="180" y1="84" x2="18" y2="16" />
          <line x1="180" y1="84" x2="342" y2="16" />
          <line x1="180" y1="84" x2="18" y2="154" />
          <line x1="180" y1="84" x2="342" y2="154" />
          <line x1="180" y1="84" x2="180" y2="8" />
        </g>
        {/* Image Scene Clipped Directly Inside 2023 Text */}
        <g clipPath="url(#tmTextClip)">
          <rect x="0" y="0" width="360" height="175" fill="url(#tmSunset)" />
          <circle cx="192" cy="70" r="26" fill="#FEF9C3" opacity="0.95" />
          <polygon points="35,126 112,68 182,126" fill="#3B1D5A" />
          <polygon points="120,126 218,56 320,126" fill="#1E1B4B" />
          <polygon points="210,126 286,74 352,126" fill="#0F172A" />
        </g>
        {/* Crisp White Outline on 2023 */}
        <text
          x="180"
          y="108"
          textAnchor="middle"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          fontSize="84"
          fontWeight="900"
          fontFamily="Impact, Arial Black, sans-serif"
          letterSpacing="4"
        >
          2023
        </text>
        {/* Crosshair Zoom Focus on '0' */}
        <circle cx="152" cy="78" r="7" fill="none" stroke="#38BDF8" strokeWidth="1.5" />
        <line x1="141" y1="78" x2="163" y2="78" stroke="#38BDF8" strokeWidth="1.3" />
        <line x1="152" y1="67" x2="152" y2="89" stroke="#38BDF8" strokeWidth="1.3" />
        {/* Subtitle */}
        <text x="180" y="136" textAnchor="middle" fill="#E2E8F0" fontSize="8.5" fontWeight="700" letterSpacing="2.6" fontFamily="sans-serif">
          TEXT OUT · TEXT IN · ROUND-TRIP
        </text>
        <text x="180" y="164" textAnchor="middle" fill="#94A3B8" fontSize="8.5" fontWeight="700" fontFamily="monospace">
          TEXT → FULL IMAGE · IMAGE → TEXT · MASTER LINKED
        </text>
      </svg>
    </div>
  );
}

/** Card 16 Preview: Auto Audio Ducking Studio (Voice + Background Music + Smooth Duck Curve) */
export function AudioDuckingCardPreview() {
  const voiceBars = [
    4, 5, 16, 26, 22, 30, 20, 28, 24, 15, 5, 4, 4, 5, 18, 28, 32, 24, 29, 19, 14, 5, 4, 5, 22, 30,
    26, 18, 12, 5, 4, 4,
  ];
  const musicDuck = [
    1, 1, 0.35, 0.25, 0.25, 0.25, 0.25, 0.25, 0.28, 0.35, 0.72, 0.95, 1, 0.9, 0.35, 0.24, 0.24,
    0.24, 0.24, 0.28, 0.36, 0.78, 0.98, 0.85, 0.32, 0.25, 0.25, 0.28, 0.42, 0.82, 1, 1,
  ];

  const curvePts = musicDuck
    .map((g, i) => {
      const x = 22 + (i / (musicDuck.length - 1)) * 316;
      const y = 96 + (1 - g) * 42;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div
      className="relative h-48 w-full bg-[#0B1120] border-b border-slate-200 overflow-hidden flex items-center justify-center p-4"
      dir="ltr"
    >
      <svg viewBox="0 0 360 175" className="w-full h-full max-w-[340px]" aria-hidden="true">
        <rect x="0" y="0" width="360" height="175" rx="10" fill="#0B1120" />
        {/* Top Lane: Original Voice */}
        <rect x="14" y="14" width="332" height="62" rx="8" fill="#111A2E" stroke="#1E293B" />
        <text x="22" y="27" fill="#60A5FA" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          ORIGINAL VOICE
        </text>
        {voiceBars.map((h, i) => {
          const x = 22 + i * 10;
          const active = h > 10;
          return (
            <rect
              key={`v-${i}`}
              x={x}
              y={50 - h * 0.58}
              width="6"
              height={h * 1.16}
              rx="2"
              fill={active ? '#60A5FA' : '#334155'}
            />
          );
        })}

        {/* Bottom Lane: Background Music + Ducking Automation Curve */}
        <rect x="14" y="84" width="332" height="68" rx="8" fill="#111A2E" stroke="#1E293B" />
        <text x="22" y="96" fill="#34D399" fontSize="8" fontWeight="700" fontFamily="sans-serif">
          AUTO-DUCKED MUSIC
        </text>
        <text x="338" y="96" textAnchor="end" fill="#FBBF24" fontSize="8" fontWeight="700" fontFamily="monospace">
          -14 dB
        </text>
        {musicDuck.map((g, i) => {
          const x = 22 + i * 10;
          const rawH = 22 + ((i * 7) % 11);
          const duckH = rawH * g;
          return (
            <g key={`m-${i}`}>
              <rect
                x={x}
                y={124 - rawH * 0.65}
                width="6"
                height={rawH * 1.3}
                rx="2"
                fill="#10B981"
                opacity="0.16"
              />
              <rect
                x={x}
                y={124 - duckH * 0.65}
                width="6"
                height={duckH * 1.3}
                rx="2"
                fill="#10B981"
              />
            </g>
          );
        })}

        {/* Smooth Amber Ducking Gain Curve */}
        <polyline
          points={curvePts}
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Playhead */}
        <line x1="168" y1="12" x2="168" y2="154" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.85" />
        <polygon points="163,12 173,12 168,18" fill="#3B82F6" />

        <text x="180" y="167" textAnchor="middle" fill="#94A3B8" fontSize="8" fontWeight="700" fontFamily="monospace">
          8 DUCKING TEMPLATES · VOICE + MUSIC · MASTER AUDIO
        </text>
      </svg>
    </div>
  );
}

/** Card 17 Preview: Blurred Video Background + Stepped Review Comments with Blurred DPs & Blurred Names */
export function ReviewCommentsCardPreview() {
  return (
    <div
      className="relative h-48 w-full bg-[#0B1120] border-b border-slate-200 overflow-hidden flex items-center justify-center p-4"
      dir="ltr"
    >
      <svg viewBox="0 0 360 175" className="w-full h-full max-w-[340px]" aria-hidden="true">
        <defs>
          <linearGradient id="rcBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="50%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#7C2D12" />
          </linearGradient>
          <filter id="rcPrivacyBlur" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.6" />
          </filter>
          <filter id="rcSoftOrb" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
        </defs>

        {/* Blurred Video Backdrop */}
        <rect x="0" y="0" width="360" height="175" rx="10" fill="url(#rcBgGrad)" />
        <circle cx="85" cy="52" r="46" fill="#38BDF8" opacity="0.28" filter="url(#rcSoftOrb)" />
        <circle cx="280" cy="118" r="52" fill="#F59E0B" opacity="0.24" filter="url(#rcSoftOrb)" />
        <rect x="0" y="0" width="360" height="175" rx="10" fill="rgba(4,8,18,0.42)" />

        {/* Stepped Card 1 (Older, stepped upward) */}
        <g transform="translate(52, 16)" opacity="0.62">
          <rect x="0" y="0" width="256" height="40" rx="8" fill="#181B24" stroke="rgba(255,255,255,0.16)" />
          <circle cx="20" cy="20" r="10" fill="#EC4899" filter="url(#rcPrivacyBlur)" />
          <rect x="38" y="9" width="58" height="7" rx="3" fill="#CBD5E1" filter="url(#rcPrivacyBlur)" />
          <text x="104" y="15" fill="#94A3B8" fontSize="7" fontFamily="sans-serif">
            · 1 day ago
          </text>
          <text x="38" y="29" fill="#E2E8F0" fontSize="8.5" fontFamily="sans-serif">
            Super skeptical at first, now completely blown away!
          </text>
        </g>

        {/* Stepped Card 2 (Middle step) */}
        <g transform="translate(46, 60)" opacity="0.84">
          <rect x="0" y="0" width="268" height="42" rx="8" fill="#181C26" stroke="rgba(255,255,255,0.22)" />
          <circle cx="21" cy="21" r="10.5" fill="#10B981" filter="url(#rcPrivacyBlur)" />
          <rect x="40" y="10" width="64" height="7" rx="3" fill="#CBD5E1" filter="url(#rcPrivacyBlur)" />
          <text x="112" y="16" fill="#94A3B8" fontSize="7" fontFamily="sans-serif">
            · 6 hours ago
          </text>
          <text x="40" y="30" fill="#F8FAFC" fontSize="8.5" fontFamily="sans-serif">
            Best honest breakdown I have watched all year.
          </text>
        </g>

        {/* Stepped Card 3 (Active Spotlight Bottom Card stepping UP) */}
        <g transform="translate(36, 106)">
          <rect x="0" y="0" width="288" height="48" rx="9" fill="#1E2433" stroke="#60A5FA" strokeWidth="1.5" />
          <circle cx="23" cy="23" r="11.5" fill="#3B82F6" filter="url(#rcPrivacyBlur)" />
          <rect x="44" y="10" width="68" height="7.5" rx="3" fill="#E2E8F0" filter="url(#rcPrivacyBlur)" />
          <text x="120" y="16" fill="#94A3B8" fontSize="7" fontFamily="sans-serif">
            · 1 hour ago
          </text>
          <text x="276" y="16" textAnchor="end" fill="#FBBF24" fontSize="8.5" fontFamily="sans-serif">
            ★★★★★
          </text>
          <text x="44" y="31" fill="#FFFFFF" fontSize="9" fontWeight="600" fontFamily="sans-serif">
            Everyone in the comments is saying the exact same thing!
          </text>
          <text x="44" y="42" fill="#94A3B8" fontSize="7" fontFamily="monospace">
            👍 2.4K   💬 38 replies
          </text>
        </g>

        {/* Upward step indicator arrow on right margin */}
        <path d="M338 134 L338 42 M333 48 L338 40 L343 48" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />

        <text x="180" y="168" textAnchor="middle" fill="#94A3B8" fontSize="7.8" fontWeight="700" fontFamily="monospace">
          BLURRED VIDEO · STEP-BY-STEP REVIEWS · BLURRED DP & NAME
        </text>
      </svg>
    </div>
  );
}

/** Card 18 Preview: Newspaper Sequential Multi-Color Highlights & Smooth Camera Zoom Path (#1 -> #2 -> #3) */
export function DocHighlightCardPreview() {
  return (
    <div
      className="relative h-48 w-full bg-[#13110E] border-b border-slate-200 overflow-hidden flex items-center justify-center p-4"
      dir="ltr"
    >
      <svg viewBox="0 0 360 175" className="w-full h-full max-w-[340px]" aria-hidden="true">
        <defs>
          <radialGradient id="dhDesk" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#26211B" />
            <stop offset="100%" stopColor="#0C0A09" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="360" height="175" rx="10" fill="url(#dhDesk)" />

        {/* Tilted Editorial Newspaper Sheet */}
        <g transform="translate(36, 12)">
          <rect x="3" y="4" width="288" height="138" rx="4" fill="rgba(0,0,0,0.45)" />
          <rect x="0" y="0" width="288" height="138" rx="4" fill="#F5EFE2" stroke="#D6CCB8" strokeWidth="1" />

          {/* Newspaper Masthead */}
          <text x="144" y="18" textAnchor="middle" fill="#1C1917" fontSize="11" fontWeight="900" fontFamily="Georgia, serif">
            THE GLOBAL CHRONICLE
          </text>
          <line x1="16" y1="23" x2="272" y2="23" stroke="#29231D" strokeWidth="1.2" />
          <line x1="16" y1="26" x2="272" y2="26" stroke="#29231D" strokeWidth="0.6" />

          {/* Left Column Lines */}
          {/* Line 1 Highlighted Yellow (#1) */}
          <rect x="18" y="34" width="118" height="11" rx="2" fill="#FACC15" opacity="0.72" />
          <rect x="20" y="37" width="110" height="3.5" rx="1" fill="#1C1917" />
          <rect x="20" y="51" width="106" height="3" rx="1" fill="#78716C" />
          <rect x="20" y="60" width="114" height="3" rx="1" fill="#78716C" />
          <rect x="20" y="69" width="98" height="3" rx="1" fill="#78716C" />
          {/* Line 7 Underlined Crimson Red (#2) */}
          <rect x="20" y="80" width="112" height="3.5" rx="1" fill="#1C1917" />
          <path d="M19 87 Q76 89 133 86.5" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" fill="none" />
          <rect x="20" y="96" width="104" height="3" rx="1" fill="#78716C" />
          <rect x="20" y="106" width="110" height="3" rx="1" fill="#78716C" />
          <rect x="20" y="116" width="94" height="3" rx="1" fill="#78716C" />

          {/* Column Divider */}
          <line x1="146" y1="33" x2="146" y2="128" stroke="#A8A29E" strokeWidth="0.8" />

          {/* Right Column Lines */}
          <rect x="156" y="37" width="110" height="3" rx="1" fill="#78716C" />
          <rect x="156" y="47" width="102" height="3" rx="1" fill="#78716C" />
          <rect x="156" y="57" width="112" height="3" rx="1" fill="#78716C" />
          <rect x="156" y="67" width="96" height="3" rx="1" fill="#78716C" />
          <rect x="156" y="77" width="108" height="3" rx="1" fill="#78716C" />
          <rect x="156" y="87" width="100" height="3" rx="1" fill="#78716C" />
          {/* Line 10 Highlighted Sky Cyan (#3) with Active Zoom Corner Frame */}
          <rect x="154" y="99" width="116" height="12" rx="2" fill="#38BDF8" opacity="0.65" />
          <rect x="156" y="103" width="110" height="3.5" rx="1" fill="#0F172A" />
          <rect x="156" y="118" width="98" height="3" rx="1" fill="#78716C" />

          {/* Dotted Smooth Camera Glide Path #1 -> #2 -> #3 */}
          <path
            d="M76 40 C66 60, 68 72, 76 82 C112 84, 152 98, 212 105"
            fill="none"
            stroke="#2563EB"
            strokeWidth="2"
            strokeDasharray="5 4"
          />

          {/* Sequence Number Badges */}
          <g transform="translate(18, 34)">
            <circle cx="0" cy="0" r="8" fill="#0F172A" stroke="#FACC15" strokeWidth="2" />
            <text x="0" y="3" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">1</text>
          </g>
          <g transform="translate(18, 82)">
            <circle cx="0" cy="0" r="8" fill="#0F172A" stroke="#EF4444" strokeWidth="2" />
            <text x="0" y="3" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">2</text>
          </g>
          <g transform="translate(154, 104)">
            <circle cx="0" cy="0" r="8" fill="#2563EB" stroke="#38BDF8" strokeWidth="2" />
            <text x="0" y="3" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">3</text>
          </g>

          {/* Zoom Camera Reticle Corners around #3 */}
          <path
            d="M148 93 L156 93 M148 93 L148 100 M276 93 L268 93 M276 93 L276 100 M148 117 L156 117 M148 117 L148 110 M276 117 L268 117 M276 117 L276 110"
            stroke="#2563EB"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>

        <text x="180" y="166" textAnchor="middle" fill="#D6D3D1" fontSize="7.8" fontWeight="700" fontFamily="monospace">
          MULTI-COLOR HIGHLIGHTS · SEQUENCE #1 → #10 · SMOOTH ZOOM
        </text>
      </svg>
    </div>
  );
}

/** Card 19 Preview: Split Color -> Black, White & Gray Video & Image Converter */
export function BwConverterCardPreview() {
  return (
    <div
      className="relative h-48 w-full bg-[#09090B] border-b border-slate-200 overflow-hidden flex items-center justify-center p-4"
      dir="ltr"
    >
      <svg viewBox="0 0 360 175" className="w-full h-full max-w-[340px]" aria-hidden="true">
        <defs>
          <linearGradient id="bwOrigSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="55%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
          <linearGradient id="bwMonoSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#262626" />
            <stop offset="55%" stopColor="#737373" />
            <stop offset="100%" stopColor="#E5E5E5" />
          </linearGradient>
          <clipPath id="bwLeftClip">
            <rect x="16" y="14" width="164" height="134" rx="8" />
          </clipPath>
          <clipPath id="bwRightClip">
            <rect x="180" y="14" width="164" height="134" rx="8" />
          </clipPath>
        </defs>

        {/* Left Half: Original Color Scene */}
        <g clipPath="url(#bwLeftClip)">
          <rect x="16" y="14" width="328" height="134" fill="url(#bwOrigSky)" />
          <circle cx="152" cy="64" r="24" fill="#FEF08A" />
          <polygon points="16,120 82,58 148,120" fill="#4338CA" />
          <polygon points="96,120 164,68 232,120" fill="#0F766E" />
          <rect x="16" y="114" width="328" height="34" fill="#0369A1" />
          <rect x="122" y="124" width="52" height="4" rx="2" fill="#FDE047" />
        </g>

        {/* Right Half: Black, White & Gray Converted Scene */}
        <g clipPath="url(#bwRightClip)">
          <rect x="16" y="14" width="328" height="134" fill="url(#bwMonoSky)" />
          <circle cx="152" cy="64" r="24" fill="#FFFFFF" />
          <polygon points="96,120 164,68 232,120" fill="#525252" />
          <polygon points="196,120 272,54 344,120" fill="#171717" />
          <rect x="16" y="114" width="328" height="34" fill="#3F3F46" />
          <rect x="210" y="124" width="76" height="4" rx="2" fill="#E4E4E7" />
          {/* 3-Tone Swatch Strip: Black / Gray / White */}
          <rect x="278" y="24" width="16" height="12" rx="2" fill="#000000" stroke="#71717A" strokeWidth="0.7" />
          <rect x="298" y="24" width="16" height="12" rx="2" fill="#808080" stroke="#71717A" strokeWidth="0.7" />
          <rect x="318" y="24" width="16" height="12" rx="2" fill="#FFFFFF" stroke="#71717A" strokeWidth="0.7" />
        </g>

        {/* Frame border */}
        <rect x="16" y="14" width="328" height="134" rx="8" fill="none" stroke="#3F3F46" strokeWidth="1.2" />

        {/* Center Interactive Split Line + Handle */}
        <line x1="180" y1="14" x2="180" y2="148" stroke="#FFFFFF" strokeWidth="2.2" />
        <circle cx="180" cy="81" r="11" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.5" />
        <path d="M175 81 L178 78 M175 81 L178 84 M185 81 L182 78 M185 81 L182 84" stroke="#18181B" strokeWidth="1.6" strokeLinecap="round" />

        {/* Labels */}
        <rect x="24" y="22" width="52" height="15" rx="3" fill="rgba(0,0,0,0.68)" />
        <text x="50" y="32" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
          COLOR
        </text>
        <rect x="188" y="22" width="72" height="15" rx="3" fill="rgba(0,0,0,0.72)" />
        <text x="224" y="32" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
          B · W · GRAY
        </text>

        <text x="180" y="166" textAnchor="middle" fill="#D4D4D8" fontSize="7.8" fontWeight="700" fontFamily="monospace">
          VIDEO & IMAGE · BLACK, WHITE & GRAY · 8 MONOCHROME STYLES
        </text>
      </svg>
    </div>
  );
}

/** Card 20 Preview: Minimal Editing Style Templates (30 Unique Editable Templates) */
export function MinimalTemplatesCardPreview() {
  return (
    <div
      className="relative h-48 w-full bg-[#F4F4F5] border-b border-slate-200 overflow-hidden flex items-center justify-center p-4"
      dir="ltr"
    >
      <svg viewBox="0 0 360 175" className="w-full h-full max-w-[340px]" aria-hidden="true">
        <rect x="0" y="0" width="360" height="175" rx="10" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="1" />
        {[40, 80, 120, 160, 200, 240, 280, 320].map((gx) => (
          <line key={gx} x1={gx} y1="10" x2={gx} y2="152" stroke="#E4E4E7" strokeWidth="0.8" strokeDasharray="3 3" />
        ))}
        {[35, 70, 105, 140].map((gy) => (
          <line key={gy} x1="12" y1={gy} x2="348" y2={gy} stroke="#E4E4E7" strokeWidth="0.8" strokeDasharray="3 3" />
        ))}

        {/* Card 1 (Left): Orbital Ring Minimal Editorial */}
        <g transform="translate(18, 18)">
          <rect x="0" y="0" width="96" height="126" rx="8" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="1" />
          <circle cx="48" cy="64" r="28" fill="none" stroke="#18181B" strokeWidth="1.2" />
          <circle cx="48" cy="64" r="32" fill="none" stroke="#71717A" strokeWidth="0.9" strokeDasharray="2 3" />
          <rect x="38" y="47" width="20" height="32" rx="3" fill="#27272A" />
          <rect x="36" y="44" width="24" height="5" rx="2" fill="#09090B" />
          <text x="48" y="24" textAnchor="middle" fill="#18181B" fontSize="8.5" fontStyle="italic" fontFamily="Georgia, serif">
            Always
          </text>
          <text x="48" y="34" textAnchor="middle" fill="#09090B" fontSize="8" fontWeight="800" fontFamily="sans-serif">
            remember
          </text>
          <text x="48" y="114" textAnchor="middle" fill="#18181B" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">
            secret
          </text>
        </g>

        {/* Card 2 (Center Hero): Magnifying Focus + Dark Spotlight */}
        <g transform="translate(128, 12)">
          <rect x="0" y="0" width="104" height="136" rx="9" fill="#111113" stroke="#27272A" strokeWidth="1.2" />
          <polygon points="34,0 70,0 96,136 8,136" fill="rgba(255,255,255,0.14)" />
          <text x="52" y="42" textAnchor="middle" fill="#D4D4D8" fontSize="18" fontStyle="italic" fontFamily="Georgia, serif">
            minimal
          </text>
          <circle cx="52" cy="82" r="22" fill="rgba(255,255,255,0.08)" stroke="#E4E4E7" strokeWidth="2.2" />
          <line x1="68" y1="98" x2="86" y2="116" stroke="#E4E4E7" strokeWidth="4" strokeLinecap="round" />
          <text x="52" y="85" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" fontFamily="sans-serif">
            EDIT
          </text>
          <rect x="16" y="118" width="72" height="10" rx="2" fill="none" stroke="#EF4444" strokeWidth="1" strokeDasharray="3 2" />
          <circle cx="16" cy="118" r="2" fill="#EF4444" />
          <circle cx="88" cy="118" r="2" fill="#EF4444" />
          <circle cx="16" cy="128" r="2" fill="#EF4444" />
          <circle cx="88" cy="128" r="2" fill="#EF4444" />
        </g>

        {/* Card 3 (Right): Neon Ripped Paper + $400M */}
        <g transform="translate(246, 18)">
          <rect x="0" y="0" width="96" height="126" rx="8" fill="#E5FB12" stroke="#D4D4D8" strokeWidth="1" />
          <polygon points="0,48 16,44 32,50 48,45 64,51 80,45 96,49 96,82 80,78 64,84 48,79 32,84 16,78 0,82" fill="#27272A" />
          <text x="48" y="69" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="Georgia, serif">
            BANK
          </text>
          <text x="48" y="27" textAnchor="middle" fill="#09090B" fontSize="9" fontWeight="800" fontFamily="sans-serif">
            $400M
          </text>
          <rect x="18" y="98" width="60" height="14" rx="2" fill="#FFFFFF" stroke="#18181B" strokeWidth="0.9" strokeDasharray="2 2" />
          <text x="48" y="108" textAnchor="middle" fill="#18181B" fontSize="6.5" fontWeight="700" fontFamily="monospace">
            UPLOAD PNG
          </text>
        </g>

        <text x="180" y="166" textAnchor="middle" fill="#3F3F46" fontSize="7.5" fontWeight="700" fontFamily="monospace">
          29 FULL VIDEO TEMPLATES · 9 EXACT REF STYLES · 100% EDITABLE
        </text>
      </svg>
    </div>
  );
}







