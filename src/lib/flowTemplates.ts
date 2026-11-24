import {
  FlowArrowLink,
  FlowArrowStyle,
  FlowFrameNode,
  FlowFrameShape,
  FlowLayoutKind,
  FlowTextLayer,
} from '../types/flow';

export interface FlowTemplateDefinition {
  id: string;
  frameCount: number;
  layoutKind: FlowLayoutKind;
  nameEn: string;
  nameUr: string;
  descEn: string;
  descUr: string;
  recommendedDuration: number;
  recommendedShape: FlowFrameShape;
  recommendedArrow: FlowArrowStyle;
  build: () => {
    frames: FlowFrameNode[];
    arrows: FlowArrowLink[];
    texts: FlowTextLayer[];
  };
}

const ACCENT_PALETTE = [
  '#2563EB',
  '#16A34A',
  '#F59E0B',
  '#EF4444',
  '#9333EA',
  '#0891B2',
  '#EC4899',
  '#4F46E5',
];

const ICON_CYCLE: FlowFrameNode['placeholderIcon'][] = [
  'seed',
  'sprout',
  'sun',
  'harvest',
  'idea',
  'build',
  'launch',
  'grow',
  'hub',
];

interface LayoutBuildOptions {
  count: number;
  layoutKind: FlowLayoutKind;
  shape: FlowFrameShape;
  arrowStyle: FlowArrowStyle;
  duration: number;
  titleText?: string;
  titleY?: number;
  titleUseBox?: boolean;
  captions?: string[];
  existingFrames?: FlowFrameNode[];
}

/**
 * Generates clean, balanced coordinates, arrows, and sequential timeline timings
 * for any layout (cycle, linear, zigzag, hub, snake) and any frame count (2..12),
 * while optionally preserving user-uploaded images and captions when resizing!
 */
export function buildProceduralLayout(opts: LayoutBuildOptions): {
  frames: FlowFrameNode[];
  arrows: FlowArrowLink[];
  texts: FlowTextLayer[];
} {
  const {
    count,
    layoutKind,
    shape,
    arrowStyle,
    duration,
    titleText,
    titleY = 0.11,
    titleUseBox = false,
    captions,
    existingFrames = [],
  } = opts;

  if (count <= 0 || layoutKind === 'custom') {
    return { frames: [], arrows: [], texts: [] };
  }

  const frames: FlowFrameNode[] = [];
  const arrows: FlowArrowLink[] = [];

  // Compute balanced frame size depending on how many frames share the stage
  const autoSize =
    count <= 2
      ? 0.27
      : count === 3
        ? 0.24
        : count === 4
          ? 0.215
          : count === 5
            ? 0.195
            : count === 6
              ? 0.178
              : count <= 8
                ? 0.155
                : 0.135;

  // Timeline pacing: fit all frames + arrows gracefully inside ~75% of duration so ending holds cleanly
  const totalSteps = layoutKind === 'cycle' ? count * 2 : Math.max(1, count * 2 - 1);
  const activeSpan = Math.max(2.5, duration * 0.74);
  const stepGap = activeSpan / Math.max(1, totalSteps);
  const frameAnim = Math.min(0.55, Math.max(0.28, stepGap * 0.72));
  const arrowAnim = Math.min(0.7, Math.max(0.32, stepGap * 0.82));

  const positions: Array<{ x: number; y: number }> = [];

  if (layoutKind === 'cycle') {
    if (count === 2) {
      positions.push({ x: 0.27, y: 0.52 }, { x: 0.73, y: 0.52 });
    } else {
      const rx = count <= 4 ? 0.26 : count <= 6 ? 0.31 : 0.34;
      const ry = count <= 4 ? 0.29 : count <= 6 ? 0.31 : 0.34;
      const centerY = 0.5;
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / count;
        positions.push({
          x: Number((0.5 + Math.cos(ang) * rx).toFixed(3)),
          y: Number((centerY + Math.sin(ang) * ry).toFixed(3)),
        });
      }
    }
  } else if (layoutKind === 'linear') {
    const padX = count <= 2 ? 0.26 : count === 3 ? 0.18 : count === 4 ? 0.13 : count === 5 ? 0.11 : 0.09;
    const spanX = 1 - padX * 2;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      positions.push({
        x: Number((padX + t * spanX).toFixed(3)),
        y: 0.54,
      });
    }
  } else if (layoutKind === 'zigzag') {
    const padX = count <= 3 ? 0.18 : count <= 5 ? 0.13 : 0.1;
    const spanX = 1 - padX * 2;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      positions.push({
        x: Number((padX + t * spanX).toFixed(3)),
        y: i % 2 === 0 ? 0.34 : 0.7,
      });
    }
  } else if (layoutKind === 'hub') {
    positions.push({ x: 0.5, y: 0.52 });
    const outer = Math.max(1, count - 1);
    const rx = outer <= 4 ? 0.31 : 0.34;
    const ry = outer <= 4 ? 0.28 : 0.32;
    for (let i = 0; i < outer; i++) {
      const ang = -Math.PI * 0.75 + (i * Math.PI * 2) / outer;
      positions.push({
        x: Number((0.5 + Math.cos(ang) * rx).toFixed(3)),
        y: Number((0.52 + Math.sin(ang) * ry).toFixed(3)),
      });
    }
  } else {
    // 'snake' (2-row serpentine roadmap: top row L->R, bottom row R->L)
    const topCount = Math.ceil(count / 2);
    const botCount = count - topCount;
    const padX = topCount <= 2 ? 0.26 : topCount === 3 ? 0.18 : 0.13;
    const spanX = 1 - padX * 2;
    for (let i = 0; i < topCount; i++) {
      const t = topCount === 1 ? 0.5 : i / (topCount - 1);
      positions.push({
        x: Number((padX + t * spanX).toFixed(3)),
        y: 0.33,
      });
    }
    for (let i = 0; i < botCount; i++) {
      const t = botCount === 1 ? 0.5 : 1 - i / (botCount - 1);
      positions.push({
        x: Number((padX + t * spanX).toFixed(3)),
        y: 0.72,
      });
    }
  }

  for (let i = 0; i < count; i++) {
    const prev = existingFrames[i];
    const startTime = Number((0.2 + i * stepGap * 2).toFixed(2));
    const isHubCenter = layoutKind === 'hub' && i === 0;
    const defaultCaption =
      captions?.[i] ??
      (isHubCenter ? 'Core Hub' : `${String(i + 1).padStart(2, '0')}. Step ${i + 1}`);

    frames.push({
      id: prev?.id ?? `f${i + 1}`,
      label: prev?.label ?? (isHubCenter ? 'Core Hub' : `Frame ${i + 1}`),
      x: positions[i].x,
      y: positions[i].y,
      size: isHubCenter ? Math.min(0.25, autoSize * 1.15) : autoSize,
      shape: prev?.shape ?? (isHubCenter ? 'circle' : shape),
      accentColor: prev?.accentColor ?? ACCENT_PALETTE[i % ACCENT_PALETTE.length],
      borderWidth: prev?.borderWidth ?? 3,
      imageUrl: prev?.imageUrl ?? null,
      placeholderIcon: prev?.placeholderIcon ?? (isHubCenter ? 'hub' : ICON_CYCLE[i % ICON_CYCLE.length]),
      caption: prev?.caption ?? defaultCaption,
      startTime,
      animDuration: Number(frameAnim.toFixed(2)),
      endTime: duration,
      visible: prev?.visible ?? true,
    });
  }

  // Connect arrows cleanly based on layoutKind
  if (layoutKind === 'hub') {
    for (let i = 1; i < frames.length; i++) {
      const from = frames[0];
      const to = frames[i];
      const startTime = Number(Math.max(0.4, to.startTime - stepGap * 0.95).toFixed(2));
      arrows.push({
        id: `a${i}`,
        label: `Hub→${i}`,
        fromId: from.id,
        toId: to.id,
        style: arrowStyle,
        color: to.accentColor,
        curvature: i % 2 === 0 ? 0.16 : -0.16,
        thickness: 3.2,
        startTime,
        animDuration: Number(arrowAnim.toFixed(2)),
        endTime: duration,
        visible: true,
      });
    }
  } else {
    const linkCount = layoutKind === 'cycle' ? frames.length : Math.max(0, frames.length - 1);
    for (let i = 0; i < linkCount; i++) {
      const from = frames[i];
      const to = frames[(i + 1) % frames.length];
      const startTime = Number((from.startTime + stepGap * 0.85).toFixed(2));

      let curvature = 0;
      if (layoutKind === 'cycle') {
        curvature = count === 2 ? 0.34 : count <= 4 ? 0.26 : count <= 6 ? 0.18 : 0.12;
      } else if (layoutKind === 'zigzag') {
        curvature = i % 2 === 0 ? 0.22 : -0.22;
      } else if (layoutKind === 'snake') {
        const topCount = Math.ceil(count / 2);
        curvature = i === topCount - 1 ? 0.25 : 0;
      }

      arrows.push({
        id: `a${i + 1}`,
        label: `Arrow ${i + 1}→${((i + 1) % frames.length) + 1}`,
        fromId: from.id,
        toId: to.id,
        style: arrowStyle,
        color: from.accentColor,
        curvature,
        thickness: 3.2,
        startTime: Math.min(duration - 0.5, startTime),
        animDuration: Number(arrowAnim.toFixed(2)),
        endTime: duration,
        visible: true,
      });
    }
  }

  const texts: FlowTextLayer[] = titleText
    ? [
        {
          id: 't1',
          text: titleText,
          x: 0.5,
          y: titleY,
          fontSize: layoutKind === 'cycle' && titleY === 0.5 ? 28 : 34,
          color: '#0F172A',
          bgColor: '#FFFFFF',
          useBgBox: titleUseBox,
          anim: 'typewriter',
          startTime: 0.25,
          animDuration: 0.85,
          endTime: duration,
          visible: true,
        },
      ]
    : [];

  return { frames, arrows, texts };
}

export const FLOW_TEMPLATES: FlowTemplateDefinition[] = [
  // ── 4 IMAGES (Default hero lifecycle) ─────────────────────────────────────
  {
    id: 'lifecycle-4',
    frameCount: 4,
    layoutKind: 'cycle',
    nameEn: '4-Image Circular Lifecycle',
    nameUr: '4 امیج سرکل لائف سائیکل',
    descEn: '4 frames in a continuous loop connected by curved draw-on arrows.',
    descUr: '4 امیج فریمز دائرے میں، باری باری ایرو سے جڑتے ہوئے پہلے فریم سے ملتے ہیں۔',
    recommendedDuration: 10,
    recommendedShape: 'circle',
    recommendedArrow: 'curved',
    build: () =>
      buildProceduralLayout({
        count: 4,
        layoutKind: 'cycle',
        shape: 'circle',
        arrowStyle: 'curved',
        duration: 10,
        titleText: 'THE CYCLE',
        titleY: 0.5,
        titleUseBox: true,
        captions: ['01. Seed', '02. Growth', '03. Bloom', '04. Renewal'],
      }),
  },

  // ── 2 IMAGES ──────────────────────────────────────────────────────────────
  {
    id: 'compare-2',
    frameCount: 2,
    layoutKind: 'linear',
    nameEn: '2-Image Before → After',
    nameUr: '2 امیج پہلے اور بعد',
    descEn: 'Side-by-side transformation with a bold animated connector arrow.',
    descUr: 'دو تصویروں کا موازنہ یا تبدیلی ایک اینیمیٹڈ ایرو کے ساتھ۔',
    recommendedDuration: 7,
    recommendedShape: 'rounded',
    recommendedArrow: 'curved',
    build: () =>
      buildProceduralLayout({
        count: 2,
        layoutKind: 'linear',
        shape: 'rounded',
        arrowStyle: 'curved',
        duration: 7,
        titleText: 'BEFORE & AFTER',
        titleY: 0.14,
        captions: ['01. Before', '02. After'],
      }),
  },
  {
    id: 'loop-2',
    frameCount: 2,
    layoutKind: 'cycle',
    nameEn: '2-Image Feedback Loop (A ⇄ B)',
    nameUr: '2 امیج فیڈ بیک لوپ',
    descEn: 'Two opposing image frames linked by twin curved return arrows.',
    descUr: 'دو فریمز جو اوپر اور نیچے کے دو ایروز سے آپس میں جڑتے ہیں۔',
    recommendedDuration: 8,
    recommendedShape: 'circle',
    recommendedArrow: 'curved',
    build: () =>
      buildProceduralLayout({
        count: 2,
        layoutKind: 'cycle',
        shape: 'circle',
        arrowStyle: 'curved',
        duration: 8,
        titleText: 'FEEDBACK LOOP',
        titleY: 0.13,
        captions: ['01. Action', '02. Reaction'],
      }),
  },

  // ── 3 IMAGES ──────────────────────────────────────────────────────────────
  {
    id: 'cycle-3',
    frameCount: 3,
    layoutKind: 'cycle',
    nameEn: '3-Image Triangle Cycle',
    nameUr: '3 امیج تکون لائف سائیکل',
    descEn: 'Three visual stages looping cleanly in a balanced triangle cycle.',
    descUr: 'تین امیج فریمز تکون کے دائرے میں مسلسل لوپ بناتے ہیں۔',
    recommendedDuration: 9,
    recommendedShape: 'circle',
    recommendedArrow: 'curved',
    build: () =>
      buildProceduralLayout({
        count: 3,
        layoutKind: 'cycle',
        shape: 'circle',
        arrowStyle: 'curved',
        duration: 9,
        titleText: '3-STEP CYCLE',
        titleY: 0.56,
        titleUseBox: true,
        captions: ['01. Input', '02. Process', '03. Output'],
      }),
  },
  {
    id: 'linear-3',
    frameCount: 3,
    layoutKind: 'linear',
    nameEn: '3-Image Story Sequence',
    nameUr: '3 امیج کہانی سلسلہ',
    descEn: 'Clean three-beat horizontal sequence ideal for quick explainers.',
    descUr: 'بائیں سے دائیں تین مراحل کی ترتیب وار کہانی۔',
    recommendedDuration: 8,
    recommendedShape: 'polaroid',
    recommendedArrow: 'dashed',
    build: () =>
      buildProceduralLayout({
        count: 3,
        layoutKind: 'linear',
        shape: 'polaroid',
        arrowStyle: 'dashed',
        duration: 8,
        titleText: 'THREE KEY STEPS',
        titleY: 0.14,
        captions: ['1. Setup', '2. Conflict', '3. Resolution'],
      }),
  },

  // ── 4 IMAGES (additional layouts) ─────────────────────────────────────────
  {
    id: 'linear-4',
    frameCount: 4,
    layoutKind: 'linear',
    nameEn: '4-Image Process Line',
    nameUr: '4 امیج پروسیس لائن',
    descEn: 'Left-to-right four-step workflow with dashed animated arrows.',
    descUr: 'بائیں سے دائیں ترتیب وار 4 فریمز اور ڈیشڈ ایروز۔',
    recommendedDuration: 9,
    recommendedShape: 'rounded',
    recommendedArrow: 'dashed',
    build: () =>
      buildProceduralLayout({
        count: 4,
        layoutKind: 'linear',
        shape: 'rounded',
        arrowStyle: 'dashed',
        duration: 9,
        titleText: 'HOW IT WORKS',
        titleY: 0.15,
        captions: ['1. Idea', '2. Build', '3. Launch', '4. Scale'],
      }),
  },
  {
    id: 'snake-4',
    frameCount: 4,
    layoutKind: 'snake',
    nameEn: '4-Image 2×2 Story Grid',
    nameUr: '4 امیج 2×2 اسٹوری گرڈ',
    descEn: 'Two-row serpentine flow linking 4 large frames across the screen.',
    descUr: 'دو قطاروں میں 4 بڑے فریمز جو سانپ کی طرح آپس میں جڑتے ہیں۔',
    recommendedDuration: 9,
    recommendedShape: 'rounded',
    recommendedArrow: 'sketch',
    build: () =>
      buildProceduralLayout({
        count: 4,
        layoutKind: 'snake',
        shape: 'rounded',
        arrowStyle: 'sketch',
        duration: 9,
        titleText: 'FOUR CHAPTERS',
        titleY: 0.1,
        captions: ['01. Start', '02. Shift', '03. Turn', '04. Finish'],
      }),
  },

  // ── 5 IMAGES ──────────────────────────────────────────────────────────────
  {
    id: 'cycle-5',
    frameCount: 5,
    layoutKind: 'cycle',
    nameEn: '5-Image Pentagon Lifecycle',
    nameUr: '5 امیج سرکل لائف سائیکل',
    descEn: 'Five image frames arranged in a pentagon loop with curved arrows.',
    descUr: '5 امیج فریمز ایک مکمل گول دائرے میں اینیمیٹڈ ایروز کے ساتھ۔',
    recommendedDuration: 11,
    recommendedShape: 'circle',
    recommendedArrow: 'curved',
    build: () =>
      buildProceduralLayout({
        count: 5,
        layoutKind: 'cycle',
        shape: 'circle',
        arrowStyle: 'curved',
        duration: 11,
        titleText: '5-STAGE CYCLE',
        titleY: 0.5,
        titleUseBox: true,
        captions: ['01. Plan', '02. Design', '03. Make', '04. Test', '05. Refine'],
      }),
  },
  {
    id: 'linear-5',
    frameCount: 5,
    layoutKind: 'linear',
    nameEn: '5-Image Horizontal Roadmap',
    nameUr: '5 امیج روڈ میپ لائن',
    descEn: 'Five sequential visual milestones marching cleanly left to right.',
    descUr: 'پانچ مراحل کی سیدھی ٹائم لائن ویڈیو۔',
    recommendedDuration: 11,
    recommendedShape: 'rounded',
    recommendedArrow: 'straight',
    build: () =>
      buildProceduralLayout({
        count: 5,
        layoutKind: 'linear',
        shape: 'rounded',
        arrowStyle: 'straight',
        duration: 11,
        titleText: '5-STEP ROADMAP',
        titleY: 0.15,
        captions: ['Step 1', 'Step 2', 'Step 3', 'Step 4', 'Step 5'],
      }),
  },
  {
    id: 'hub-5',
    frameCount: 5,
    layoutKind: 'hub',
    nameEn: '5-Image Central Hub & 4 Branches',
    nameUr: '5 امیج مرکزی ہب اور 4 شاخیں',
    descEn: 'One core image radiates animated arrows outward to 4 outer frames.',
    descUr: 'درمیان میں مرکزی تصویر اور اس سے باہر نکلتے 4 کنیکٹڈ فریمز۔',
    recommendedDuration: 10,
    recommendedShape: 'polaroid',
    recommendedArrow: 'sketch',
    build: () =>
      buildProceduralLayout({
        count: 5,
        layoutKind: 'hub',
        shape: 'polaroid',
        arrowStyle: 'sketch',
        duration: 10,
        titleText: 'CONNECTED SYSTEM',
        titleY: 0.1,
        titleUseBox: true,
        captions: ['Core Idea', 'Factor A', 'Factor B', 'Factor C', 'Factor D'],
      }),
  },

  // ── 6 IMAGES ──────────────────────────────────────────────────────────────
  {
    id: 'cycle-6',
    frameCount: 6,
    layoutKind: 'cycle',
    nameEn: '6-Image Hexagon Lifecycle',
    nameUr: '6 امیج ہیکساگون لائف سائیکل',
    descEn: 'Six frames forming a crisp circular hexagon cycle.',
    descUr: '6 امیج فریمز ایک متوازن دائرے میں جڑے ہوئے۔',
    recommendedDuration: 12,
    recommendedShape: 'hexagon',
    recommendedArrow: 'curved',
    build: () =>
      buildProceduralLayout({
        count: 6,
        layoutKind: 'cycle',
        shape: 'hexagon',
        arrowStyle: 'curved',
        duration: 12,
        titleText: '6-PHASE LOOP',
        titleY: 0.5,
        titleUseBox: true,
        captions: ['01. Phase 1', '02. Phase 2', '03. Phase 3', '04. Phase 4', '05. Phase 5', '06. Phase 6'],
      }),
  },
  {
    id: 'zigzag-6',
    frameCount: 6,
    layoutKind: 'zigzag',
    nameEn: '6-Image S-Curve Zig-Zag',
    nameUr: '6 امیج زگ زیگ کہانی',
    descEn: 'Alternating high-low S-curve linking 6 story frames with dotted trails.',
    descUr: 'اوپر نیچے لہراتے راستے میں 6 فریمز اور ڈاٹڈ ایروز۔',
    recommendedDuration: 12,
    recommendedShape: 'rounded',
    recommendedArrow: 'dotted',
    build: () =>
      buildProceduralLayout({
        count: 6,
        layoutKind: 'zigzag',
        shape: 'rounded',
        arrowStyle: 'dotted',
        duration: 12,
        titleText: 'STORY ARC',
        titleY: 0.11,
        captions: ['Scene 1', 'Scene 2', 'Scene 3', 'Scene 4', 'Scene 5', 'Scene 6'],
      }),
  },

  // ── 8 IMAGES ──────────────────────────────────────────────────────────────
  {
    id: 'cycle-8',
    frameCount: 8,
    layoutKind: 'cycle',
    nameEn: '8-Image Full Octagon Lifecycle',
    nameUr: '8 امیج مکمل سرکل لائف سائیکل',
    descEn: 'Eight frames arranged in a grand circular loop for detailed cycles.',
    descUr: 'تفصیلی لائف سائیکل کے لیے 8 امیج فریمز ایک بڑے گول دائرے میں۔',
    recommendedDuration: 14,
    recommendedShape: 'circle',
    recommendedArrow: 'curved',
    build: () =>
      buildProceduralLayout({
        count: 8,
        layoutKind: 'cycle',
        shape: 'circle',
        arrowStyle: 'curved',
        duration: 14,
        titleText: '8-STEP LIFECYCLE',
        titleY: 0.5,
        titleUseBox: true,
        captions: [
          '01. Stage 1',
          '02. Stage 2',
          '03. Stage 3',
          '04. Stage 4',
          '05. Stage 5',
          '06. Stage 6',
          '07. Stage 7',
          '08. Stage 8',
        ],
      }),
  },
  {
    id: 'snake-8',
    frameCount: 8,
    layoutKind: 'snake',
    nameEn: '8-Image Serpentine Roadmap (2×4)',
    nameUr: '8 امیج 2×4 روڈ میپ',
    descEn: 'Two full rows of 4 frames winding seamlessly from Step 1 to Step 8.',
    descUr: 'دو قطاروں میں 8 امیج فریمز جو مرحلہ 1 سے 8 تک ترتیب سے جڑتے ہیں۔',
    recommendedDuration: 14,
    recommendedShape: 'rounded',
    recommendedArrow: 'dashed',
    build: () =>
      buildProceduralLayout({
        count: 8,
        layoutKind: 'snake',
        shape: 'rounded',
        arrowStyle: 'dashed',
        duration: 14,
        titleText: '8-STAGE JOURNEY',
        titleY: 0.1,
        captions: [
          '01. Start',
          '02. Research',
          '03. Draft',
          '04. Review',
          '05. Revise',
          '06. Produce',
          '07. Publish',
          '08. Grow',
        ],
      }),
  },

  // ── BLANK CUSTOM ──────────────────────────────────────────────────────────
  {
    id: 'blank-custom',
    frameCount: 0,
    layoutKind: 'custom',
    nameEn: 'Blank Custom Canvas',
    nameUr: 'خالی کسٹم ٹیمپلیٹ',
    descEn: 'Draw your own layout from scratch: place frames, connect arrows, and add text.',
    descUr: 'اپنی مرضی کی ٹیمپلیٹ خود بنائیں: فریم لگائیں، ایرو جوڑیں اور ٹیکسٹ لکھیں۔',
    recommendedDuration: 10,
    recommendedShape: 'circle',
    recommendedArrow: 'curved',
    build: () => ({
      frames: [],
      arrows: [],
      texts: [],
    }),
  },
];
