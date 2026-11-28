import { RaceEntityConfig, StickmanPose } from '../../types/raceStory';

export interface StickmanDrawOptions {
  x: number;
  y: number; // feet baseline position
  scale: number; // 1.0 = ~88px tall character
  pose: StickmanPose;
  time: number;
  config: RaceEntityConfig;
  facing?: 1 | -1; // 1 = right, -1 = left
  isLeader?: boolean;
  eliminatedAge?: number;
  logoImage?: HTMLImageElement | null;
  inkColor?: string;
  showShadow?: boolean;
  highlightRing?: boolean;
}

/**
 * Draws a smooth, expressive procedural stickman character with round joints,
 * accessories (hat/cap/tophat/helmet/headband, glasses, tie/scarf/bowtie),
 * optional uploaded logo, leader crown, and 10 full animations.
 */
export function drawStickman(ctx: CanvasRenderingContext2D, opts: StickmanDrawOptions): void {
  const {
    x,
    y,
    scale,
    pose,
    time,
    config,
    facing = 1,
    isLeader = false,
    eliminatedAge = 0,
    logoImage,
    inkColor = '#F8FAFC',
    showShadow = true,
    highlightRing = false,
  } = opts;

  ctx.save();
  ctx.translate(x, y);

  // Eliminated shatter animation
  if (pose === 'eliminated') {
    drawEliminatedStickman(ctx, scale, Math.max(0, eliminatedAge), config.color, inkColor);
    ctx.restore();
    return;
  }

  // Highlight aura when zoomed/featured in an Event Card
  if (highlightRing) {
    const pulse = 1 + Math.sin(time * 7) * 0.08;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -44 * scale, 48 * scale * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = config.color;
    ctx.lineWidth = 3.5 * scale;
    ctx.globalAlpha = 0.65;
    ctx.stroke();
    ctx.restore();
  }

  // Contact floor shadow
  if (showShadow) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 3 * scale, 18 * scale, 5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Compute animated body kinematics by pose
  const t = time;
  let bob = 0;
  let torsoLean = 0;
  let headTilt = 0;
  let leftLegAngle = -0.22;
  let rightLegAngle = 0.22;
  let leftKneeBend = 0.12;
  let rightKneeBend = 0.12;
  let leftArmAngle = 0.45;
  let rightArmAngle = -0.45;
  let leftElbowBend = -0.2;
  let rightElbowBend = 0.2;
  let globalRot = 0;

  switch (pose) {
    case 'idle': {
      bob = Math.sin(t * 3.2) * 1.8;
      leftArmAngle = 0.32 + Math.sin(t * 2.4) * 0.06;
      rightArmAngle = -0.32 - Math.sin(t * 2.4) * 0.06;
      break;
    }
    case 'walk': {
      const cyc = t * 7.2;
      bob = Math.abs(Math.sin(cyc)) * -4.2;
      torsoLean = 0.08 * facing;
      leftLegAngle = Math.sin(cyc) * 0.55;
      rightLegAngle = -Math.sin(cyc) * 0.55;
      leftKneeBend = Math.max(0, -Math.cos(cyc)) * 0.45;
      rightKneeBend = Math.max(0, Math.cos(cyc)) * 0.45;
      leftArmAngle = -Math.sin(cyc) * 0.6;
      rightArmAngle = Math.sin(cyc) * 0.6;
      break;
    }
    case 'run': {
      const cyc = t * 13.5;
      bob = Math.abs(Math.sin(cyc)) * -7.5;
      torsoLean = 0.28 * facing;
      leftLegAngle = Math.sin(cyc) * 0.95;
      rightLegAngle = -Math.sin(cyc) * 0.95;
      leftKneeBend = Math.max(0.15, -Math.cos(cyc) * 0.85);
      rightKneeBend = Math.max(0.15, Math.cos(cyc) * 0.85);
      leftArmAngle = -Math.sin(cyc) * 1.1;
      rightArmAngle = Math.sin(cyc) * 1.1;
      leftElbowBend = -0.75 * facing;
      rightElbowBend = -0.75 * facing;
      break;
    }
    case 'climb': {
      const cyc = t * 8.5;
      bob = Math.sin(cyc * 2) * 2.5;
      torsoLean = 0.05 * Math.sin(cyc);
      leftLegAngle = -0.35 + Math.sin(cyc) * 0.45;
      rightLegAngle = 0.35 - Math.sin(cyc) * 0.45;
      leftKneeBend = 0.55 + Math.sin(cyc) * 0.35;
      rightKneeBend = -0.55 - Math.sin(cyc) * 0.35;
      leftArmAngle = -2.25 + Math.cos(cyc) * 0.55;
      rightArmAngle = 2.25 - Math.cos(cyc) * 0.55;
      leftElbowBend = -0.45;
      rightElbowBend = 0.45;
      break;
    }
    case 'celebrate':
    case 'crown': {
      const jump = Math.max(0, Math.sin(t * 7.5));
      bob = -jump * 11;
      leftLegAngle = -0.28 - jump * 0.15;
      rightLegAngle = 0.28 + jump * 0.15;
      leftArmAngle = -2.55 + Math.sin(t * 10) * 0.25;
      rightArmAngle = 2.55 - Math.sin(t * 10) * 0.25;
      leftElbowBend = -0.25;
      rightElbowBend = 0.25;
      break;
    }
    case 'sad': {
      bob = 2.5 + Math.sin(t * 2.2) * 1.2;
      torsoLean = 0.22 * facing;
      headTilt = 0.32 * facing;
      leftLegAngle = -0.14;
      rightLegAngle = 0.14;
      leftArmAngle = 0.16;
      rightArmAngle = -0.16;
      break;
    }
    case 'shocked': {
      bob = -4 + Math.sin(t * 22) * 1.5;
      leftLegAngle = -0.35;
      rightLegAngle = 0.35;
      leftArmAngle = -1.75;
      rightArmAngle = 1.75;
      leftElbowBend = -0.8;
      rightElbowBend = 0.8;
      break;
    }
    case 'fall': {
      globalRot = Math.sin(t * 12) * 0.45 + 0.55 * facing;
      bob = Math.sin(t * 14) * 4;
      leftLegAngle = -0.8 + Math.sin(t * 15) * 0.4;
      rightLegAngle = 0.8 - Math.sin(t * 15) * 0.4;
      leftArmAngle = -2.2 + Math.cos(t * 16) * 0.5;
      rightArmAngle = 2.2 - Math.cos(t * 16) * 0.5;
      break;
    }
  }

  ctx.scale(scale, scale);
  ctx.translate(0, bob);
  if (globalRot !== 0) {
    ctx.translate(0, -40);
    ctx.rotate(globalRot);
    ctx.translate(0, 40);
  }

  const hipX = 0;
  const hipY = -30;
  const shoulderX = Math.sin(torsoLean) * 28;
  const shoulderY = hipY - Math.cos(torsoLean) * 28;
  const headR = 13.5;
  const headX = shoulderX + Math.sin(torsoLean + headTilt * 0.5) * (headR + 4);
  const headY = shoulderY - Math.cos(torsoLean + headTilt * 0.5) * (headR + 4);

  const lineW = 4.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Helper to draw 2-segment limb
  const drawLimb = (
    sx: number,
    sy: number,
    a1: number,
    len1: number,
    bend: number,
    len2: number,
    stroke: string
  ) => {
    const mx = sx + Math.sin(a1) * len1;
    const my = sy + Math.cos(a1) * len1;
    const ex = mx + Math.sin(a1 + bend) * len2;
    const ey = my + Math.cos(a1 + bend) * len2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(mx, my);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineW;
    ctx.stroke();

    // Subtle joint dot
    ctx.beginPath();
    ctx.arc(ex, ey, lineW * 0.52, 0, Math.PI * 2);
    ctx.fillStyle = stroke;
    ctx.fill();
  };

  // Back leg & arm (slightly dimmed for depth)
  drawLimb(hipX, hipY, leftLegAngle, 16, leftKneeBend, 15, inkColor);
  drawLimb(shoulderX, shoulderY + 3, leftArmAngle, 14, leftElbowBend, 13, inkColor);

  // Colored jersey/torso pill
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.strokeStyle = config.color;
  ctx.lineWidth = 10.5;
  ctx.stroke();

  // Crisp inner outline on torso
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = 0.25;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Front leg & arm
  drawLimb(hipX, hipY, rightLegAngle, 16, rightKneeBend, 15, inkColor);
  drawLimb(shoulderX, shoulderY + 3, rightArmAngle, 14, rightElbowBend, 13, inkColor);

  // Neck accessories (tie / scarf / bowtie)
  drawNeckAccessory(ctx, shoulderX, shoulderY, config, t, facing);

  // Optional logo on body
  if (logoImage && config.logoPlacement === 'body') {
    const midX = (hipX + shoulderX) * 0.5;
    const midY = (hipY + shoulderY) * 0.5;
    drawLogoBadge(ctx, logoImage, midX, midY, 10, config.color);
  }

  // Head
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(headTilt);

  // Head circle fill (clean off-white with colored border)
  ctx.beginPath();
  ctx.arc(0, 0, headR, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = config.color;
  ctx.stroke();

  // Expressive eyes & mouth
  drawFace(ctx, pose, facing, t);

  // Glasses
  drawGlasses(ctx, config.glasses, facing);

  // Hat / Cap / TopHat / Helmet / Headband
  drawHat(ctx, config.hat, config.capColor || config.color, headR, facing);

  // Leader Crown (floats gently above head/hat!)
  if (isLeader || pose === 'crown') {
    const crownY = config.hat === 'tophat' ? -headR - 26 : -headR - 14;
    const bobC = Math.sin(t * 6) * 2;
    drawCrown(ctx, 0, crownY + bobC, 12);
  }

  ctx.restore();

  // Optional Logo floating above character head
  if (logoImage && config.logoPlacement === 'above') {
    const badgeY = headY - headR - (isLeader ? 36 : 22);
    drawLogoBadge(ctx, logoImage, headX, badgeY, 13, config.color);
  }

  ctx.restore();
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  pose: StickmanPose,
  facing: 1 | -1,
  time: number
) {
  const ox = facing * 2.2;
  const blink = Math.sin(time * 1.9 + 0.7) > 0.975;

  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.9;

  if (pose === 'shocked' || pose === 'fall') {
    // Wide startled eyes + O mouth
    ctx.beginPath();
    ctx.arc(ox - 4.2, -2.5, 2.5, 0, Math.PI * 2);
    ctx.arc(ox + 4.2, -2.5, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ox, 5.2, 3.2, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  if (pose === 'sad') {
    // Downcast eyes + frown
    ctx.beginPath();
    ctx.moveTo(ox - 6, -3);
    ctx.lineTo(ox - 2.2, -1.5);
    ctx.moveTo(ox + 6, -3);
    ctx.lineTo(ox + 2.2, -1.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ox, 7.5, 4.2, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    return;
  }

  // Normal / Happy / Celebrate / Run / Climb eyes
  if (blink) {
    ctx.beginPath();
    ctx.moveTo(ox - 5.5, -2.2);
    ctx.lineTo(ox - 2.2, -2.2);
    ctx.moveTo(ox + 2.2, -2.2);
    ctx.lineTo(ox + 5.5, -2.2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(ox - 3.8, -2.4, 1.85, 0, Math.PI * 2);
    ctx.arc(ox + 3.8, -2.4, 1.85, 0, Math.PI * 2);
    ctx.fill();
  }

  if (pose === 'celebrate' || pose === 'crown') {
    // Big open grin
    ctx.beginPath();
    ctx.arc(ox, 2.5, 4.8, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fillStyle = '#0F172A';
    ctx.fill();
  } else if (pose === 'run' || pose === 'climb') {
    // Determined mouth
    ctx.beginPath();
    ctx.moveTo(ox - 3.5, 4.5);
    ctx.quadraticCurveTo(ox, 6.4, ox + 3.8, 4);
    ctx.stroke();
  } else {
    // Subtle friendly smile
    ctx.beginPath();
    ctx.arc(ox, 2.2, 4.2, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }
}

function drawGlasses(
  ctx: CanvasRenderingContext2D,
  glasses: RaceEntityConfig['glasses'],
  facing: 1 | -1
) {
  if (glasses === 'none') return;
  const ox = facing * 2.2;
  ctx.save();
  if (glasses === 'round') {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(ox - 4, -2.2, 3.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ox + 4, -2.2, 3.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ox - 0.5, -2.2);
    ctx.lineTo(ox + 0.5, -2.2);
    ctx.stroke();
  } else if (glasses === 'shades') {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(ox - 8.5, -5.2, 7.2, 5.2, 1.5);
    ctx.roundRect(ox + 1.2, -5.2, 7.2, 5.2, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ox - 1.5, -3);
    ctx.lineTo(ox + 1.5, -3);
    ctx.stroke();
    // Subtle white glare
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(ox - 6.8, -4);
    ctx.lineTo(ox - 4.5, -1.5);
    ctx.moveTo(ox + 3, -4);
    ctx.lineTo(ox + 5.2, -1.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHat(
  ctx: CanvasRenderingContext2D,
  hat: RaceEntityConfig['hat'],
  capColor: string,
  r: number,
  facing: 1 | -1
) {
  if (hat === 'none') return;
  ctx.save();
  if (hat === 'cap') {
    ctx.fillStyle = capColor;
    ctx.beginPath();
    ctx.arc(0, -3, r + 0.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    // Brim pointing in facing direction
    ctx.beginPath();
    ctx.ellipse(facing * 9, -4, 9.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'tophat') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-13, -r - 2, 26, 4);
    ctx.fillRect(-9, -r - 17, 18, 16);
    ctx.fillStyle = capColor;
    ctx.fillRect(-9, -r - 6, 18, 3.5);
  } else if (hat === 'helmet') {
    ctx.fillStyle = capColor;
    ctx.beginPath();
    ctx.arc(0, -1, r + 2, Math.PI * 0.96, Math.PI * 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-2, -r - 2, 4, 11);
  } else if (hat === 'headband') {
    ctx.fillStyle = capColor;
    ctx.fillRect(-r, -9, r * 2, 4.5);
    // Trailing ribbon tails
    ctx.strokeStyle = capColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-facing * r, -7);
    ctx.lineTo(-facing * (r + 8), -4);
    ctx.moveTo(-facing * r, -6);
    ctx.lineTo(-facing * (r + 6), -1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNeckAccessory(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  config: RaceEntityConfig,
  time: number,
  facing: 1 | -1
) {
  if (config.neck === 'none') return;
  ctx.save();
  if (config.neck === 'tie') {
    ctx.fillStyle = config.capColor || '#FACC15';
    ctx.beginPath();
    ctx.moveTo(sx, sy + 2);
    ctx.lineTo(sx - 3.2, sy + 14);
    ctx.lineTo(sx, sy + 19);
    ctx.lineTo(sx + 3.2, sy + 14);
    ctx.closePath();
    ctx.fill();
  } else if (config.neck === 'bowtie') {
    ctx.fillStyle = config.capColor || '#F43F5E';
    ctx.beginPath();
    ctx.moveTo(sx, sy + 3);
    ctx.lineTo(sx - 7, sy - 1);
    ctx.lineTo(sx - 7, sy + 7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx, sy + 3);
    ctx.lineTo(sx + 7, sy - 1);
    ctx.lineTo(sx + 7, sy + 7);
    ctx.closePath();
    ctx.fill();
  } else if (config.neck === 'scarf') {
    const wave = Math.sin(time * 9) * 3;
    ctx.fillStyle = config.capColor || '#F97316';
    ctx.beginPath();
    ctx.roundRect(sx - 7, sy - 1, 14, 5.5, 2.5);
    ctx.fill();
    // Fluttering scarf tail
    ctx.strokeStyle = config.capColor || '#F97316';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(sx - facing * 4, sy + 2);
    ctx.quadraticCurveTo(sx - facing * 13, sy + 5 + wave, sx - facing * 19, sy + 9 - wave * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCrown(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-size, size * 0.45);
  ctx.lineTo(-size * 0.9, -size * 0.55);
  ctx.lineTo(-size * 0.35, 0);
  ctx.lineTo(0, -size * 0.85);
  ctx.lineTo(size * 0.35, 0);
  ctx.lineTo(size * 0.9, -size * 0.55);
  ctx.lineTo(size, size * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ruby center gem
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(0, size * 0.12, size * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLogoBadge(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  radius: number,
  borderColor: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = borderColor;
  ctx.stroke();
  ctx.clip();
  const s = radius * 1.75;
  ctx.drawImage(img, cx - s * 0.5, cy - s * 0.5, s, s);
  ctx.restore();
}

function drawEliminatedStickman(
  ctx: CanvasRenderingContext2D,
  scale: number,
  age: number,
  color: string,
  inkColor: string
) {
  const t = Math.min(1.5, age);
  const alpha = Math.max(0.15, 1 - Math.max(0, age - 1.2) * 0.45);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // Shattered limbs flying outward then resting on floor
  const spread = Math.min(1, t * 2.2);
  const gravity = t * t * 18;
  const pieces = [
    { x: -16 * spread, y: -24 + Math.min(24, gravity), rot: -1.4 * spread, len: 18 },
    { x: 18 * spread, y: -28 + Math.min(28, gravity), rot: 1.7 * spread, len: 18 },
    { x: -10 * spread, y: -14 + Math.min(14, gravity * 1.2), rot: 0.9 * spread, len: 16 },
    { x: 12 * spread, y: -10 + Math.min(10, gravity * 1.2), rot: -1.1 * spread, len: 16 },
  ];

  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const p of pieces) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.beginPath();
    ctx.moveTo(-p.len * 0.5, 0);
    ctx.lineTo(p.len * 0.5, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Fallen head with X eyes
  const hx = 4 * spread;
  const hy = -12 + Math.min(2, gravity * 0.15);
  ctx.beginPath();
  ctx.arc(hx, hy, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#E2E8F0';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx - 6, hy - 4);
  ctx.lineTo(hx - 2, hy);
  ctx.moveTo(hx - 2, hy - 4);
  ctx.lineTo(hx - 6, hy);
  ctx.moveTo(hx + 2, hy - 4);
  ctx.lineTo(hx + 6, hy);
  ctx.moveTo(hx + 6, hy - 4);
  ctx.lineTo(hx + 2, hy);
  ctx.stroke();

  // GAME OVER stamp
  if (age < 2.6) {
    const pop = Math.min(1, age * 4.5);
    ctx.save();
    ctx.translate(0, -44);
    ctx.scale(pop, pop);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.roundRect(-38, -11, 76, 22, 5);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GAME OVER', 0, 0.5);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draws the optional recurring Host Stickman in the bottom corner with an animated
 * reaction speech bubble (max 5 words).
 */
export function drawHostCorner(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  message: string,
  mood: StickmanPose,
  time: number,
  isDark: boolean,
  isVertical: boolean
) {
  const hostScale = isVertical ? 0.95 : 1.08;
  const hx = isVertical ? 82 : 96;
  const hy = height - (isVertical ? 86 : 64);

  // Subtle corner podium disc
  ctx.save();
  ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(hx - 54, hy - 112 * hostScale, 108, 128 * hostScale, 18);
  ctx.fill();
  ctx.stroke();

  // Tiny HOST label
  ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HOST', hx, hy + 11);

  drawStickman(ctx, {
    x: hx,
    y: hy - 6,
    scale: hostScale,
    pose: mood,
    time,
    facing: 1,
    inkColor: isDark ? '#F8FAFC' : '#0F172A',
    showShadow: false,
    config: {
      id: '__host__',
      name: 'Host',
      displayName: 'Host',
      color: '#38BDF8',
      hat: 'headband',
      glasses: 'round',
      neck: 'bowtie',
      capColor: '#F59E0B',
      logoPlacement: 'above',
      startOffset: 0,
    },
  });

  // Speech bubble (max 5 words enforced)
  if (message.trim()) {
    const cleanWords = message.trim().split(/\s+/).slice(0, 5).join(' ');
    ctx.font = `700 ${isVertical ? 18 : 20}px "Plus Jakarta Sans", sans-serif`;
    const metrics = ctx.measureText(cleanWords);
    const padX = 18;
    const bw = Math.max(120, metrics.width + padX * 2);
    const bh = 46;
    const bx = hx + 58;
    const by = hy - 102 * hostScale;

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    // Tail pointing to host
    ctx.beginPath();
    ctx.moveTo(bx + 2, by + bh * 0.5 - 6);
    ctx.lineTo(bx - 12, by + bh * 0.5 + 4);
    ctx.lineTo(bx + 2, by + bh * 0.5 + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanWords, bx + padX, by + bh * 0.5 + 1);
  }
  ctx.restore();
}
