/**
 * Built-in high-resolution procedural sample canvases for testing the B-Roll Highlight &
 * Blotch Animator immediately (Vintage Map, Archive Editorial Article, Architectural Plan).
 */

export interface BRollSampleSpec {
  id: string;
  titleEn: string;
  titleUr: string;
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

function drawVintageMap(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Warm paper sea backdrop
  ctx.fillStyle = '#E8EEF2';
  ctx.fillRect(0, 0, w, h);

  // Subtle lat/lon grid
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 80; x < w; x += 100) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 70; y < h; y += 90) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Main landmass
  ctx.fillStyle = '#F5EFE1';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(140, 120);
  ctx.bezierCurveTo(320, 60, 560, 75, 760, 115);
  ctx.bezierCurveTo(960, 155, 1120, 110, 1170, 250);
  ctx.bezierCurveTo(1200, 390, 1090, 520, 980, 610);
  ctx.bezierCurveTo(850, 680, 650, 650, 520, 580);
  ctx.bezierCurveTo(380, 540, 210, 610, 130, 490);
  ctx.bezierCurveTo(75, 370, 85, 220, 140, 120);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Secondary eastern island
  ctx.beginPath();
  ctx.moveTo(1060, 565);
  ctx.bezierCurveTo(1160, 535, 1230, 595, 1210, 665);
  ctx.bezierCurveTo(1165, 700, 1065, 675, 1045, 620);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Internal province boundaries (dashed lines — ideal for drawing region highlights!)
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;

  // North-South border
  ctx.beginPath();
  ctx.moveTo(560, 88);
  ctx.quadraticCurveTo(595, 260, 520, 380);
  ctx.quadraticCurveTo(465, 475, 525, 580);
  ctx.stroke();

  // East-West border
  ctx.beginPath();
  ctx.moveTo(110, 340);
  ctx.quadraticCurveTo(340, 320, 520, 380);
  ctx.quadraticCurveTo(780, 420, 1130, 345);
  ctx.stroke();

  // Eastern district split
  ctx.beginPath();
  ctx.moveTo(835, 130);
  ctx.quadraticCurveTo(860, 275, 815, 390);
  ctx.quadraticCurveTo(790, 510, 850, 645);
  ctx.stroke();
  ctx.restore();

  // Winding river
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(290, 95);
  ctx.bezierCurveTo(340, 220, 260, 310, 390, 405);
  ctx.bezierCurveTo(485, 470, 435, 540, 460, 610);
  ctx.stroke();

  // Mountain ridges
  ctx.strokeStyle = '#78716C';
  ctx.lineWidth = 2.5;
  const peaks = [
    [660, 180],
    [705, 165],
    [745, 190],
    [685, 210],
    [930, 235],
    [975, 220],
    [1015, 248],
  ];
  for (const [px, py] of peaks) {
    ctx.beginPath();
    ctx.moveTo(px - 22, py + 16);
    ctx.lineTo(px, py - 14);
    ctx.lineTo(px + 22, py + 16);
    ctx.stroke();
  }

  // Trade routes
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(260, 240);
  ctx.lineTo(440, 265);
  ctx.lineTo(665, 315);
  ctx.lineTo(945, 455);
  ctx.stroke();
  ctx.restore();

  // City dots & labels
  const cities: Array<[number, number, string, boolean]> = [
    [260, 240, 'NORTHPORT', true],
    [440, 265, 'VALE CROSSING', false],
    [665, 315, 'CENTRAL CITADEL', true],
    [965, 285, 'HIGHRIDGE', false],
    [295, 470, 'WESTHAVEN', false],
    [655, 515, 'SOUTHFORD', true],
    [945, 455, 'EAST BAY', false],
  ];

  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  for (const [cx, cy, label, isCapital] of cities) {
    ctx.fillStyle = isCapital ? '#1E293B' : '#475569';
    ctx.beginPath();
    ctx.arc(cx, cy, isCapital ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    if (isCapital) {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#334155';
    ctx.fillText(label, cx + 16, cy + 5);
  }

  // Province Watermark Names
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(71, 85, 105, 0.35)';
  ctx.fillText('NORTHERN REACH', 210, 175);
  ctx.fillText('CROWN PROVINCE', 585, 255);
  ctx.fillText('EASTERN MARCH', 875, 195);
  ctx.fillText('SOUTHERN VALLEY', 575, 580);

  // Compass Rose (bottom left)
  const rx = 115;
  const ry = 615;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rx, ry, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(rx, ry - 44);
  ctx.lineTo(rx + 9, ry);
  ctx.lineTo(rx, ry + 44);
  ctx.lineTo(rx - 9, ry);
  ctx.closePath();
  ctx.fill();
  ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', rx, ry - 52);
}

function drawArchiveArticle(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#F7F4EC';
  ctx.fillRect(0, 0, w, h);

  // Outer editorial frame
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 38, w - 96, h - 76);

  // Masthead
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE CHRONICLE DISPATCH', w / 2, 102);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(76, 120);
  ctx.lineTo(w - 76, 120);
  ctx.moveTo(76, 126);
  ctx.lineTo(w - 76, 126);
  ctx.stroke();

  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText('VOL. XIV  ·  SPECIAL REPORT  ·  HISTORICAL ARCHIVE EDITION', w / 2, 148);

  // Main Headline
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('Breakthrough Survey Maps Seven Key', 82, 206);
  ctx.fillText('Crossing Points Along the Valley Route', 82, 248);

  // Columns of crisp readable text lines
  const linesCol1 = [
    'Engineers reviewing the northern corridor',
    'identified four major structural zones where',
    'traffic converged during the spring season.',
    'Field notes emphasize that synchronized',
    'movement amplified lateral stress across',
    'the primary iron suspension span.',
    '',
    'Observers stationed along the western bank',
    'recorded clear rhythmic oscillations seconds',
    'before the eastern anchor bolt fractured.',
    'Following the inquiry, a standing directive',
    'required all marching columns to break step',
    'prior to entering any suspended roadway.',
  ];

  const linesCol2 = [
    'Subsequent inspections across neighboring',
    'districts confirmed similar design tolerances.',
    'Reinforced timber decking and cast-iron',
    'tie rods were retrofitted within nine months',
    'to prevent resonant failure under load.',
    '',
    'Key Findings Summary:',
    '1. Anchor bolts showed fatigue along seam B.',
    '2. Periodic cadence matched natural frequency.',
    '3. Immediate safety rules adopted nationwide.',
  ];

  ctx.font = '400 18px Georgia, serif';
  ctx.fillStyle = '#1E293B';
  linesCol1.forEach((line, idx) => {
    ctx.fillText(line, 82, 302 + idx * 29);
  });

  // Right diagram inset box
  ctx.fillStyle = '#EAE4D3';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.fillRect(665, 282, 525, 190);
  ctx.strokeRect(665, 282, 525, 190);

  // Simple suspension bridge diagram inside inset
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(695, 420);
  ctx.lineTo(1160, 420);
  ctx.moveTo(790, 325);
  ctx.lineTo(790, 445);
  ctx.moveTo(1065, 325);
  ctx.lineTo(1065, 445);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(695, 418);
  ctx.quadraticCurveTo(745, 390, 790, 330);
  ctx.quadraticCurveTo(927, 430, 1065, 330);
  ctx.quadraticCurveTo(1110, 390, 1160, 418);
  ctx.stroke();

  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#334155';
  ctx.fillText('FIG. 2 — SUSPENSION LOAD PROFILE', 688, 308);

  ctx.font = '400 18px Georgia, serif';
  ctx.fillStyle = '#1E293B';
  linesCol2.forEach((line, idx) => {
    ctx.fillText(line, 665, 505 + idx * 24);
  });
}

function drawBlueprintDiagram(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, w, h);

  // Architectural grid
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Building outer walls
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 6;
  ctx.fillRect(140, 110, 1000, 500);
  ctx.strokeRect(140, 110, 1000, 500);

  // Interior walls
  ctx.lineWidth = 4;
  const rooms: Array<[number, number, number, number, string]> = [
    [140, 110, 330, 260, 'ZONE A — MAIN HALL'],
    [470, 110, 360, 260, 'ZONE B — CENTRAL LAB'],
    [830, 110, 310, 260, 'ZONE C — ARCHIVE'],
    [140, 370, 480, 240, 'ZONE D — ASSEMBLY BAY'],
    [620, 370, 520, 240, 'ZONE E — DISPATCH'],
  ];

  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#334155';
  for (const [x, y, rw, rh, label] of rooms) {
    ctx.strokeRect(x, y, rw, rh);
    ctx.fillText(label, x + 24, y + 42);
  }

  // Equipment blocks
  ctx.fillStyle = '#F1F5F9';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;
  ctx.fillRect(520, 190, 260, 120);
  ctx.strokeRect(520, 190, 260, 120);

  ctx.fillRect(210, 445, 340, 110);
  ctx.strokeRect(210, 445, 340, 110);

  ctx.fillRect(710, 445, 340, 110);
  ctx.strokeRect(710, 445, 340, 110);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('FACILITY LAYOUT — FLOOR PLAN 01', 140, 82);
}

export const BROLL_SAMPLES: BRollSampleSpec[] = [
  {
    id: 'vintage-map',
    titleEn: 'Vintage Map',
    titleUr: 'نقشہ (Map)',
    width: 1280,
    height: 720,
    draw: drawVintageMap,
  },
  {
    id: 'archive-article',
    titleEn: 'Newspaper Clipping',
    titleUr: 'اخبار مضمون',
    width: 1280,
    height: 720,
    draw: drawArchiveArticle,
  },
  {
    id: 'floor-blueprint',
    titleEn: 'Zone Diagram',
    titleUr: 'زون ڈایاگرام',
    width: 1280,
    height: 720,
    draw: drawBlueprintDiagram,
  },
];

export function renderBRollSampleDataUrl(sampleId: string): string {
  const spec = BROLL_SAMPLES.find((s) => s.id === sampleId) ?? BROLL_SAMPLES[0];
  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  spec.draw(ctx, spec.width, spec.height);
  return canvas.toDataURL('image/png');
}
