import {
  EntityFrameState,
  RaceRenderState,
  RaceTemplateId,
  RaceTemplateRenderer,
  RaceThemeMode,
} from '../../types/raceStory';
import { drawCrown, drawStickman } from './stickman';

// ============================================================================
// Shared Theme & Drawing Utilities for All 32 Modular Templates
// ============================================================================

interface ThemeColors {
  bgTop: string;
  bgBottom: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  muted: string;
  border: string;
  ink: string;
  grid: string;
}

export function getThemePalette(theme: RaceThemeMode): ThemeColors {
  if (theme === 'light') {
    return {
      bgTop: '#E2ECFA',
      bgBottom: '#F8FAFC',
      surface: 'rgba(255, 255, 255, 0.9)',
      surfaceAlt: 'rgba(241, 245, 249, 0.92)',
      text: '#0F172A',
      muted: '#475569',
      border: 'rgba(15, 23, 42, 0.14)',
      ink: '#0F172A',
      grid: 'rgba(15, 23, 42, 0.08)',
    };
  }
  if (theme === 'colorful') {
    return {
      bgTop: '#1E1B4B',
      bgBottom: '#0F172A',
      surface: 'rgba(30, 27, 75, 0.78)',
      surfaceAlt: 'rgba(49, 46, 129, 0.65)',
      text: '#FFFFFF',
      muted: '#CBD5E1',
      border: 'rgba(199, 210, 254, 0.22)',
      ink: '#F8FAFC',
      grid: 'rgba(165, 180, 252, 0.12)',
    };
  }
  // dark (default)
  return {
    bgTop: '#0B1120',
    bgBottom: '#131D33',
    surface: 'rgba(15, 23, 42, 0.85)',
    surfaceAlt: 'rgba(30, 41, 59, 0.76)',
    text: '#F8FAFC',
    muted: '#94A3B8',
    border: 'rgba(148, 163, 184, 0.18)',
    ink: '#F8FAFC',
    grid: 'rgba(148, 163, 184, 0.09)',
  };
}

function formatVal(val: number, suffix: string): string {
  const rounded = val >= 100 ? Math.round(val).toLocaleString() : val >= 10 ? val.toFixed(1) : val.toFixed(1);
  return `${rounded}${suffix}`;
}

function drawSkyBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  top: string,
  bottom: string,
  time: number,
  stars = false,
  clouds = true
) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (stars) {
    ctx.save();
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 197.3 + 43) % 1000) / 1000 * w;
      const sy = ((i * 83.7 + 19) % 580) / 1000 * h;
      const r = (i % 3) * 0.8 + 1;
      const tw = 0.35 + 0.55 * Math.abs(Math.sin(time * 1.4 + i * 1.7));
      ctx.fillStyle = `rgba(255,255,255,${tw.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (clouds) {
    ctx.save();
    ctx.fillStyle = stars ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.38)';
    for (let i = 0; i < 5; i++) {
      const speed = 10 + i * 5;
      const cx = (((i * 420 + time * speed) % (w + 340)) - 170);
      const cy = h * (0.14 + (i % 3) * 0.09);
      const cw = 90 + (i % 3) * 35;
      ctx.beginPath();
      ctx.arc(cx, cy, cw * 0.32, 0, Math.PI * 2);
      ctx.arc(cx + cw * 0.28, cy - cw * 0.1, cw * 0.38, 0, Math.PI * 2);
      ctx.arc(cx + cw * 0.58, cy, cw * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawEntityTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ent: EntityFrameState,
  state: RaceRenderState,
  align: CanvasTextAlign = 'center'
) {
  const showVal = state.settings.showValues;
  const label = ent.config.displayName;
  const valStr = formatVal(ent.value, state.settings.valueSuffix);
  const fSize = state.isVertical ? 18 : 20;

  ctx.save();
  ctx.font = `700 ${fSize}px ${state.fontFamily}`;
  const text = showVal ? `${label} · ${valStr}` : label;
  const tw = ctx.measureText(text).width;
  const padX = 12;
  const bw = tw + padX * 2;
  const bh = fSize + 14;
  const bx = align === 'center' ? x - bw * 0.5 : align === 'left' ? x : x - bw;
  const by = y - bh * 0.5;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.strokeStyle = ent.config.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + bw * 0.5, by + bh * 0.5 + 1);
  ctx.restore();
}

function drawSpeedBurst(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, strength: number) {
  if (strength <= 0.02) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = strength * 0.85;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const oy = (i - 2.5) * 14;
    const len = (36 + (i % 3) * 26) * strength;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x - 18, y + oy);
    ctx.lineTo(x - 18 - len, y + oy);
    ctx.stroke();
  }
  ctx.restore();
}

function activeVisibleEntities(state: RaceRenderState): EntityFrameState[] {
  return state.entities.filter((e) => e.visible);
}

// ============================================================================
// 1. MOUNTAIN CLIMB — Snowy peak with summit flag, ridges & slipping falls
// ============================================================================
const renderMountainClimb: RaceTemplateRenderer = (ctx, state, time) => {
  const { width: w, height: h, theme, isVertical } = state;
  const pal = getThemePalette(theme);

  drawSkyBackdrop(
    ctx,
    w,
    h,
    theme === 'light' ? '#7DD3FC' : theme === 'colorful' ? '#312E81' : '#0B1528',
    theme === 'light' ? '#F0F9FF' : theme === 'colorful' ? '#7C3AED' : '#1E293B',
    time,
    theme !== 'light',
    true
  );

  // Distant parallax mountain range
  ctx.save();
  ctx.fillStyle = theme === 'light' ? '#CBD5E1' : 'rgba(51, 65, 85, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(w * 0.18, h * 0.54);
  ctx.lineTo(w * 0.36, h * 0.72);
  ctx.lineTo(w * 0.68, h * 0.48);
  ctx.lineTo(w * 0.88, h * 0.66);
  ctx.lineTo(w, h * 0.56);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Main Hero Mountain Geometry
  const peakX = w * 0.5;
  const peakY = h * (isVertical ? 0.22 : 0.21);
  const baseY = h * 0.88;
  const halfBase = w * (isVertical ? 0.46 : 0.42);

  // Left sunlit face & right shadowed face
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(peakX, peakY);
  ctx.lineTo(peakX - halfBase, baseY);
  ctx.lineTo(peakX, baseY);
  ctx.closePath();
  ctx.fillStyle = theme === 'light' ? '#64748B' : '#334155';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(peakX, peakY);
  ctx.lineTo(peakX + halfBase, baseY);
  ctx.lineTo(peakX, baseY);
  ctx.closePath();
  ctx.fillStyle = theme === 'light' ? '#475569' : '#1E293B';
  ctx.fill();

  // Snow cap
  const snowH = (baseY - peakY) * 0.28;
  const snowHalf = halfBase * 0.28;
  ctx.beginPath();
  ctx.moveTo(peakX, peakY);
  ctx.lineTo(peakX - snowHalf, peakY + snowH);
  ctx.lineTo(peakX - snowHalf * 0.45, peakY + snowH * 0.84);
  ctx.lineTo(peakX, peakY + snowH * 1.06);
  ctx.lineTo(peakX + snowHalf * 0.48, peakY + snowH * 0.82);
  ctx.lineTo(peakX + snowHalf, peakY + snowH);
  ctx.closePath();
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();

  // Altitude contour lines
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 8]);
  for (let i = 1; i <= 4; i++) {
    const frac = i / 5;
    const ly = baseY - (baseY - peakY) * frac;
    const span = halfBase * (1 - frac);
    ctx.beginPath();
    ctx.moveTo(peakX - span, ly);
    ctx.lineTo(peakX + span, ly);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Ground snowfield
  ctx.fillStyle = theme === 'light' ? '#E2E8F0' : '#0F172A';
  ctx.fillRect(0, baseY, w, h - baseY);

  // Summit Flag fluttering
  const wave = Math.sin(time * 7) * 5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(peakX, peakY);
  ctx.lineTo(peakX, peakY - 58);
  ctx.stroke();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(peakX + 2, peakY - 56);
  ctx.quadraticCurveTo(peakX + 26, peakY - 52 + wave, peakX + 48, peakY - 46 - wave * 0.6);
  ctx.lineTo(peakX + 44, peakY - 28 - wave * 0.5);
  ctx.quadraticCurveTo(peakX + 22, peakY - 34 + wave, peakX + 2, peakY - 32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Draw Stickmen climbing the mountain slopes
  const ents = activeVisibleEntities(state);
  const total = Math.max(1, ents.length);
  ents.forEach((ent, idx) => {
    const frac = ent.isEliminated ? 0.02 : Math.max(0.03, Math.min(0.96, ent.normalized));
    const py = baseY - frac * (baseY - peakY - 36);
    const maxSpanAtY = halfBase * (1 - frac * 0.82);
    const laneSlot = total === 1 ? 0 : (idx / (total - 1)) * 2 - 1; // -1..1
    const px = peakX + laneSlot * maxSpanAtY * 0.72 + ent.config.startOffset * 1.4;
    ent.screenX = px;
    ent.screenY = py - 35;

    // Climbing rope line from base
    ctx.save();
    ctx.strokeStyle = ent.config.color;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(peakX + laneSlot * halfBase * 0.72, baseY);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.restore();

    const pose =
      ent.isEliminated
        ? 'eliminated'
        : ent.velocity < -0.025
        ? 'fall'
        : ent.velocity > 0.015
        ? 'climb'
        : ent.pose;

    drawStickman(ctx, {
      x: px,
      y: py,
      scale: (isVertical ? 0.85 : 1.0) * ent.debutProgress,
      pose,
      time,
      config: ent.config,
      facing: laneSlot <= 0 ? 1 : -1,
      isLeader: ent.isLeader,
      eliminatedAge: ent.eliminatedAge,
      logoImage: state.logoImages[ent.name],
      inkColor: pal.ink,
      highlightRing: state.activeEvent?.entityName === ent.name,
    });

    drawEntityTag(ctx, px, py + 24, ent, state);
  });
};

// ============================================================================
// 2. LADDER CLIMB (سیڑھی چڑھنا) — Tall parallel ladders into the clouds
// ============================================================================
const renderLadderClimb: RaceTemplateRenderer = (ctx, state, time) => {
  const { width: w, height: h, theme, isVertical } = state;
  const pal = getThemePalette(theme);

  drawSkyBackdrop(
    ctx,
    w,
    h,
    theme === 'light' ? '#60A5FA' : theme === 'colorful' ? '#1E1B4B' : '#090F1E',
    theme === 'light' ? '#DBEAFE' : theme === 'colorful' ? '#4C1D95' : '#1E293B',
    time,
    theme !== 'light',
    true
  );

  const floorY = h * 0.89;
  const topY = h * 0.2;
  ctx.fillStyle = theme === 'light' ? '#CBD5E1' : '#0F172A';
  ctx.fillRect(0, floorY, w, h - floorY);

  // Top golden clouds finish platform
  ctx.save();
  ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
  ctx.fillRect(w * 0.06, topY - 12, w * 0.88, 12);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.06, topY);
  ctx.lineTo(w * 0.94, topY);
  ctx.stroke();
  ctx.restore();

  const ents = activeVisibleEntities(state);
  const count = Math.max(1, ents.length);
  const marginX = w * 0.11;
  const usableW = w - marginX * 2;
  const ladderW = Math.min(72, usableW / Math.max(2, count) * 0.52);

  ents.forEach((ent, i) => {
    const cx = count === 1 ? w * 0.5 : marginX + (usableW * i) / (count - 1);
    const ladderTop = topY;

    // Draw wooden/steel parallel ladder rails
    ctx.save();
    ctx.strokeStyle = theme === 'light' ? '#92400E' : '#D97706';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - ladderW * 0.5, floorY);
    ctx.lineTo(cx - ladderW * 0.5, ladderTop);
    ctx.moveTo(cx + ladderW * 0.5, floorY);
    ctx.lineTo(cx + ladderW * 0.5, ladderTop);
    ctx.stroke();

    // Rungs
    const rungCount = 15;
    ctx.strokeStyle = theme === 'light' ? '#B45309' : '#F59E0B';
    ctx.lineWidth = 4;
    for (let r = 1; r <= rungCount; r++) {
      const ry = floorY - ((floorY - ladderTop) * r) / (rungCount + 1);
      ctx.beginPath();
      ctx.moveTo(cx - ladderW * 0.5, ry);
      ctx.lineTo(cx + ladderW * 0.5, ry);
      ctx.stroke();
    }
    ctx.restore();

    // Stickman position on ladder
    const frac = ent.isEliminated ? 0 : Math.max(0.02, Math.min(0.98, ent.normalized));
    const py = floorY - frac * (floorY - ladderTop - 26);
    ent.screenX = cx;
    ent.screenY = py - 36;

    // Highlight climbed portion glow
    ctx.save();
    ctx.fillStyle = ent.config.color;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(cx - ladderW * 0.45, py, ladderW * 0.9, floorY - py);
    ctx.restore();

    const pose = ent.isEliminated
      ? 'eliminated'
      : ent.velocity < -0.025
      ? 'fall'
      : Math.abs(ent.velocity) > 0.004
      ? 'climb'
      : ent.pose;

    drawStickman(ctx, {
      x: cx,
      y: py,
      scale: (isVertical ? 0.85 : 1.0) * ent.debutProgress,
      pose,
      time,
      config: ent.config,
      isLeader: ent.isLeader,
      eliminatedAge: ent.eliminatedAge,
      logoImage: state.logoImages[ent.name],
      inkColor: pal.ink,
      showShadow: false,
      highlightRing: state.activeEvent?.entityName === ent.name,
    });

    drawEntityTag(ctx, cx, floorY + 34, ent, state);
  });
};

// ============================================================================
// 3. RACE TRACK — Multi-lane Olympic sprint with speed bursts & leader crown
// ============================================================================
const renderRaceTrack: RaceTemplateRenderer = (ctx, state, time) => {
  const { width: w, height: h, theme, isVertical } = state;
  const pal = getThemePalette(theme);

  // Stadium backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, theme === 'light' ? '#0F766E' : '#0A192F');
  bg.addColorStop(0.28, theme === 'light' ? '#15803D' : '#0F291E');
  bg.addColorStop(1, theme === 'light' ? '#166534' : '#091811');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const trackTop = h * 0.23;
  const trackBottom = h * 0.88;
  const trackH = trackBottom - trackTop;
  const startX = w * (isVertical ? 0.14 : 0.11);
  const finishX = w * (isVertical ? 0.86 : 0.88);

  // Terracotta / athletic red-slate running track surface
  ctx.fillStyle = theme === 'light' ? '#C2410C' : '#7C2D12';
  ctx.beginPath();
  ctx.roundRect(startX - 50, trackTop, finishX - startX + 120, trackH, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Distance tick markers (25%, 50%, 75%)
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 10]);
  for (let m = 1; m <= 3; m++) {
    const mx = startX + ((finishX - startX) * m) / 4;
    ctx.beginPath();
    ctx.moveTo(mx, trackTop);
    ctx.lineTo(mx, trackBottom);
    ctx.stroke();
  }
  ctx.restore();

  // Checkered Finish Line
  const sq = 16;
  const rows = Math.ceil(trackH / sq);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#0F172A';
      ctx.fillRect(finishX + c * sq, trackTop + r * sq, sq, Math.min(sq, trackBottom - (trackTop + r * sq)));
    }
  }

  // Lanes & runners
  const ents = activeVisibleEntities(state);
  const laneCount = Math.max(1, ents.length);
  const laneH = trackH / laneCount;

  ents.forEach((ent, i) => {
    const lyTop = trackTop + i * laneH;
    const lyMid = lyTop + laneH * 0.72;

    if (i > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(startX - 40, lyTop);
      ctx.lineTo(finishX + 34, lyTop);
      ctx.stroke();
    }

    // Lane number
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = `800 ${Math.min(28, laneH * 0.4)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(String(i + 1), startX - 18, lyMid - 6);

    const frac = ent.isEliminated ? 0.04 : Math.max(0.02, Math.min(0.97, ent.normalized));
    const px = startX + frac * (finishX - startX - 24) + ent.config.startOffset;
    ent.screenX = px;
    ent.screenY = lyMid - 34;

    // Progress ribbon behind runner
    const ribGrad = ctx.createLinearGradient(startX, 0, px, 0);
    ribGrad.addColorStop(0, 'rgba(255,255,255,0.02)');
    ribGrad.addColorStop(1, ent.config.color);
    ctx.fillStyle = ribGrad;
    ctx.globalAlpha = 0.42;
    ctx.fillRect(startX, lyTop + laneH * 0.25, Math.max(0, px - startX), laneH * 0.5);
    ctx.globalAlpha = 1;

    // Overtake speed burst streaks!
    if (ent.justOvertook > 0.05) {
      drawSpeedBurst(ctx, px, lyMid - 30, '#FACC15', ent.justOvertook);
    }

    const pose = ent.isEliminated
      ? 'eliminated'
      : ent.velocity < -0.02
      ? 'sad'
      : ent.justOvertook > 0.25
      ? 'celebrate'
      : 'run';

    const charScale = Math.min(1.02, Math.max(0.55, laneH / 108));
    drawStickman(ctx, {
      x: px,
      y: lyMid,
      scale: charScale * ent.debutProgress,
      pose,
      time,
      config: ent.config,
      facing: 1,
      isLeader: ent.isLeader,
      eliminatedAge: ent.eliminatedAge,
      logoImage: state.logoImages[ent.name],
      inkColor: '#FFFFFF',
      highlightRing: state.activeEvent?.entityName === ent.name,
    });

    drawEntityTag(ctx, Math.min(w - 110, px + 34), lyMid - 28 * charScale, ent, state, 'left');
  });

  void pal;
};

// ============================================================================
// 4. CITY SKYLINE — Growing/collapsing towers + decade-shifting sky atmosphere
// ============================================================================
const renderCitySkyline: RaceTemplateRenderer = (ctx, state, time) => {
  const { width: w, height: h, isVertical } = state;

  // Dynamic sky mood driven by decade!
  const decadePhase = ((state.currentYear - 1980) % 40) / 40;
  let skyTop = '#0F172A';
  let skyBot = '#312E81';
  let isNight = true;
  if (state.theme === 'light') {
    skyTop = '#38BDF8';
    skyBot = '#FEF3C7';
    isNight = false;
  } else if (decadePhase < 0.25) {
    // 1980s/90s warm dusk
    skyTop = '#1E1B4B';
    skyBot = '#9D174D';
  } else if (decadePhase < 0.5) {
    // 2000s golden dawn
    skyTop = '#0C4A6E';
    skyBot = '#D97706';
    isNight = false;
  } else if (decadePhase < 0.75) {
    // 2010s crisp bright skyline
    skyTop = '#1D4ED8';
    skyBot = '#7DD3FC';
    isNight = false;
  } else {
    // 2020s cyber twilight
    skyTop = '#090D1F';
    skyBot = '#3B0764';
    isNight = true;
  }

  drawSkyBackdrop(ctx, w, h, skyTop, skyBot, time, isNight, true);

  // Sun or Moon orb
  const orbX = w * (0.18 + decadePhase * 0.64);
  const orbY = h * 0.27;
  ctx.save();
  ctx.fillStyle = isNight ? '#F8FAFC' : '#FDE047';
  ctx.shadowColor = isNight ? '#93C5FD' : '#F59E0B';
  ctx.shadowBlur = 45;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Background silhouette skyline
  const groundY = h * 0.88;
  ctx.fillStyle = isNight ? 'rgba(15, 23, 42, 0.7)' : 'rgba(30, 41, 59, 0.25)';
  for (let b = 0; b < 22; b++) {
    const bx = (w / 22) * b;
    const bh = 80 + ((b * 73) % 190);
    ctx.fillRect(bx, groundY - bh, w / 22 + 2, bh);
  }

  // Asphalt street
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3;
  ctx.setLineDash([28, 22]);
  ctx.beginPath();
  ctx.moveTo(0, groundY + 34);
  ctx.lineTo(w, groundY + 34);
  ctx.stroke();
  ctx.setLineDash([]);

  // Entity Skyscrapers
  const ents = activeVisibleEntities(state);
  const count = Math.max(1, ents.length);
  const padX = w * 0.08;
  const slotW = (w - padX * 2) / count;
  const maxBldH = h * 0.56;

  ents.forEach((ent, i) => {
    const cx = padX + slotW * (i + 0.5);
    const bw = Math.min(138, slotW * 0.68);
    const bh = ent.isEliminated ? 18 : Math.max(46, ent.normalized * maxBldH);
    const bx = cx - bw * 0.5;
    const by = groundY - bh;

    ent.screenX = cx;
    ent.screenY = by - 30;

    // Building shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(bx + 10, by + 10, bw, bh - 10);

    // Main tower facade
    const bGrad = ctx.createLinearGradient(bx, by, bx + bw, groundY);
    bGrad.addColorStop(0, ent.config.color);
    bGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, [10, 10, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Lit skyscraper windows grid
    if (!ent.isEliminated) {
      const cols = Math.max(2, Math.floor(bw / 24));
      const rows = Math.max(1, Math.floor((bh - 20) / 22));
      const winW = (bw - 20) / cols - 6;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const lit = ((r * 7 + c * 13 + i * 5) % 5) !== 0;
          ctx.fillStyle = lit
            ? isNight
              ? 'rgba(254, 240, 138, 0.85)'
              : 'rgba(255, 255, 255, 0.65)'
            : 'rgba(15, 23, 42, 0.45)';
          ctx.fillRect(bx + 12 + c * (winW + 6), by + 14 + r * 22, winW, 12);
        }
      }
      // Roof spire for leader
      if (ent.isLeader) {
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx, by);
        ctx.lineTo(cx, by - 40);
        ctx.stroke();
      }
    } else {
      // Crumbling rubble stones
      ctx.fillStyle = '#475569';
      for (let r = 0; r < 6; r++) {
        ctx.fillRect(bx + r * (bw / 6), groundY - 12 - (r % 3) * 6, bw / 7, 14);
      }
    }

    // Stickman standing heroically on the rooftop!
    drawStickman(ctx, {
      x: cx,
      y: by,
      scale: (isVertical ? 0.72 : 0.86) * ent.debutProgress,
      pose: ent.isEliminated ? 'eliminated' : ent.pose,
      time,
      config: ent.config,
      isLeader: ent.isLeader,
      eliminatedAge: ent.eliminatedAge,
      logoImage: state.logoImages[ent.name],
      inkColor: '#FFFFFF',
      highlightRing: state.activeEvent?.entityName === ent.name,
    });

    drawEntityTag(ctx, cx, groundY + 34, ent, state);
  });
};

// ============================================================================
// 5. MONEY COIN PILE — Gleaming gold coin towers + reacting stickman beside it
// ============================================================================
const renderMoneyPile: RaceTemplateRenderer = (ctx, state, time) => {
  const { width: w, height: h, theme, isVertical } = state;
  const pal = getThemePalette(theme);

  drawSkyBackdrop(
    ctx,
    w,
    h,
    theme === 'light' ? '#FEFCE8' : theme === 'colorful' ? '#1E1B4B' : '#0B1120',
    theme === 'light' ? '#FEF3C7' : theme === 'colorful' ? '#312E81' : '#1E293B',
    time,
    false,
    false
  );

  const floorY = h * 0.87;
  ctx.fillStyle = theme === 'light' ? '#E2E8F0' : '#0F172A';
  ctx.fillRect(0, floorY, w, h - floorY);
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(w, floorY);
  ctx.stroke();

  const ents = activeVisibleEntities(state);
  const count = Math.max(1, ents.length);
  const padX = w * 0.08;
  const slotW = (w - padX * 2) / count;
  const maxPileH = h * 0.56;

  ents.forEach((ent, i) => {
    const cx = padX + slotW * (i + 0.5);
    const coinRx = Math.min(54, slotW * 0.26);
    const coinRy = coinRx * 0.28;
    const coinThick = 11;
    const pileH = ent.isEliminated ? 0 : Math.max(14, ent.normalized * maxPileH);
    const coinCount = Math.max(1, Math.round(pileH / coinThick));
    const pileX = cx - coinRx * 0.42;

    ent.screenX = cx;
    ent.screenY = floorY - pileH * 0.6;

    // Draw stacked gleaming gold coins
    if (!ent.isEliminated) {
      for (let c = 0; c < coinCount; c++) {
        const cy = floorY - 6 - c * coinThick;
        // Coin rim
        ctx.fillStyle = c % 2 === 0 ? '#D97706' : '#B45309';
        ctx.beginPath();
        ctx.ellipse(pileX, cy, coinRx, coinRy, 0, 0, Math.PI * 2);
        ctx.fill();

        // Top gold face
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.ellipse(pileX, cy - 4, coinRx, coinRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      // Subtle $ glint on top coin
      const topY = floorY - 10 - coinCount * coinThick;
      ctx.fillStyle = '#92400E';
      ctx.font = `800 ${Math.max(12, coinRx * 0.45)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('$', pileX, topY + 5);
    }

    // Stickman standing right next to its coin pile reacting!
    const stickX = cx + coinRx * 0.95;
    drawStickman(ctx, {
      x: stickX,
      y: floorY,
      scale: (isVertical ? 0.84 : 1.0) * ent.debutProgress,
      pose: ent.isEliminated ? 'eliminated' : ent.pose,
      time,
      config: ent.config,
      facing: -1,
      isLeader: ent.isLeader,
      eliminatedAge: ent.eliminatedAge,
      logoImage: state.logoImages[ent.name],
      inkColor: pal.ink,
      highlightRing: state.activeEvent?.entityName === ent.name,
    });

    drawEntityTag(ctx, cx, floorY + 34, ent, state);
  });
};

// ============================================================================
// 6. SPORTS SCOREBOARD — Sliding rows, rank arrows, breaking ticker & mini stickman
// ============================================================================
const renderSportsScoreboard: RaceTemplateRenderer = (ctx, state, time) => {
  const { width: w, height: h, theme, isVertical } = state;
  const pal = getThemePalette(theme);

  drawSkyBackdrop(
    ctx,
    w,
    h,
    theme === 'light' ? '#F1F5F9' : '#060B17',
    theme === 'light' ? '#E2E8F0' : '#0F172A',
    time,
    false,
    false
  );

  // Subtle stadium floodlight glow
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.12, 20, w * 0.5, h * 0.12, w * 0.6);
  glow.addColorStop(0, 'rgba(59, 130, 246, 0.22)');
  glow.addColorStop(1, 'rgba(59, 130, 246, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const boardX = w * (isVertical ? 0.05 : 0.09);
  const boardW = w - boardX * 2;
  const boardTop = h * 0.21;
  const tickerH = 54;
  const boardBottom = h - tickerH - 36;
  const boardH = boardBottom - boardTop;

  // Scoreboard metallic bezel
  ctx.fillStyle = pal.surface;
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(boardX, boardTop, boardW, boardH, 20);
  ctx.fill();
  ctx.stroke();

  const ents = activeVisibleEntities(state);
  const count = Math.max(1, ents.length);
  const rowPad = 14;
  const rowH = Math.min(92, (boardH - rowPad * (count + 1)) / count);
  const barStartX = boardX + (isVertical ? 140 : 250);
  const barMaxW = boardW - (isVertical ? 235 : 395);

  ents.forEach((ent) => {
    const ry = boardTop + rowPad + (ent.smoothRank - 1) * (rowH + rowPad);
    const midY = ry + rowH * 0.5;
    const barW = ent.isEliminated ? 12 : Math.max(24, ent.normalized * barMaxW);

    ent.screenX = barStartX + barW * 0.5;
    ent.screenY = midY;

    // Row container
    ctx.save();
    ctx.fillStyle = ent.isLeader
      ? theme === 'light'
        ? 'rgba(254, 243, 199, 0.9)'
        : 'rgba(250, 204, 21, 0.12)'
      : pal.surfaceAlt;
    ctx.strokeStyle = ent.isLeader ? '#FACC15' : pal.border;
    ctx.lineWidth = ent.isLeader ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.roundRect(boardX + 16, ry, boardW - 32, rowH, 12);
    ctx.fill();
    ctx.stroke();

    // Rank badge number
    ctx.fillStyle = ent.isLeader ? '#FACC15' : pal.muted;
    ctx.font = `800 ${Math.min(30, rowH * 0.44)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`#${ent.rank}`, boardX + 52, midY);

    // Rank change arrow (▲ / ▼)
    const arrow = state.rankArrows.find((a) => a.entityName === ent.name);
    if (arrow && time - arrow.bornAt < 2.2) {
      const isUp = arrow.delta > 0;
      ctx.fillStyle = isUp ? '#22C55E' : '#EF4444';
      ctx.font = `800 18px "JetBrains Mono", monospace`;
      ctx.fillText(isUp ? '▲' : '▼', boardX + 88, midY);
    }

    // Entity Name
    ctx.fillStyle = pal.text;
    ctx.font = `700 ${Math.min(24, rowH * 0.34)}px ${state.fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillText(ent.config.displayName, boardX + (isVertical ? 104 : 112), midY);

    // Animated Progress Bar
    const barH = Math.max(22, rowH * 0.54);
    const barGrad = ctx.createLinearGradient(barStartX, 0, barStartX + barW, 0);
    barGrad.addColorStop(0, ent.config.color);
    barGrad.addColorStop(1, ent.isLeader ? '#FACC15' : ent.config.color);
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(barStartX, midY - barH * 0.5, barW, barH, 8);
    ctx.fill();

    // Mini Stickman riding the right tip of each bar!
    const stickScale = Math.min(0.68, rowH / 108);
    drawStickman(ctx, {
      x: barStartX + barW + 24,
      y: midY + rowH * 0.34,
      scale: stickScale * ent.debutProgress,
      pose: ent.isEliminated ? 'eliminated' : ent.justOvertook > 0.2 ? 'celebrate' : ent.pose,
      time,
      config: ent.config,
      facing: 1,
      isLeader: ent.isLeader,
      eliminatedAge: ent.eliminatedAge,
      logoImage: state.logoImages[ent.name],
      inkColor: pal.ink,
      showShadow: false,
      highlightRing: state.activeEvent?.entityName === ent.name,
    });

    // Live Value readout on right
    if (state.settings.showValues) {
      ctx.fillStyle = pal.text;
      ctx.font = `800 ${Math.min(26, rowH * 0.36)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'right';
      ctx.fillText(formatVal(ent.value, state.settings.valueSuffix), boardX + boardW - 30, midY);
    }
    ctx.restore();
  });

  // Breaking News Ticker at bottom!
  const tickY = h - tickerH;
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(0, tickY, isVertical ? 148 : 210, tickerH);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(isVertical ? 148 : 210, tickY, w - (isVertical ? 148 : 210), tickerH);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${isVertical ? 17 : 20}px ${state.displayFontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVE RACE', (isVertical ? 148 : 210) * 0.5, tickY + tickerH * 0.5);

  ctx.save();
  ctx.beginPath();
  ctx.rect(isVertical ? 156 : 220, tickY, w - (isVertical ? 164 : 230), tickerH);
  ctx.clip();
  const scrollX = w - ((time * 135) % (w + 1400));
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `600 ${isVertical ? 18 : 21}px ${state.fontFamily}`;
  ctx.textAlign = 'left';
  ctx.fillText(state.tickerText, scrollX, tickY + tickerH * 0.5 + 1);
  ctx.restore();
};

// ============================================================================
// GENERIC HIGH-CRAFT SCENE BUILDERS FOR TEMPLATES 7–32 (Every One Visually Distinct!)
// ============================================================================

/** Helper for vertical ascent scenes (Staircase, Rock Wall, Glass Elevators, Balloons, Rockets, Jets, Submarines) */
function makeVerticalScene(
  variant:
    | 'staircase'
    | 'rock-wall'
    | 'elevator'
    | 'balloon'
    | 'rockets'
    | 'submarine'
    | 'jets'
    | 'thermometer'
): RaceTemplateRenderer {
  return (ctx, state, time) => {
    const { width: w, height: h, theme, isVertical } = state;
    const pal = getThemePalette(theme);

    // Distinct atmospheric backdrop per template
    if (variant === 'rockets') {
      drawSkyBackdrop(ctx, w, h, '#020617', '#1E1B4B', time, true, false);
    } else if (variant === 'submarine') {
      drawSkyBackdrop(ctx, w, h, '#0284C7', '#082F49', time, false, false);
      // Underwater sonar rings + rising bubbles
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 2;
      for (let r = 1; r <= 4; r++) {
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.55, ((time * 70 + r * 140) % 520), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(186, 230, 253, 0.3)';
      for (let b = 0; b < 24; b++) {
        const bx = ((b * 97) % 100) / 100 * w;
        const by = h - (((time * 55 + b * 67) % h));
        ctx.beginPath();
        ctx.arc(bx, by, 3 + (b % 5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (variant === 'balloon' || variant === 'jets') {
      drawSkyBackdrop(
        ctx,
        w,
        h,
        theme === 'light' ? '#38BDF8' : '#0C4A6E',
        theme === 'light' ? '#E0F2FE' : '#1E293B',
        time,
        false,
        true
      );
    } else if (variant === 'rock-wall') {
      drawSkyBackdrop(ctx, w, h, '#1C1917', '#292524', time, false, false);
      // Geometric climbing wall panels & colorful plastic holds
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 140) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 60, h);
        ctx.stroke();
      }
      const holdColors = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#EC4899'];
      for (let i = 0; i < 48; i++) {
        const hx = ((i * 173 + 50) % 920) / 960 * w;
        const hy = h * 0.22 + ((i * 97) % 620) / 1000 * h;
        ctx.fillStyle = holdColors[i % holdColors.length];
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.ellipse(hx, hy, 9, 6, i, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      drawSkyBackdrop(ctx, w, h, pal.bgTop, pal.bgBottom, time, theme === 'dark', false);
    }

    const floorY = h * 0.88;
    const topY = h * 0.22;
    const usableH = floorY - topY;
    const ents = activeVisibleEntities(state);
    const count = Math.max(1, ents.length);
    const padX = w * 0.1;
    const usableW = w - padX * 2;

    // Ground platform
    ctx.fillStyle = variant === 'submarine' ? '#041C2C' : 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(0, floorY, w, h - floorY);

    ents.forEach((ent, i) => {
      const cx = count === 1 ? w * 0.5 : padX + (usableW * i) / (count - 1);
      const frac = ent.isEliminated ? 0 : Math.max(0.03, Math.min(0.96, ent.normalized));
      const py = floorY - frac * (usableH - 36);
      ent.screenX = cx;
      ent.screenY = py - 34;

      if (variant === 'staircase') {
        const steps = 10;
        const stepW = Math.min(110, usableW / count * 0.72);
        const reached = Math.max(1, Math.round(frac * steps));
        for (let s = 0; s < steps; s++) {
          const sy = floorY - ((s + 1) / steps) * (usableH - 36);
          ctx.fillStyle = s < reached ? ent.config.color : 'rgba(148,163,184,0.16)';
          ctx.globalAlpha = s < reached ? 0.85 : 0.45;
          ctx.fillRect(cx - stepW * 0.5 + s * 2, sy, stepW - s * 4, (usableH - 36) / steps - 3);
        }
        ctx.globalAlpha = 1;
      } else if (variant === 'elevator') {
        const shaftW = Math.min(96, usableW / count * 0.65);
        // Glass shaft
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - shaftW * 0.5, topY, shaftW, usableH);
        // Cable
        ctx.strokeStyle = '#94A3B8';
        ctx.beginPath();
        ctx.moveTo(cx, topY);
        ctx.lineTo(cx, py - 88);
        ctx.stroke();
        // Elevator cabin
        ctx.fillStyle = 'rgba(30, 41, 59, 0.78)';
        ctx.strokeStyle = ent.config.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(cx - shaftW * 0.46, py - 92, shaftW * 0.92, 96, 10);
        ctx.fill();
        ctx.stroke();
      } else if (variant === 'balloon') {
        const floatY = Math.sin(time * 3 + i) * 7;
        const by = py + floatY;
        ent.screenY = by - 50;
        // Balloon envelope
        ctx.fillStyle = ent.config.color;
        ctx.beginPath();
        ctx.arc(cx, by - 122, 46, 0, Math.PI * 2);
        ctx.fill();
        // Vertical stripe
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.ellipse(cx, by - 122, 18, 46, 0, 0, Math.PI * 2);
        ctx.fill();
        // Ropes + basket
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 22, by - 82);
        ctx.lineTo(cx - 16, by - 22);
        ctx.moveTo(cx + 22, by - 82);
        ctx.lineTo(cx + 16, by - 22);
        ctx.stroke();
        ctx.fillStyle = '#B45309';
        ctx.fillRect(cx - 22, by - 24, 44, 24);
      } else if (variant === 'rockets') {
        // Exhaust flame trail
        if (!ent.isEliminated) {
          const fl = 38 + Math.sin(time * 28 + i) * 14;
          const fg = ctx.createLinearGradient(cx, py, cx, py + fl);
          fg.addColorStop(0, '#FEF08A');
          fg.addColorStop(0.5, '#F97316');
          fg.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.moveTo(cx - 16, py + 4);
          ctx.lineTo(cx + 16, py + 4);
          ctx.lineTo(cx, py + fl);
          ctx.closePath();
          ctx.fill();
        }
        // Rocket body
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.roundRect(cx - 24, py - 92, 48, 96, [24, 24, 6, 6]);
        ctx.fill();
        ctx.fillStyle = ent.config.color;
        ctx.beginPath();
        ctx.moveTo(cx - 24, py - 70);
        ctx.quadraticCurveTo(cx, py - 118, cx + 24, py - 70);
        ctx.closePath();
        ctx.fill();
        // Fins
        ctx.beginPath();
        ctx.moveTo(cx - 24, py - 24);
        ctx.lineTo(cx - 40, py + 6);
        ctx.lineTo(cx - 24, py);
        ctx.moveTo(cx + 24, py - 24);
        ctx.lineTo(cx + 40, py + 6);
        ctx.lineTo(cx + 24, py);
        ctx.fill();
      } else if (variant === 'submarine') {
        // Yellow/colored submarine pod
        ctx.fillStyle = ent.config.color;
        ctx.beginPath();
        ctx.ellipse(cx, py - 24, 48, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - 14, py - 56, 28, 24);
        ctx.fillStyle = '#BAE6FD';
        ctx.beginPath();
        ctx.arc(cx, py - 24, 11, 0, Math.PI * 2);
        ctx.fill();
      } else if (variant === 'jets') {
        // Contrails
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx - 14, py + 12);
        ctx.lineTo(cx - 14, floorY);
        ctx.moveTo(cx + 14, py + 12);
        ctx.lineTo(cx + 14, floorY);
        ctx.stroke();
        // Delta jet wings
        ctx.fillStyle = ent.config.color;
        ctx.beginPath();
        ctx.moveTo(cx, py - 88);
        ctx.lineTo(cx + 46, py - 10);
        ctx.lineTo(cx + 12, py - 18);
        ctx.lineTo(cx, py + 6);
        ctx.lineTo(cx - 12, py - 18);
        ctx.lineTo(cx - 46, py - 10);
        ctx.closePath();
        ctx.fill();
      } else if (variant === 'thermometer') {
        const tubeW = 34;
        // Glass tube
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(cx - tubeW * 0.5, topY, tubeW, usableH - 12, 18);
        ctx.fill();
        ctx.stroke();
        // Glowing liquid level
        ctx.fillStyle = ent.config.color;
        ctx.beginPath();
        ctx.roundRect(cx - tubeW * 0.34, py, tubeW * 0.68, floorY - py - 8, 12);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, floorY - 12, 26, 0, Math.PI * 2);
        ctx.fill();
      } else if (variant === 'rock-wall') {
        // Safety climbing rope
        ctx.strokeStyle = ent.config.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, topY);
        ctx.lineTo(cx, py - 30);
        ctx.stroke();
      }

      const stickX = variant === 'thermometer' ? cx + 44 : cx;
      const stickY = variant === 'thermometer' ? floorY : py - (variant === 'balloon' ? 14 : 0);
      drawStickman(ctx, {
        x: stickX,
        y: stickY,
        scale: (isVertical ? 0.72 : 0.86) * ent.debutProgress,
        pose:
          ent.isEliminated
            ? 'eliminated'
            : variant === 'rock-wall'
            ? ent.velocity < -0.02
              ? 'fall'
              : 'climb'
            : ent.pose,
        time,
        config: ent.config,
        isLeader: ent.isLeader,
        eliminatedAge: ent.eliminatedAge,
        logoImage: state.logoImages[ent.name],
        inkColor: '#FFFFFF',
        showShadow: variant === 'thermometer',
        highlightRing: state.activeEvent?.entityName === ent.name,
      });

      drawEntityTag(ctx, cx, floorY + 34, ent, state);
    });
  };
}

/** Helper for horizontal racing scenes (Formula, Swimming, Cycling, Horse Turf, Drag Strip, Bridge Builder, TV News, Arcade, Chalkboard, Paper) */
function makeHorizontalLaneScene(
  variant:
    | 'formula'
    | 'swim'
    | 'cycling'
    | 'turf'
    | 'drag'
    | 'bridge'
    | 'tv-news'
    | 'arcade'
    | 'chalkboard'
    | 'paper'
): RaceTemplateRenderer {
  return (ctx, state, time) => {
    const { width: w, height: h, theme, isVertical } = state;
    const pal = getThemePalette(theme);

    // Distinct background styling per lane variant
    if (variant === 'swim') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0284C7');
      g.addColorStop(1, '#0369A1');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Shimmering water waves
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 18; i++) {
        const wy = h * 0.22 + i * 44;
        ctx.beginPath();
        for (let x = 0; x < w; x += 40) {
          ctx.lineTo(x, wy + Math.sin(x * 0.03 + time * 4 + i) * 5);
        }
        ctx.stroke();
      }
    } else if (variant === 'chalkboard') {
      ctx.fillStyle = '#143326';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, w - 18, h - 18);
    } else if (variant === 'paper') {
      ctx.fillStyle = '#F5EFE2';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1;
      for (let x = 80; x < w; x += 120) {
        ctx.beginPath();
        ctx.moveTo(x, h * 0.2);
        ctx.lineTo(x, h * 0.9);
        ctx.stroke();
      }
    } else if (variant === 'arcade') {
      ctx.fillStyle = '#090418';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.22)';
      ctx.lineWidth = 1;
      for (let y = 0; y < h; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    } else if (variant === 'turf') {
      ctx.fillStyle = '#14532D';
      ctx.fillRect(0, 0, w, h);
      // Mow stripes
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let x = 0; x < w; x += 140) {
        ctx.fillRect(x, 0, 70, h);
      }
    } else {
      drawSkyBackdrop(ctx, w, h, pal.bgTop, pal.bgBottom, time, false, variant === 'bridge');
    }

    const topY = h * 0.22;
    const botY = h * (variant === 'tv-news' ? 0.84 : 0.89);
    const areaH = botY - topY;
    const startX = w * (isVertical ? 0.14 : 0.14);
    const maxX = w * (isVertical ? 0.84 : 0.84);
    const spanX = maxX - startX;

    const ents = activeVisibleEntities(state);
    const count = Math.max(1, ents.length);
    const laneH = areaH / count;
    const useSortedRows = variant === 'tv-news' || variant === 'arcade' || variant === 'paper' || variant === 'chalkboard';

    ents.forEach((ent, i) => {
      const slot = useSortedRows ? ent.smoothRank - 1 : i;
      const ly = topY + slot * laneH;
      const midY = ly + laneH * 0.56;
      const frac = ent.isEliminated ? 0.02 : Math.max(0.03, Math.min(0.98, ent.normalized));
      const px = startX + frac * spanX;

      ent.screenX = px;
      ent.screenY = midY - 18;

      // Lane guide
      if (variant === 'formula' || variant === 'drag') {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(startX - 30, ly + 4, spanX + 90, laneH - 8);
        ctx.strokeStyle = variant === 'formula' ? '#EF4444' : '#38BDF8';
        ctx.lineWidth = 2;
        ctx.setLineDash([18, 16]);
        ctx.beginPath();
        ctx.moveTo(startX, midY);
        ctx.lineTo(maxX + 40, midY);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (variant === 'swim') {
        // Floating buoy rope between lanes
        for (let b = startX; b < maxX + 40; b += 26) {
          ctx.fillStyle = Math.floor(b / 26) % 2 === 0 ? '#FFFFFF' : '#EF4444';
          ctx.beginPath();
          ctx.arc(b, ly + 4, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (variant === 'bridge') {
        // Canyon suspension bridge span extending to px
        ctx.fillStyle = '#92400E';
        ctx.fillRect(startX - 20, midY + 4, px - startX + 24, 14);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(startX, midY - 26);
        ctx.quadraticCurveTo((startX + px) * 0.5, midY + 8, px, midY - 20);
        ctx.stroke();
      }

      // Main bar or trail
      const barH = Math.max(20, laneH * 0.44);
      if (variant === 'arcade') {
        const segs = Math.max(1, Math.round(frac * 28));
        const segW = (spanX / 28) - 4;
        ctx.fillStyle = ent.config.color;
        for (let s = 0; s < segs; s++) {
          ctx.fillRect(startX + s * (segW + 4), midY - barH * 0.5, segW, barH);
        }
      } else if (variant === 'chalkboard') {
        ctx.strokeStyle = ent.config.color;
        ctx.fillStyle = ent.config.color;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(startX, midY - barH * 0.5, px - startX, barH);
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 3;
        ctx.strokeRect(startX, midY - barH * 0.5, px - startX, barH);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = ent.config.color;
        ctx.globalAlpha = variant === 'formula' || variant === 'drag' ? 0.65 : 0.88;
        ctx.beginPath();
        ctx.roundRect(startX, midY - barH * 0.5, Math.max(14, px - startX), barH, 8);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Vehicle prop for cycling / formula / drag
      if (variant === 'cycling' && !ent.isEliminated) {
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px - 18, midY + 14, 13, 0, Math.PI * 2);
        ctx.arc(px + 18, midY + 14, 13, 0, Math.PI * 2);
        ctx.stroke();
      } else if ((variant === 'formula' || variant === 'drag') && !ent.isEliminated) {
        ctx.fillStyle = ent.config.color;
        ctx.beginPath();
        ctx.roundRect(px - 34, midY - 6, 68, 22, 8);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(px - 20, midY + 18, 8, 0, Math.PI * 2);
        ctx.arc(px + 20, midY + 18, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      if (ent.justOvertook > 0.05) {
        drawSpeedBurst(ctx, px, midY - 12, '#FACC15', ent.justOvertook);
      }

      const charScale = Math.min(0.84, Math.max(0.46, laneH / 112));
      drawStickman(ctx, {
        x: px + (useSortedRows ? 26 : 0),
        y: midY + (variant === 'formula' || variant === 'drag' ? 2 : laneH * 0.24),
        scale: charScale * ent.debutProgress,
        pose: ent.isEliminated ? 'eliminated' : variant === 'formula' ? 'celebrate' : 'run',
        time,
        config: ent.config,
        facing: 1,
        isLeader: ent.isLeader,
        eliminatedAge: ent.eliminatedAge,
        logoImage: state.logoImages[ent.name],
        inkColor: variant === 'paper' ? '#0F172A' : '#FFFFFF',
        showShadow: false,
        highlightRing: state.activeEvent?.entityName === ent.name,
      });

      // Left entity name label
      ctx.fillStyle = variant === 'paper' ? '#0F172A' : '#FFFFFF';
      ctx.font = `700 ${Math.min(22, laneH * 0.34)}px ${state.fontFamily}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(ent.config.displayName, startX - 16, midY);

      if (state.settings.showValues) {
        ctx.fillStyle = variant === 'paper' ? '#1E293B' : '#F8FAFC';
        ctx.font = `800 ${Math.min(22, laneH * 0.34)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'left';
        ctx.fillText(formatVal(ent.value, state.settings.valueSuffix), px + 52, midY);
      }
    });

    // TV News Lower Third banner
    if (variant === 'tv-news') {
      const by = h - 76;
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(0, by, w, 76);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 24px ${state.displayFontFamily}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`BREAKING DATA · ${state.tickerText}`, 34, by + 38);
    }
  };
}

/** Helper for Vertical Column / Stack / Podium Scenes (Product Boxes, Oil Barrels, Stock Candles, Vault Gold, Podium Arena) */
function makeStackColumnScene(
  variant: 'boxes' | 'barrels' | 'candles' | 'vault' | 'podium'
): RaceTemplateRenderer {
  return (ctx, state, time) => {
    const { width: w, height: h, theme, isVertical } = state;
    const pal = getThemePalette(theme);

    drawSkyBackdrop(
      ctx,
      w,
      h,
      variant === 'vault' ? '#1E293B' : pal.bgTop,
      variant === 'vault' ? '#090D16' : pal.bgBottom,
      time,
      false,
      false
    );

    // Subtle trading grid for candlesticks
    if (variant === 'candles') {
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let y = h * 0.22; y < h * 0.86; y += 64) {
        ctx.beginPath();
        ctx.moveTo(w * 0.06, y);
        ctx.lineTo(w * 0.94, y);
        ctx.stroke();
      }
    }

    const floorY = h * 0.87;
    const maxH = h * 0.56;
    ctx.fillStyle = theme === 'light' ? '#CBD5E1' : '#0F172A';
    ctx.fillRect(0, floorY, w, h - floorY);

    const ents = activeVisibleEntities(state);
    const count = Math.max(1, ents.length);
    const padX = w * 0.08;
    const slotW = (w - padX * 2) / count;

    ents.forEach((ent, i) => {
      const cx = padX + slotW * (i + 0.5);
      const colW = Math.min(116, slotW * 0.62);
      const colH = ent.isEliminated ? 10 : Math.max(32, ent.normalized * maxH);
      const topY = floorY - colH;
      ent.screenX = cx;
      ent.screenY = topY - 30;

      if (!ent.isEliminated) {
        if (variant === 'boxes') {
          const boxH = 32;
          const num = Math.max(1, Math.round(colH / boxH));
          for (let b = 0; b < num; b++) {
            const by = floorY - (b + 1) * boxH;
            ctx.fillStyle = b % 2 === 0 ? '#D97706' : '#B45309';
            ctx.strokeStyle = '#78350F';
            ctx.lineWidth = 2;
            ctx.fillRect(cx - colW * 0.5, by, colW, boxH - 2);
            ctx.strokeRect(cx - colW * 0.5, by, colW, boxH - 2);
            // Branded tape strip
            ctx.fillStyle = ent.config.color;
            ctx.fillRect(cx - colW * 0.5, by + boxH * 0.36, colW, 6);
          }
        } else if (variant === 'barrels') {
          const bH = 38;
          const num = Math.max(1, Math.round(colH / bH));
          for (let b = 0; b < num; b++) {
            const by = floorY - (b + 1) * bH;
            ctx.fillStyle = ent.config.color;
            ctx.beginPath();
            ctx.roundRect(cx - colW * 0.44, by, colW * 0.88, bH - 3, 6);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx - colW * 0.44, by + 11);
            ctx.lineTo(cx + colW * 0.44, by + 11);
            ctx.moveTo(cx - colW * 0.44, by + bH - 14);
            ctx.lineTo(cx + colW * 0.44, by + bH - 14);
            ctx.stroke();
          }
        } else if (variant === 'candles') {
          const up = ent.velocity >= -0.002;
          const cCol = up ? '#10B981' : '#EF4444';
          // Wick
          ctx.strokeStyle = cCol;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx, topY - 26);
          ctx.lineTo(cx, floorY);
          ctx.stroke();
          // Candle body
          ctx.fillStyle = cCol;
          ctx.beginPath();
          ctx.roundRect(cx - colW * 0.36, topY, colW * 0.72, colH, 6);
          ctx.fill();
        } else if (variant === 'vault') {
          const barH = 18;
          const num = Math.max(1, Math.round(colH / barH));
          for (let b = 0; b < num; b++) {
            const by = floorY - (b + 1) * barH;
            const bw = colW * (0.94 - Math.min(0.3, b * 0.012));
            ctx.fillStyle = '#FACC15';
            ctx.strokeStyle = '#A16207';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx - bw * 0.5, by + barH - 2);
            ctx.lineTo(cx - bw * 0.42, by);
            ctx.lineTo(cx + bw * 0.42, by);
            ctx.lineTo(cx + bw * 0.5, by + barH - 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else {
          // Championship Podium Pedestal
          const pGrad = ctx.createLinearGradient(cx - colW * 0.5, topY, cx + colW * 0.5, floorY);
          pGrad.addColorStop(0, ent.isLeader ? '#FACC15' : ent.config.color);
          pGrad.addColorStop(1, '#1E293B');
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.roundRect(cx - colW * 0.5, topY, colW, colH, [12, 12, 0, 0]);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.font = `800 32px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(`#${ent.rank}`, cx, topY + 42);
        }
      }

      drawStickman(ctx, {
        x: cx,
        y: topY,
        scale: (isVertical ? 0.75 : 0.9) * ent.debutProgress,
        pose: ent.isEliminated ? 'eliminated' : ent.pose,
        time,
        config: ent.config,
        isLeader: ent.isLeader,
        eliminatedAge: ent.eliminatedAge,
        logoImage: state.logoImages[ent.name],
        inkColor: pal.ink,
        highlightRing: state.activeEvent?.entityName === ent.name,
      });

      drawEntityTag(ctx, cx, floorY + 34, ent, state);
    });
  };
}

// ============================================================================
// SPECIALTY ARENA TEMPLATES: Bubble Battle, Tug of War, Radial Speedometer Rings
// ============================================================================
const renderBubbleBattle: RaceTemplateRenderer = (ctx, state, time) => {
  const { width: w, height: h, theme, isVertical } = state;
  const pal = getThemePalette(theme);
  drawSkyBackdrop(ctx, w, h, pal.bgTop, pal.bgBottom, time, theme !== 'light', false);

  const ents = activeVisibleEntities(state);
  const count = Math.max(1, ents.length);
  const maxR = Math.min(w, h) * (isVertical ? 0.16 : 0.19);

  ents.forEach((ent, i) => {
    const angle = (i / count) * Math.PI * 2 + time * 0.18;
    const orbitRx = w * 0.29;
    const orbitRy = h * 0.21;
    const bx = w * 0.5 + Math.cos(angle) * orbitRx * (ent.isLeader ? 0.35 : 1);
    const by = h * 0.55 + Math.sin(angle) * orbitRy * (ent.isLeader ? 0.35 : 1);
    const r = ent.isEliminated ? 22 : Math.max(38, Math.sqrt(Math.max(0.05, ent.normalized)) * maxR);

    ent.screenX = bx;
    ent.screenY = by;

    // Glossy proportional bubble
    const g = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.1, bx, by, r);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.28, ent.config.color);
    g.addColorStop(1, 'rgba(15, 23, 42, 0.75)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();

    drawStickman(ctx, {
      x: bx,
      y: by - r + 4,
      scale: 0.72 * ent.debutProgress,
      pose: ent.isEliminated ? 'eliminated' : ent.pose,
      time,
      config: ent.config,
      isLeader: ent.isLeader,
      eliminatedAge: ent.eliminatedAge,
      logoImage: state.logoImages[ent.name],
      inkColor: pal.ink,
      showShadow: false,
      highlightRing: state.activeEvent?.entityName === ent.name,
    });

    drawEntityTag(ctx, bx, by + 6, ent, state);
  });
};

const renderTugOfWar: RaceTemplateRenderer = (ctx, state, time) => {
  const { width: w, height: h, theme } = state;
  const pal = getThemePalette(theme);
  drawSkyBackdrop(ctx, w, h, pal.bgTop, pal.bgBottom, time, false, false);

  const ents = activeVisibleEntities(state);
  const sum = Math.max(1, ents.reduce((acc, e) => acc + Math.max(0, e.value), 0));
  const barX = w * 0.08;
  const barW = w * 0.84;
  const barY = h * 0.5;
  const barH = 92;

  // Rope across full arena
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(barX - 40, barY + barH * 0.5);
  ctx.lineTo(barX + barW + 40, barY + barH * 0.5);
  ctx.stroke();

  // Proportional territory bar segments
  let curX = barX;
  ents.forEach((ent, i) => {
    const share = Math.max(0.03, Math.max(0, ent.value) / sum);
    const segW = share * barW;
    const midX = curX + segW * 0.5;
    ent.screenX = midX;
    ent.screenY = barY;

    ctx.fillStyle = ent.config.color;
    ctx.beginPath();
    ctx.roundRect(curX + 2, barY, Math.max(8, segW - 4), barH, 10);
    ctx.fill();

    // Stickman standing & pulling above territory block
    drawStickman(ctx, {
      x: midX,
      y: barY - 4,
      scale: 0.92 * ent.debutProgress,
      pose: ent.isEliminated ? 'eliminated' : ent.isLeader ? 'celebrate' : 'run',
      time,
      config: ent.config,
      facing: i % 2 === 0 ? 1 : -1,
      isLeader: ent.isLeader,
      eliminatedAge: ent.eliminatedAge,
      logoImage: state.logoImages[ent.name],
      inkColor: pal.ink,
      highlightRing: state.activeEvent?.entityName === ent.name,
    });

    drawEntityTag(ctx, midX, barY + barH + 34 + (i % 2) * 44, ent, state);
    curX += segW;
  });
};

const renderRadialSpeedometer: RaceTemplateRenderer = (ctx, state, time) => {
  const { width: w, height: h, theme } = state;
  const pal = getThemePalette(theme);
  drawSkyBackdrop(ctx, w, h, pal.bgTop, pal.bgBottom, time, theme !== 'light', false);

  const cx = w * 0.5;
  const cy = h * 0.56;
  const maxR = Math.min(w, h) * 0.34;
  const ents = activeVisibleEntities(state);
  const count = Math.max(1, ents.length);
  const ringStep = Math.min(44, (maxR - 86) / count);

  // Center Year Clock Dial
  ctx.fillStyle = pal.surface;
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pal.text;
  ctx.font = `800 38px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.displayYearLabel, cx, cy);

  ents.forEach((ent, i) => {
    const r = 92 + i * ringStep;
    const startA = -Math.PI * 0.5;
    const sweep = ent.isEliminated ? 0.08 : Math.max(0.12, ent.normalized * Math.PI * 1.85);
    const endA = startA + sweep;

    // Track ring
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = Math.max(12, ringStep * 0.62);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Active progress arc
    ctx.strokeStyle = ent.config.color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, endA);
    ctx.stroke();

    const tipX = cx + Math.cos(endA) * r;
    const tipY = cy + Math.sin(endA) * r;
    ent.screenX = tipX;
    ent.screenY = tipY;

    drawStickman(ctx, {
      x: tipX,
      y: tipY + 12,
      scale: 0.56 * ent.debutProgress,
      pose: ent.isEliminated ? 'eliminated' : 'run',
      time,
      config: ent.config,
      isLeader: ent.isLeader,
      eliminatedAge: ent.eliminatedAge,
      logoImage: state.logoImages[ent.name],
      inkColor: pal.ink,
      showShadow: false,
      highlightRing: state.activeEvent?.entityName === ent.name,
    });

    // Legend pill along left side
    const ly = h * 0.25 + i * 44;
    drawEntityTag(ctx, w * 0.12, ly, ent, state, 'left');
  });

  // Crown indicator for leader at center top
  const leader = ents.find((e) => e.isLeader);
  if (leader) {
    drawCrown(ctx, cx, cy - 42, 14);
  }
};

// ============================================================================
// MODULAR 32-TEMPLATE REGISTRY — Adding a new template is 1 entry here!
// ============================================================================
export const RACE_TEMPLATE_REGISTRY: Record<RaceTemplateId, RaceTemplateRenderer> = {
  // Climb & Vertical (6)
  'mountain-climb': renderMountainClimb,
  'ladder-climb': renderLadderClimb,
  'staircase-ascent': makeVerticalScene('staircase'),
  'rock-wall': makeVerticalScene('rock-wall'),
  'elevator-shaft': makeVerticalScene('elevator'),
  'hot-air-balloon': makeVerticalScene('balloon'),

  // Racing & Speed (6)
  'race-track': renderRaceTrack,
  'formula-circuit': makeHorizontalLaneScene('formula'),
  'swimming-pool': makeHorizontalLaneScene('swim'),
  'cycling-peloton': makeHorizontalLaneScene('cycling'),
  'horse-derby': makeHorizontalLaneScene('turf'),
  'drag-strip': makeHorizontalLaneScene('drag'),

  // Skyline & Wealth (6)
  'city-skyline': renderCitySkyline,
  'money-pile': renderMoneyPile,
  'product-boxes': makeStackColumnScene('boxes'),
  'oil-barrels': makeStackColumnScene('barrels'),
  'stock-candles': makeStackColumnScene('candles'),
  'vault-safe': makeStackColumnScene('vault'),

  // Scoreboards & Broadcast (5)
  'sports-scoreboard': renderSportsScoreboard,
  'tv-news-desk': makeHorizontalLaneScene('tv-news'),
  'arcade-highscores': makeHorizontalLaneScene('arcade'),
  'podium-arena': makeStackColumnScene('podium'),
  'bubble-battle': renderBubbleBattle,

  // Space, Sea & Flight (5)
  'space-rockets': makeVerticalScene('rockets'),
  'ocean-submarine': makeVerticalScene('submarine'),
  'jet-dogfight': makeVerticalScene('jets'),
  'tug-of-war': renderTugOfWar,
  'bridge-builder': makeHorizontalLaneScene('bridge'),

  // Editorial & Classic Charts (4)
  'chalkboard-bars': makeHorizontalLaneScene('chalkboard'),
  'paper-timeline': makeHorizontalLaneScene('paper'),
  'thermometer-gauges': makeVerticalScene('thermometer'),
  'radial-speedometer': renderRadialSpeedometer,
};
