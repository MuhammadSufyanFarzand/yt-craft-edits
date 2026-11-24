import {
  FLOW_GRADIENTS,
  FlowArrowLink,
  FlowAspect,
  FlowFrameNode,
  FlowFrameShape,
  FlowProjectConfig,
  FlowSelection,
  FlowTextLayer,
} from '../types/flow';

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

/** Full HD 1080p export dimensions for crisp vector lines, text, and high-res photos */
export function getFlowCanvasSize(aspect: FlowAspect): { width: number; height: number } {
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  if (aspect === '1:1') return { width: 1080, height: 1080 };
  return { width: 1920, height: 1080 };
}

function getStylePalette(style: FlowProjectConfig['visualStyle']) {
  switch (style) {
    case 'cinema':
      return {
        cardBg: '#1E293B',
        cardBorder: '#334155',
        captionColor: '#F8FAFC',
        captionBg: 'rgba(15, 23, 42, 0.88)',
        shadow: 'rgba(0, 0, 0, 0.42)',
        glow: false,
      };
    case 'neon':
      return {
        cardBg: '#0B1120',
        cardBorder: '#38BDF8',
        captionColor: '#F0F9FF',
        captionBg: 'rgba(15, 23, 42, 0.9)',
        shadow: 'rgba(56, 189, 248, 0.32)',
        glow: true,
      };
    case 'sketch':
      return {
        cardBg: '#FFFDF7',
        cardBorder: '#1E293B',
        captionColor: '#1E293B',
        captionBg: 'rgba(255, 253, 247, 0.94)',
        shadow: 'rgba(30, 41, 59, 0.14)',
        glow: false,
      };
    default:
      return {
        cardBg: '#FFFFFF',
        cardBorder: '#E2E8F0',
        captionColor: '#0F172A',
        captionBg: 'rgba(255, 255, 255, 0.94)',
        shadow: 'rgba(15, 23, 42, 0.12)',
        glow: false,
      };
  }
}

function traceShapePath(
  ctx: CanvasRenderingContext2D,
  shape: FlowFrameShape,
  cx: number,
  cy: number,
  radius: number,
  s: number
) {
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  } else if (shape === 'hexagon') {
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3 - Math.PI / 6;
      const px = cx + Math.cos(ang) * radius * 1.04;
      const py = cy + Math.sin(ang) * radius * 1.04;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (shape === 'polaroid') {
    const w = radius * 1.92;
    const h = radius * 2.14;
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, Math.max(4, 12 * s));
  } else {
    const w = radius * 2.02;
    const h = radius * 1.72;
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, Math.max(6, 22 * s));
  }
}

/** Crisp procedural vector icon inside empty frames before user uploads their own photos */
function drawPlaceholderGraphic(
  ctx: CanvasRenderingContext2D,
  icon: FlowFrameNode['placeholderIcon'],
  cx: number,
  cy: number,
  r: number,
  accent: string
) {
  ctx.save();
  ctx.fillStyle = `${accent}16`;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = Math.max(2, r * 0.055);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const d = r * 0.35;
  if (icon === 'seed') {
    ctx.beginPath();
    ctx.ellipse(cx, cy + d * 0.2, d * 0.46, d * 0.68, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - d * 0.78, cy + d * 0.88);
    ctx.lineTo(cx + d * 0.78, cy + d * 0.88);
    ctx.stroke();
  } else if (icon === 'sprout') {
    ctx.beginPath();
    ctx.moveTo(cx, cy + d * 0.84);
    ctx.lineTo(cx, cy - d * 0.24);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx - d * 0.46, cy - d * 0.24, d * 0.48, d * 0.25, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + d * 0.46, cy - d * 0.4, d * 0.48, d * 0.25, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'sun') {
    ctx.beginPath();
    ctx.arc(cx, cy, d * 0.46, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * d * 0.68, cy + Math.sin(a) * d * 0.68);
      ctx.lineTo(cx + Math.cos(a) * d * 0.94, cy + Math.sin(a) * d * 0.94);
      ctx.stroke();
    }
  } else if (icon === 'harvest') {
    ctx.beginPath();
    ctx.arc(cx, cy, d * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - d * 0.32, cy + d * 0.05);
    ctx.lineTo(cx - d * 0.05, cy + d * 0.32);
    ctx.lineTo(cx + d * 0.38, cy - d * 0.25);
    ctx.stroke();
  } else if (icon === 'launch') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - d * 0.84);
    ctx.quadraticCurveTo(cx + d * 0.54, cy - d * 0.1, cx + d * 0.34, cy + d * 0.58);
    ctx.lineTo(cx - d * 0.34, cy + d * 0.58);
    ctx.quadraticCurveTo(cx - d * 0.54, cy - d * 0.1, cx, cy - d * 0.84);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - d * 0.1, d * 0.17, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'grow') {
    ctx.beginPath();
    ctx.moveTo(cx - d * 0.74, cy + d * 0.54);
    ctx.lineTo(cx - d * 0.2, cy + d * 0.1);
    ctx.lineTo(cx + d * 0.15, cy + d * 0.25);
    ctx.lineTo(cx + d * 0.72, cy - d * 0.54);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + d * 0.32, cy - d * 0.54);
    ctx.lineTo(cx + d * 0.72, cy - d * 0.54);
    ctx.lineTo(cx + d * 0.72, cy - d * 0.14);
    ctx.stroke();
  } else if (icon === 'build') {
    ctx.strokeRect(cx - d * 0.64, cy - d * 0.54, d * 1.28, d * 1.08);
    ctx.beginPath();
    ctx.moveTo(cx - d * 0.64, cy - d * 0.1);
    ctx.lineTo(cx + d * 0.64, cy - d * 0.1);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, d * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, d * 0.8, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/** Evaluate point & tangent on quadratic Bezier curve */
function evalQuad(
  p0: { x: number; y: number },
  cp: { x: number; y: number },
  p1: { x: number; y: number },
  t: number
) {
  const u = 1 - t;
  const x = u * u * p0.x + 2 * u * t * cp.x + t * t * p1.x;
  const y = u * u * p0.y + 2 * u * t * cp.y + t * t * p1.y;
  const dx = 2 * u * (cp.x - p0.x) + 2 * t * (p1.x - cp.x);
  const dy = 2 * u * (cp.y - p0.y) + 2 * t * (p1.y - cp.y);
  return { x, y, angle: Math.atan2(dy, dx) };
}

export interface ArrowCurveGeometry {
  p0: { x: number; y: number };
  cp: { x: number; y: number };
  p1: { x: number; y: number };
}

/** Shared exact Bezier geometry used by both renderer and canvas click hit-testing */
export function computeArrowGeometry(
  arrow: FlowArrowLink,
  from: FlowFrameNode,
  to: FlowFrameNode,
  canvasW: number,
  canvasH: number
): ArrowCurveGeometry | null {
  const minDim = Math.min(canvasW, canvasH);
  const s = minDim / 1080;

  const fx = from.x * canvasW;
  const fy = from.y * canvasH;
  const tx = to.x * canvasW;
  const ty = to.y * canvasH;

  const fromR = (from.size * minDim) / 2 + 14 * s;
  const toR = (to.size * minDim) / 2 + 18 * s;

  const dx = tx - fx;
  const dy = ty - fy;
  const dist = Math.hypot(dx, dy);
  if (dist < fromR + toR + 6 * s) return null;

  const ux = dx / dist;
  const uy = dy / dist;
  const perpX = -uy;
  const perpY = ux;

  const bend = arrow.style === 'straight' ? 0 : arrow.curvature * dist;
  const midX = (fx + tx) * 0.5 + perpX * bend;
  const midY = (fy + ty) * 0.5 + perpY * bend;

  const startAng = Math.atan2(midY - fy, midX - fx);
  const endAng = Math.atan2(ty - midY, tx - midX);
  const p0 = { x: fx + Math.cos(startAng) * fromR, y: fy + Math.sin(startAng) * fromR };
  const p1 = { x: tx - Math.cos(endAng) * toR, y: ty - Math.sin(endAng) * toR };
  const cp = { x: midX, y: midY };

  return { p0, cp, p1 };
}

/** Hit-test pointer pixel coordinates directly against all visible arrows on the canvas */
export function hitTestFlowArrow(
  px: number,
  py: number,
  canvasW: number,
  canvasH: number,
  frames: FlowFrameNode[],
  arrows: FlowArrowLink[]
): string | null {
  const minDim = Math.min(canvasW, canvasH);
  const s = minDim / 1080;
  const threshold = Math.max(12, 22 * s);

  const frameMap = new Map<string, FlowFrameNode>();
  for (const f of frames) frameMap.set(f.id, f);

  let bestId: string | null = null;
  let bestDist = threshold;

  for (let idx = arrows.length - 1; idx >= 0; idx--) {
    const arrow = arrows[idx];
    if (!arrow.visible) continue;
    const from = frameMap.get(arrow.fromId);
    const to = frameMap.get(arrow.toId);
    if (!from || !to) continue;

    const geom = computeArrowGeometry(arrow, from, to, canvasW, canvasH);
    if (!geom) continue;

    const samples = 28;
    for (let i = 0; i <= samples; i++) {
      const pt = evalQuad(geom.p0, geom.cp, geom.p1, i / samples);
      const d = Math.hypot(px - pt.x, py - pt.y);
      if (d < bestDist) {
        bestDist = d;
        bestId = arrow.id;
      }
    }
  }

  return bestId;
}

function drawAnimatedArrow(
  ctx: CanvasRenderingContext2D,
  arrow: FlowArrowLink,
  from: FlowFrameNode,
  to: FlowFrameNode,
  canvasW: number,
  canvasH: number,
  progress: number,
  exitAlpha: number,
  visualStyle: FlowProjectConfig['visualStyle'],
  isSelected: boolean
) {
  const minDim = Math.min(canvasW, canvasH);
  const s = minDim / 1080;
  const geom = computeArrowGeometry(arrow, from, to, canvasW, canvasH);
  if (!geom) return;

  const { p0, cp, p1 } = geom;
  const p = easeOutCubic(progress);
  if (p < 0.02) return;

  const samples = 48;
  const steps = Math.max(2, Math.round(samples * p));
  const strokePts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / samples;
    const ev = evalQuad(p0, cp, p1, Math.min(p, t));
    strokePts.push({ x: ev.x, y: ev.y });
  }
  const tip = evalQuad(p0, cp, p1, p);

  // Strictly scale-invariant line width (identical ratio on preview and 1080p export!)
  const strokePx = Math.max(1.2, arrow.thickness * 1.2 * s);

  ctx.save();
  ctx.globalAlpha = exitAlpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft interactive selection halo along the whole arrow curve (editor only)
  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.28)';
    ctx.lineWidth = strokePx + 14 * s;
    ctx.beginPath();
    ctx.moveTo(strokePts[0].x, strokePts[0].y);
    for (let i = 1; i < strokePts.length; i++) {
      ctx.lineTo(strokePts[i].x, strokePts[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = arrow.color;
  ctx.fillStyle = arrow.color;
  ctx.lineWidth = strokePx;

  if (visualStyle === 'neon') {
    ctx.shadowColor = arrow.color;
    ctx.shadowBlur = 14 * s;
  }

  if (arrow.style === 'dashed') {
    ctx.setLineDash([15 * s, 11 * s]);
  } else if (arrow.style === 'dotted') {
    ctx.setLineDash([2 * s, 13 * s]);
    ctx.lineWidth = Math.max(1.5, (arrow.thickness + 1.1) * 1.2 * s);
  }

  // Primary stroke
  ctx.beginPath();
  ctx.moveTo(strokePts[0].x, strokePts[0].y);
  for (let i = 1; i < strokePts.length; i++) {
    ctx.lineTo(strokePts[i].x, strokePts[i].y);
  }
  ctx.stroke();

  // Hand-drawn sketch second offset ink pass
  if (arrow.style === 'sketch') {
    ctx.globalAlpha = exitAlpha * 0.45;
    ctx.lineWidth = Math.max(1, strokePx * 0.52);
    ctx.beginPath();
    ctx.moveTo(strokePts[0].x + 2.4 * s, strokePts[0].y - 2.4 * s);
    for (let i = 1; i < strokePts.length; i++) {
      const wobble = Math.sin(i * 0.9) * 2.6 * s;
      ctx.lineTo(strokePts[i].x + wobble, strokePts[i].y - wobble);
    }
    ctx.stroke();
    ctx.globalAlpha = exitAlpha;
  }

  // Crisp arrowhead following exact curve tangent
  ctx.setLineDash([]);
  const headLen = Math.max(12 * s, arrow.thickness * 4.2 * s);
  const headSpread = 0.46;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(
    tip.x - Math.cos(tip.angle - headSpread) * headLen,
    tip.y - Math.sin(tip.angle - headSpread) * headLen
  );
  ctx.lineTo(
    tip.x - Math.cos(tip.angle + headSpread) * headLen,
    tip.y - Math.sin(tip.angle + headSpread) * headLen
  );
  ctx.closePath();
  ctx.fill();

  if (isSelected) {
    const midPt = evalQuad(p0, cp, p1, 0.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = Math.max(1.8, 3 * s);
    ctx.beginPath();
    ctx.arc(midPt.x, midPt.y, Math.max(6, 9 * s), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function renderFlowFrame(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  frames: FlowFrameNode[],
  arrows: FlowArrowLink[],
  texts: FlowTextLayer[],
  config: FlowProjectConfig,
  currentTime: number,
  imageCache: Map<string, HTMLImageElement>,
  options?: {
    selection?: FlowSelection;
    pendingArrowFromId?: string | null;
    isRecording?: boolean;
  }
) {
  const minDim = Math.min(canvasW, canvasH);
  const s = minDim / 1080;
  const palette = getStylePalette(config.visualStyle);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Background rendering (Transparent clear, Chroma Green, Solid, Gradient, or Custom Image)
  ctx.clearRect(0, 0, canvasW, canvasH);

  if (config.bg.mode === 'chroma-green') {
    ctx.fillStyle = '#00FF00';
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else if (config.bg.mode === 'solid') {
    ctx.fillStyle = config.bg.solidColor;
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else if (config.bg.mode === 'gradient') {
    const [c0, c1] = FLOW_GRADIENTS[config.bg.gradientId] ?? FLOW_GRADIENTS.paper;
    const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
    grad.addColorStop(0, c0);
    grad.addColorStop(1, c1);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else if (config.bg.mode === 'image' && config.bg.imageUrl) {
    const bgImg = imageCache.get(config.bg.imageUrl);
    if (bgImg) {
      drawCoverImage(ctx, bgImg, 0, 0, canvasW, canvasH);
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvasW, canvasH);
    }
  }

  // Subtle decorative grid ONLY in sketch style (kept super subtle and scale-invariant)
  if (
    config.visualStyle === 'sketch' &&
    config.bg.mode !== 'transparent' &&
    config.bg.mode !== 'chroma-green' &&
    config.bg.mode !== 'image'
  ) {
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.04)';
    ctx.lineWidth = Math.max(0.75, 1.2 * s);
    const step = Math.round(minDim / 18);
    for (let x = step; x < canvasW; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvasH);
      ctx.stroke();
    }
    for (let y = step; y < canvasH; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvasW, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  const frameMap = new Map<string, FlowFrameNode>();
  for (const f of frames) frameMap.set(f.id, f);

  // 2. Render Animated Arrows
  for (const arrow of arrows) {
    if (!arrow.visible) continue;
    if (currentTime < arrow.startTime || currentTime > arrow.endTime) continue;

    const from = frameMap.get(arrow.fromId);
    const to = frameMap.get(arrow.toId);
    if (!from || !to) continue;

    const animP =
      arrow.animDuration > 0.02
        ? Math.min(1, (currentTime - arrow.startTime) / arrow.animDuration)
        : 1;
    let exitAlpha = 1;
    if (arrow.endTime < config.duration - 0.05 && arrow.endTime - currentTime < 0.25) {
      exitAlpha = Math.max(0, (arrow.endTime - currentTime) / 0.25);
    }

    const isSelected =
      !options?.isRecording &&
      options?.selection?.kind === 'arrow' &&
      options.selection.id === arrow.id;

    drawAnimatedArrow(
      ctx,
      arrow,
      from,
      to,
      canvasW,
      canvasH,
      animP,
      exitAlpha,
      config.visualStyle,
      isSelected
    );
  }

  // 3. Render Animated Image Frames
  for (const frame of frames) {
    if (!frame.visible) continue;
    if (currentTime < frame.startTime || currentTime > frame.endTime) continue;

    const animP =
      frame.animDuration > 0.02
        ? Math.min(1, (currentTime - frame.startTime) / frame.animDuration)
        : 1;
    const scale = 0.2 + 0.8 * easeOutBack(animP);
    let exitAlpha = 1;
    if (frame.endTime < config.duration - 0.05 && frame.endTime - currentTime < 0.25) {
      exitAlpha = Math.max(0, (frame.endTime - currentTime) / 0.25);
    }
    const alpha = Math.min(1, animP * 2.2) * exitAlpha;

    const cx = frame.x * canvasW;
    const cy = frame.y * canvasH;
    const radius = (frame.size * minDim) / 2;
    const borderPx = Math.max(0, (frame.borderWidth ?? 3) * 1.2 * s);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Subtle elevation shadow (avoid heavy shadow in transparent WebM mode for crisp alpha edges)
    ctx.save();
    if (config.bg.mode !== 'transparent') {
      ctx.shadowColor = palette.shadow;
      ctx.shadowBlur = (palette.glow ? 26 : 20) * s;
      ctx.shadowOffsetY = (palette.glow ? 0 : 7) * s;
    }
    ctx.fillStyle = palette.cardBg;
    traceShapePath(ctx, frame.shape, 0, 0, radius, s);
    ctx.fill();
    ctx.restore();

    // Inner clipped image or crisp built-in placeholder icon
    ctx.save();
    if (frame.shape === 'polaroid') {
      const iw = radius * 1.68;
      const ih = radius * 1.48;
      ctx.beginPath();
      ctx.roundRect(-iw / 2, -radius * 0.94, iw, ih, Math.max(2, 5 * s));
      ctx.clip();
      const loaded = frame.imageUrl ? imageCache.get(frame.imageUrl) : null;
      if (loaded) {
        drawCoverImage(ctx, loaded, -iw / 2, -radius * 0.94, iw, ih);
      } else {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(-iw / 2, -radius * 0.94, iw, ih);
        drawPlaceholderGraphic(
          ctx,
          frame.placeholderIcon,
          0,
          -radius * 0.18,
          radius * 0.82,
          frame.accentColor
        );
      }
    } else {
      const innerPad = Math.max(1.5 * s, borderPx * 0.85);
      traceShapePath(ctx, frame.shape, 0, 0, Math.max(8 * s, radius - innerPad), s);
      ctx.clip();
      const loaded = frame.imageUrl ? imageCache.get(frame.imageUrl) : null;
      if (loaded) {
        drawCoverImage(ctx, loaded, -radius * 1.15, -radius * 1.15, radius * 2.3, radius * 2.3);
      } else {
        ctx.fillStyle =
          config.visualStyle === 'cinema' || config.visualStyle === 'neon' ? '#0F172A' : '#F8FAFC';
        ctx.fillRect(-radius * 1.2, -radius * 1.2, radius * 2.4, radius * 2.4);
        drawPlaceholderGraphic(ctx, frame.placeholderIcon, 0, 0, radius, frame.accentColor);
      }
    }
    ctx.restore();

    // Sleek, exact scale-invariant outer border ring
    if (borderPx > 0.2) {
      ctx.strokeStyle = config.visualStyle === 'sketch' ? '#1E293B' : frame.accentColor;
      ctx.lineWidth = borderPx;
      traceShapePath(ctx, frame.shape, 0, 0, radius, s);
      ctx.stroke();

      if (config.visualStyle === 'sketch') {
        ctx.strokeStyle = frame.accentColor;
        ctx.lineWidth = Math.max(1, borderPx * 0.55);
        traceShapePath(ctx, frame.shape, 3 * s, -3 * s, radius, s);
        ctx.stroke();
      }
    }

    // Frame Caption label
    if (frame.caption.trim()) {
      const fontPx = Math.max(10, Math.round(25 * s));
      ctx.font = `600 ${fontPx}px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (frame.shape === 'polaroid') {
        ctx.fillStyle = '#1E293B';
        ctx.fillText(frame.caption, 0, radius * 0.82);
      } else {
        const textW = ctx.measureText(frame.caption).width;
        const boxW = textW + 24 * s;
        const boxH = fontPx + 14 * s;
        const boxY = radius + boxH * 0.5 + 10 * s;

        ctx.fillStyle = palette.captionBg;
        ctx.strokeStyle = palette.cardBorder;
        ctx.lineWidth = Math.max(1, 1.5 * s);
        ctx.beginPath();
        ctx.roundRect(-boxW / 2, boxY - boxH / 2, boxW, boxH, Math.max(4, 10 * s));
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = palette.captionColor;
        ctx.fillText(frame.caption, 0, boxY + 0.5 * s);
      }
    }

    // Editor selection or pending-arrow highlight ring (NEVER rendered during export)
    if (!options?.isRecording) {
      const isSelected = options?.selection?.kind === 'frame' && options.selection.id === frame.id;
      const isArrowOrigin = options?.pendingArrowFromId === frame.id;
      if (isSelected || isArrowOrigin) {
        ctx.strokeStyle = isArrowOrigin ? '#16A34A' : '#2563EB';
        ctx.lineWidth = Math.max(1.8, 3 * s);
        ctx.setLineDash([8 * s, 6 * s]);
        traceShapePath(ctx, frame.shape, 0, 0, radius + 11 * s, s);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // 4. Render Timeline-Animated Text Layers
  for (const txt of texts) {
    if (!txt.visible || !txt.text.trim()) continue;
    if (currentTime < txt.startTime || currentTime > txt.endTime) continue;

    const animP =
      txt.animDuration > 0.02
        ? Math.min(1, (currentTime - txt.startTime) / txt.animDuration)
        : 1;
    let exitAlpha = 1;
    if (txt.endTime < config.duration - 0.05 && txt.endTime - currentTime < 0.25) {
      exitAlpha = Math.max(0, (txt.endTime - currentTime) / 0.25);
    }

    const tx = txt.x * canvasW;
    const ty = txt.y * canvasH;
    const scaledFont = Math.max(12, Math.round(txt.fontSize * 1.45 * s));

    let visibleText = txt.text;
    let offsetY = 0;
    let scale = 1;
    let alpha = exitAlpha;

    if (txt.anim === 'typewriter') {
      const chars = Math.max(1, Math.ceil(txt.text.length * Math.min(1, animP)));
      visibleText = txt.text.slice(0, chars);
    } else if (txt.anim === 'slide-up') {
      const e = easeOutCubic(animP);
      offsetY = (1 - e) * 34 * s;
      alpha *= e;
    } else if (txt.anim === 'pop') {
      scale = 0.35 + 0.65 * easeOutBack(animP);
      alpha *= Math.min(1, animP * 2);
    } else {
      alpha *= easeOutCubic(animP);
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(tx, ty + offsetY);
    ctx.scale(scale, scale);
    ctx.font = `700 ${scaledFont}px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const measured = ctx.measureText(visibleText);
    const padX = Math.round(scaledFont * 0.55);
    const padY = Math.round(scaledFont * 0.32);
    const boxW = measured.width + padX * 2;
    const boxH = scaledFont + padY * 2;

    if (txt.useBgBox) {
      ctx.fillStyle = txt.bgColor;
      if (config.bg.mode !== 'transparent') {
        ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
        ctx.shadowBlur = 16 * s;
      }
      ctx.beginPath();
      ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, Math.max(5, 12 * s));
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.fillStyle = txt.color;
    ctx.fillText(visibleText, 0, 1 * s);

    if (
      !options?.isRecording &&
      options?.selection?.kind === 'text' &&
      options.selection.id === txt.id
    ) {
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = Math.max(1.5, 2.5 * s);
      ctx.setLineDash([7 * s, 5 * s]);
      ctx.strokeRect(-boxW / 2 - 8 * s, -boxH / 2 - 8 * s, boxW + 16 * s, boxH + 16 * s);
    }

    ctx.restore();
  }
}

export interface FlowRecordedVideo {
  blob: Blob;
  filename: string;
  mimeType: string;
}

/**
 * Picks crisp High-Profile H.264 or VP9 codecs first so vector lines, thin borders,
 * and photos stay razor-sharp without legacy H.264 Baseline smearing.
 */
function pickFlowVideoMime(needAlpha: boolean): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') return { mimeType: 'video/webm', ext: 'webm' };
  const candidates = needAlpha
    ? [
        { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
        { mimeType: 'video/webm', ext: 'webm' },
      ]
    : [
        { mimeType: 'video/mp4;codecs=avc1.640032', ext: 'mp4' },
        { mimeType: 'video/mp4;codecs=avc1.64002A', ext: 'mp4' },
        { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
        { mimeType: 'video/mp4', ext: 'mp4' },
        { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
        { mimeType: 'video/webm', ext: 'webm' },
      ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', ext: 'webm' };
}

export function recordFlowTimelineVideo(
  frames: FlowFrameNode[],
  arrows: FlowArrowLink[],
  texts: FlowTextLayer[],
  config: FlowProjectConfig,
  imageCache: Map<string, HTMLImageElement>,
  onProgress: (pct: number, currentSec: number) => void
): Promise<FlowRecordedVideo> {
  return new Promise((resolve, reject) => {
    const { width, height } = getFlowCanvasSize(config.aspect);
    const recCanvas = document.createElement('canvas');
    recCanvas.width = width;
    recCanvas.height = height;
    // Temporarily mount offscreen in DOM so browser GPU compositor captures crisp unthrottled 1080p frames
    recCanvas.style.position = 'fixed';
    recCanvas.style.left = '-99999px';
    recCanvas.style.top = '0';
    recCanvas.style.pointerEvents = 'none';
    document.body.appendChild(recCanvas);

    const cleanupCanvas = () => {
      if (recCanvas.parentNode) recCanvas.parentNode.removeChild(recCanvas);
    };

    const ctx = recCanvas.getContext('2d', { alpha: true });
    if (!ctx) {
      cleanupCanvas();
      reject(new Error('Canvas context unavailable'));
      return;
    }

    if (typeof recCanvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      cleanupCanvas();
      reject(new Error('Video recording is not supported in this browser.'));
      return;
    }

    const needAlpha = config.bg.mode === 'transparent';
    const { mimeType, ext } = pickFlowVideoMime(needAlpha);
    const targetFps = config.fps || 30;
    const stream = recCanvas.captureStream(targetFps);
    const videoTrack = stream.getVideoTracks()[0] as MediaStreamTrack & {
      requestFrame?: () => void;
    };

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: 18_000_000,
      });
    } catch (err) {
      stream.getTracks().forEach((t) => t.stop());
      cleanupCanvas();
      reject(err instanceof Error ? err : new Error('Failed to start recorder'));
      return;
    }

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = () => {
      stream.getTracks().forEach((t) => t.stop());
      cleanupCanvas();
      reject(new Error('Video recording failed'));
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      cleanupCanvas();
      const finalType = mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: finalType });
      const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '-');
      resolve({
        blob,
        filename: `diagram-broll-1080p-${stamp}.${ext}`,
        mimeType: finalType,
      });
    };

    // Draw clean Full-HD frame 0 before starting recorder
    renderFlowFrame(ctx, width, height, frames, arrows, texts, config, 0, imageCache, {
      isRecording: true,
    });
    videoTrack?.requestFrame?.();

    recorder.start(250);
    const durationMs = Math.max(1000, config.duration * 1000);

    // Give encoder 90ms to lock a sharp Full-HD keyframe before advancing timeline
    setTimeout(() => {
      const startPerf = performance.now();

      const step = (now: number) => {
        const elapsedMs = now - startPerf;
        const elapsedSec = Math.min(config.duration, elapsedMs / 1000);
        renderFlowFrame(ctx, width, height, frames, arrows, texts, config, elapsedSec, imageCache, {
          isRecording: true,
        });
        videoTrack?.requestFrame?.();
        onProgress(Math.min(100, Math.round((elapsedMs / durationMs) * 100)), elapsedSec);

        if (elapsedMs < durationMs) {
          requestAnimationFrame(step);
        } else {
          setTimeout(() => {
            if (recorder.state !== 'inactive') recorder.stop();
          }, 160);
        }
      };

      requestAnimationFrame(step);
    }, 90);
  });
}
