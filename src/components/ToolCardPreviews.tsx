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




