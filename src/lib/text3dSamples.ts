import { Text3DPlacementPresetId } from '../types/text3d';

export interface Text3DSampleScene {
  id: string;
  titleEn: string;
  titleUr: string;
  defaultPreset: Text3DPlacementPresetId;
  defaultText: string;
}

export const TEXT3D_SAMPLES: Text3DSampleScene[] = [
  {
    id: 'winding-road',
    titleEn: 'Winding Road Bend',
    titleUr: 'مڑتی ہوئی سڑک',
    defaultPreset: 'road-curve',
    defaultText: 'NEXT TURN AHEAD',
  },
  {
    id: 'drone-highway',
    titleEn: 'Drone Top-Down Road',
    titleUr: 'اوپر سے ڈرون شاٹ',
    defaultPreset: 'drone-topdown',
    defaultText: 'ROUTE 01',
  },
  {
    id: 'city-avenue',
    titleEn: 'City Street & Wall',
    titleUr: 'شہر کی سڑک اور دیوار',
    defaultPreset: 'wall-left',
    defaultText: 'DOWNTOWN',
  },
];

/**
 * Generates crisp 1920x1080 procedural photography-style sample backdrops
 * so users can test road-curved 3D text and drone top-down 3D text immediately.
 */
export function renderText3DSampleDataUrl(sampleId: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  if (sampleId === 'drone-highway') {
    // Top-down drone view of lush coastal forest & curving grey highway
    const groundGrad = ctx.createLinearGradient(0, 0, 1920, 1080);
    groundGrad.addColorStop(0, '#1B3B2B');
    groundGrad.addColorStop(0.5, '#254D38');
    groundGrad.addColorStop(1, '#1A3528');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, 0, 1920, 1080);

    // Subtle terrain contour bands
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.ellipse(200 + i * 110, 180 + (i % 4) * 230, 180, 90, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wide sweeping aerial highway seen from straight above
    ctx.save();
    ctx.lineCap = 'round';
    // Shoulder gravel
    ctx.strokeStyle = '#6B7280';
    ctx.lineWidth = 430;
    ctx.beginPath();
    ctx.moveTo(-80, 760);
    ctx.bezierCurveTo(560, 720, 1180, 420, 2020, 340);
    ctx.stroke();

    // Dark asphalt road surface
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 370;
    ctx.beginPath();
    ctx.moveTo(-80, 760);
    ctx.bezierCurveTo(560, 720, 1180, 420, 2020, 340);
    ctx.stroke();

    // Crisp outer lane lines
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-80, 600);
    ctx.bezierCurveTo(560, 560, 1180, 260, 2020, 180);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-80, 920);
    ctx.bezierCurveTo(560, 880, 1180, 580, 2020, 500);
    ctx.stroke();

    // Dashed center yellow divider
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 10;
    ctx.setLineDash([48, 42]);
    ctx.beginPath();
    ctx.moveTo(-80, 760);
    ctx.bezierCurveTo(560, 720, 1180, 420, 2020, 340);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Top-down tree canopies with sunlit highlights and cast shadows
    const treeSpots = [
      [140, 180, 72], [320, 260, 86], [520, 140, 78], [760, 210, 92], [1020, 120, 70],
      [1580, 820, 88], [1760, 720, 96], [1340, 910, 82], [1080, 950, 76], [840, 960, 68],
      [210, 420, 64], [1480, 960, 72], [1820, 940, 85], [640, 340, 58], [1260, 740, 62],
    ];
    for (const [tx, ty, tr] of treeSpots) {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.arc(tx + 24, ty + 26, tr, 0, Math.PI * 2);
      ctx.fill();

      const tg = ctx.createRadialGradient(tx - tr * 0.25, ty - tr * 0.25, tr * 0.1, tx, ty, tr);
      tg.addColorStop(0, '#4ADE80');
      tg.addColorStop(0.45, '#15803D');
      tg.addColorStop(1, '#14532D');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
    }
    return canvas.toDataURL('image/jpeg', 0.92);
  }

  if (sampleId === 'city-avenue') {
    // Sunset city street with bold angled left/right buildings & road
    const sky = ctx.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, '#0F172A');
    sky.addColorStop(0.55, '#1E3A8A');
    sky.addColorStop(1, '#FB923C');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1920, 580);

    // Asphalt ground
    const ground = ctx.createLinearGradient(0, 540, 0, 1080);
    ground.addColorStop(0, '#1E293B');
    ground.addColorStop(1, '#0F172A');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 540, 1920, 540);

    // Left perspective building facade (great for Wall Left 3D text!)
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(860, 340);
    ctx.lineTo(860, 620);
    ctx.lineTo(0, 920);
    ctx.closePath();
    ctx.fill();

    // Architectural window grid on left wall
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 3;
    for (let r = 1; r <= 5; r++) {
      const t = r / 6;
      ctx.beginPath();
      ctx.moveTo(0, 40 + t * 880);
      ctx.lineTo(860, 340 + t * 280);
      ctx.stroke();
    }

    // Right perspective building facade
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.moveTo(1920, 70);
    ctx.lineTo(1120, 350);
    ctx.lineTo(1120, 620);
    ctx.lineTo(1920, 920);
    ctx.closePath();
    ctx.fill();

    // Central vanishing street road
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(860, 600);
    ctx.lineTo(1120, 600);
    ctx.lineTo(1760, 1080);
    ctx.lineTo(180, 1080);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 10;
    ctx.setLineDash([40, 32]);
    ctx.beginPath();
    ctx.moveTo(990, 610);
    ctx.lineTo(975, 1080);
    ctx.stroke();
    ctx.setLineDash([]);
    return canvas.toDataURL('image/jpeg', 0.92);
  }

  // Default: 'winding-road' — Dramatic scenic mountain asphalt road curving into the distance!
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 450);
  skyGrad.addColorStop(0, '#1D4ED8');
  skyGrad.addColorStop(0.55, '#60A5FA');
  skyGrad.addColorStop(1, '#DBEAFE');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1920, 470);

  // Distant mountain range
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(280, 230);
  ctx.lineTo(620, 360);
  ctx.lineTo(980, 190);
  ctx.lineTo(1360, 340);
  ctx.lineTo(1680, 210);
  ctx.lineTo(1920, 340);
  ctx.lineTo(1920, 470);
  ctx.lineTo(0, 470);
  ctx.closePath();
  ctx.fill();

  // Rolling green hills / valley floor
  const valley = ctx.createLinearGradient(0, 410, 0, 1080);
  valley.addColorStop(0, '#3F6212');
  valley.addColorStop(0.4, '#365314');
  valley.addColorStop(1, '#1A2E05');
  ctx.fillStyle = valley;
  ctx.fillRect(0, 410, 1920, 670);

  // Winding asphalt road sweeping gracefully from bottom-left around a broad curve toward right-horizon!
  ctx.save();
  // Road shoulder
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(150, 1080);
  ctx.bezierCurveTo(340, 740, 740, 550, 1290, 430);
  ctx.lineTo(1430, 430);
  ctx.bezierCurveTo(1060, 560, 1140, 790, 1660, 1080);
  ctx.closePath();
  ctx.fill();

  // Main asphalt
  const roadGrad = ctx.createLinearGradient(0, 430, 0, 1080);
  roadGrad.addColorStop(0, '#475569');
  roadGrad.addColorStop(0.45, '#334155');
  roadGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = roadGrad;
  ctx.beginPath();
  ctx.moveTo(190, 1080);
  ctx.bezierCurveTo(375, 745, 765, 555, 1310, 430);
  ctx.lineTo(1410, 430);
  ctx.bezierCurveTo(1030, 560, 1105, 790, 1620, 1080);
  ctx.closePath();
  ctx.fill();

  // Subtle asphalt grain texture streaks
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const y = 470 + i * 15;
    ctx.beginPath();
    ctx.moveTo(250, y);
    ctx.lineTo(1550, y);
    ctx.stroke();
  }

  // Crisp white outer road lines
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(225, 1080);
  ctx.bezierCurveTo(405, 750, 785, 560, 1320, 430);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(1580, 1080);
  ctx.bezierCurveTo(1080, 790, 1015, 562, 1398, 430);
  ctx.stroke();

  // Center curved dashed road stripe
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
  ctx.lineWidth = 8;
  ctx.setLineDash([42, 34]);
  ctx.beginPath();
  ctx.moveTo(910, 1080);
  ctx.bezierCurveTo(750, 770, 900, 560, 1360, 430);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.92);
}
