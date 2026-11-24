export interface FrameSampleVisual {
  id: string;
  labelEn: string;
  labelUr: string;
}

export const FRAME_SAMPLES: FrameSampleVisual[] = [
  { id: 'alpine-vlog', labelEn: 'Alpine Sunrise', labelUr: 'پہاڑی طلوع' },
  { id: 'city-night', labelEn: 'City Skyline', labelUr: 'شہر کی رات' },
  { id: 'ocean-aerial', labelEn: 'Ocean Coast', labelUr: 'سمندری ساحل' },
  { id: 'studio-desk', labelEn: 'Creator Desk', labelUr: 'اسٹوڈیو ڈیسک' },
  { id: 'neon-abstract', labelEn: 'Neon Horizon', labelUr: 'نیون گرافک' },
];

const sampleCache = new Map<string, HTMLImageElement>();

function drawSampleToCanvas(sampleId: string, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  if (sampleId === 'city-night') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#020617');
    sky.addColorStop(0.55, '#1E1B4B');
    sky.addColorStop(1, '#312E81');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Glowing moon / haze
    const glow = ctx.createRadialGradient(w * 0.72, h * 0.25, 10, w * 0.72, h * 0.25, w * 0.32);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Skyline towers
    const buildings = [
      [0.02, 0.42, 0.11],
      [0.14, 0.3, 0.1],
      [0.25, 0.48, 0.09],
      [0.35, 0.24, 0.12],
      [0.48, 0.36, 0.1],
      [0.59, 0.2, 0.11],
      [0.71, 0.38, 0.12],
      [0.84, 0.29, 0.13],
    ];
    buildings.forEach(([bx, topY, bw], idx) => {
      const rx = bx * w;
      const ry = topY * h;
      const rw = bw * w;
      const rh = h - ry;
      ctx.fillStyle = idx % 2 === 0 ? '#0F172A' : '#111827';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = 'rgba(56,189,248,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);

      // Lit windows
      for (let wy = ry + 18; wy < h - 30; wy += 24) {
        for (let wx = rx + 12; wx < rx + rw - 16; wx += 20) {
          if (((wx * 13 + wy * 7 + idx) % 5) !== 0) {
            ctx.fillStyle = (wx + wy) % 3 === 0 ? '#38BDF8' : '#FDE047';
            ctx.globalAlpha = 0.78;
            ctx.fillRect(wx, wy, 9, 11);
          }
        }
      }
      ctx.globalAlpha = 1;
    });

    // Highway light trails at bottom
    const trail = ctx.createLinearGradient(0, h * 0.88, w, h * 0.94);
    trail.addColorStop(0, '#F43F5E');
    trail.addColorStop(0.5, '#F59E0B');
    trail.addColorStop(1, '#38BDF8');
    ctx.strokeStyle = trail;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.91);
    ctx.quadraticCurveTo(w * 0.5, h * 0.84, w, h * 0.92);
    ctx.stroke();
    return c;
  }

  if (sampleId === 'ocean-aerial') {
    const sea = ctx.createLinearGradient(0, 0, w, h);
    sea.addColorStop(0, '#0C4A6E');
    sea.addColorStop(0.5, '#0284C7');
    sea.addColorStop(0.76, '#38BDF8');
    sea.addColorStop(0.84, '#FEF3C7');
    sea.addColorStop(1, '#D97706');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, w, h);

    // Coastal wave arcs
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = `rgba(255,255,255,${0.55 - i * 0.08})`;
      ctx.lineWidth = 10 - i;
      ctx.beginPath();
      ctx.moveTo(0, h * (0.58 + i * 0.055));
      ctx.bezierCurveTo(
        w * 0.35,
        h * (0.48 + i * 0.05),
        w * 0.65,
        h * (0.76 + i * 0.03),
        w,
        h * (0.62 + i * 0.04)
      );
      ctx.stroke();
    }

    // Little white boat
    ctx.save();
    ctx.translate(w * 0.46, h * 0.36);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.quadraticCurveTo(18, 0, 12, 28);
    ctx.lineTo(-12, 28);
    ctx.quadraticCurveTo(-18, 0, 0, -28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 30);
    ctx.lineTo(-22, 130);
    ctx.moveTo(0, 30);
    ctx.lineTo(22, 130);
    ctx.stroke();
    ctx.restore();
    return c;
  }

  if (sampleId === 'studio-desk') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#1E293B');
    bg.addColorStop(1, '#0F172A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Soft studio key light
    const light = ctx.createRadialGradient(w * 0.25, h * 0.2, 20, w * 0.25, h * 0.2, w * 0.55);
    light.addColorStop(0, 'rgba(59,130,246,0.32)');
    light.addColorStop(1, 'rgba(59,130,246,0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);

    // Desk top
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    // Wide monitor
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.roundRect(w * 0.22, h * 0.18, w * 0.56, h * 0.46, 18);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Monitor timeline UI graphic
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(w * 0.26, h * 0.24, w * 0.48, h * 0.22);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(w * 0.26, h * 0.5, w * 0.28, h * 0.035);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(w * 0.34, h * 0.555, w * 0.36, h * 0.035);

    // Stand
    ctx.fillStyle = '#475569';
    ctx.fillRect(w * 0.46, h * 0.64, w * 0.08, h * 0.1);
    ctx.fillRect(w * 0.39, h * 0.72, w * 0.22, h * 0.025);
    return c;
  }

  if (sampleId === 'neon-abstract') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#090D1F');
    bg.addColorStop(0.5, '#1E1B4B');
    bg.addColorStop(1, '#3B0764');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const orb1 = ctx.createRadialGradient(w * 0.3, h * 0.35, 10, w * 0.3, h * 0.35, w * 0.38);
    orb1.addColorStop(0, 'rgba(34,211,238,0.65)');
    orb1.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, w, h);

    const orb2 = ctx.createRadialGradient(w * 0.72, h * 0.65, 10, w * 0.72, h * 0.65, w * 0.4);
    orb2.addColorStop(0, 'rgba(244,63,94,0.65)');
    orb2.addColorStop(1, 'rgba(244,63,94,0)');
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, w, h);

    // Perspective grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 36, h * 0.55);
      ctx.lineTo(w * 0.5 + i * 240, h);
      ctx.stroke();
    }
    for (let j = 0; j < 7; j++) {
      const y = h * 0.56 + Math.pow(j / 6, 1.5) * h * 0.44;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    return c;
  }

  // Default: alpine-vlog (vibrant sunrise mountains & lake)
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  sky.addColorStop(0, '#1D4ED8');
  sky.addColorStop(0.45, '#60A5FA');
  sky.addColorStop(0.82, '#FDE68A');
  sky.addColorStop(1, '#FB923C');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Sun glow
  const sun = ctx.createRadialGradient(w * 0.68, h * 0.44, 10, w * 0.68, h * 0.44, w * 0.26);
  sun.addColorStop(0, '#FFFBEB');
  sun.addColorStop(0.28, 'rgba(253, 224, 71, 0.7)');
  sun.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Far ridge
  ctx.fillStyle = '#3B5998';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.62);
  ctx.lineTo(w * 0.22, h * 0.36);
  ctx.lineTo(w * 0.44, h * 0.54);
  ctx.lineTo(w * 0.7, h * 0.31);
  ctx.lineTo(w, h * 0.56);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Front mountain peak
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.lineTo(w * 0.3, h * 0.42);
  ctx.lineTo(w * 0.58, h * 0.68);
  ctx.lineTo(w * 0.86, h * 0.45);
  ctx.lineTo(w, h * 0.64);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Snow highlight
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(w * 0.3, h * 0.42);
  ctx.lineTo(w * 0.36, h * 0.5);
  ctx.lineTo(w * 0.31, h * 0.49);
  ctx.lineTo(w * 0.25, h * 0.51);
  ctx.closePath();
  ctx.fill();

  // Lake mirror at bottom
  const lake = ctx.createLinearGradient(0, h * 0.68, 0, h);
  lake.addColorStop(0, '#0F172A');
  lake.addColorStop(0.5, '#1E3A8A');
  lake.addColorStop(1, '#0F172A');
  ctx.fillStyle = lake;
  ctx.fillRect(0, h * 0.7, w, h * 0.3);

  ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
  for (let i = 0; i < 9; i++) {
    const rw = w * (0.22 - i * 0.018);
    ctx.fillRect(w * 0.68 - rw / 2, h * (0.73 + i * 0.028), rw, 4);
  }
  return c;
}

export function getFrameSampleImage(sampleId: string): HTMLImageElement {
  const cached = sampleCache.get(sampleId);
  if (cached) return cached;

  const canvas = drawSampleToCanvas(sampleId, 1280, 720);
  const img = new Image();
  img.src = canvas.toDataURL('image/png');
  sampleCache.set(sampleId, img);
  return img;
}
