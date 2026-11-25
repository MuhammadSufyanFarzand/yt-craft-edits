export interface SliceSampleObject {
  id: string;
  nameEn: string;
  nameUr: string;
}

export const SLICE_SAMPLES: SliceSampleObject[] = [
  { id: 'city-skyline', nameEn: 'City Skyline (4 Bldgs)', nameUr: 'شہر کی 4 بلڈنگز' },
  { id: 'burj-tower', nameEn: 'Burj Skyscraper', nameUr: 'برج اسکائی اسکریپر' },
  { id: 'modern-tower', nameEn: 'Glass High-Rise', nameUr: 'جدید عمارت' },
  { id: 'rocket-ship', nameEn: 'Space Rocket', nameUr: 'اسپیس راکٹ' },
  { id: 'classic-monument', nameEn: 'Landmark Tower', nameUr: 'تاریخی مینار' },
];

const cachedSamples = new Map<string, HTMLImageElement>();

/**
 * Draws a crisp, transparent-background architectural/object illustration
 * at high resolution (900x1200) so slicing into 25-40 floors stays razor-sharp.
 */
function buildSampleCanvas(sampleId: string): HTMLCanvasElement {
  if (sampleId === 'city-skyline') {
    // Wide multi-building skyline with a clean removable solid sky background
    // and 4 clearly separated architectural buildings for 1-click or lasso selection!
    const w = 1400;
    const h = 920;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { alpha: true })!;

    // Clean solid pale-blue sky (automatically removable via Step 1 Remove BG)
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(0, 0, w, h);

    const ground = 870;

    // Building 1 (Left): Warm Brick & Concrete Office Block
    {
      const bx = 90;
      const bw = 230;
      const topY = 390;
      const g1 = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g1.addColorStop(0, '#9A3412');
      g1.addColorStop(0.55, '#EA580C');
      g1.addColorStop(1, '#7C2D12');
      ctx.fillStyle = g1;
      ctx.beginPath();
      ctx.roundRect(bx, topY, bw, ground - topY, [10, 10, 0, 0]);
      ctx.fill();
      // Roof penthouse
      ctx.fillStyle = '#431407';
      ctx.fillRect(bx + 42, topY - 42, bw - 84, 44);
      // Windows
      for (let r = 0; r < 10; r++) {
        for (let col = 0; col < 4; col++) {
          ctx.fillStyle = (r + col) % 3 === 0 ? '#FEF08A' : '#BAE6FD';
          ctx.fillRect(bx + 22 + col * 48, topY + 24 + r * 42, 34, 24);
        }
      }
      ctx.strokeStyle = '#431407';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, topY, bw, ground - topY);
    }

    // Building 2 (Center-Left): Tall Burj-Style Stepped Supertall Skyscraper
    {
      const cx2 = 540;
      const tiers = [
        { topY: 770, botY: ground, hw: 130 },
        { topY: 660, botY: 774, hw: 106 },
        { topY: 550, botY: 664, hw: 84 },
        { topY: 445, botY: 554, hw: 65 },
        { topY: 345, botY: 449, hw: 48 },
        { topY: 255, botY: 349, hw: 34 },
        { topY: 175, botY: 259, hw: 20 },
      ];
      // Spire
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.moveTo(cx2, 58);
      ctx.lineTo(cx2 + 9, 180);
      ctx.lineTo(cx2 - 9, 180);
      ctx.closePath();
      ctx.fill();

      for (const t of tiers) {
        const tx = cx2 - t.hw;
        const tw = t.hw * 2;
        const th = t.botY - t.topY;
        const g2 = ctx.createLinearGradient(tx, 0, tx + tw, 0);
        g2.addColorStop(0, '#1E293B');
        g2.addColorStop(0.35, '#94A3B8');
        g2.addColorStop(0.55, '#E0F2FE');
        g2.addColorStop(0.8, '#475569');
        g2.addColorStop(1, '#0F172A');
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.roundRect(tx, t.topY, tw, th, [8, 8, 0, 0]);
        ctx.fill();
        for (let fy = t.topY + 12; fy < t.botY - 6; fy += 16) {
          ctx.fillStyle = 'rgba(15,23,42,0.34)';
          ctx.fillRect(tx + 4, fy, tw - 8, 4);
        }
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(tx, t.topY, tw, th);
      }
    }

    // Building 3 (Center-Right): Sleek Blue-Teal Glass Corporate Tower
    {
      const bx = 760;
      const bw = 240;
      const topY = 270;
      const g3 = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g3.addColorStop(0, '#0F172A');
      g3.addColorStop(0.52, '#1E3A8A');
      g3.addColorStop(0.54, '#0EA5E9');
      g3.addColorStop(1, '#0369A1');
      ctx.fillStyle = g3;
      ctx.beginPath();
      ctx.moveTo(bx, topY + 55);
      ctx.lineTo(bx + bw, topY);
      ctx.lineTo(bx + bw, ground);
      ctx.lineTo(bx, ground);
      ctx.closePath();
      ctx.fill();

      for (let r = 0; r < 14; r++) {
        const wy = topY + 70 + r * 38;
        ctx.fillStyle = 'rgba(224,242,254,0.85)';
        ctx.fillRect(bx + 16, wy, bw - 32, 16);
        ctx.fillStyle = 'rgba(15,23,42,0.35)';
        ctx.fillRect(bx + 16, wy + 16, bw - 32, 4);
      }
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx, topY + 55);
      ctx.lineTo(bx + bw, topY);
      ctx.lineTo(bx + bw, ground);
      ctx.lineTo(bx, ground);
      ctx.closePath();
      ctx.stroke();
    }

    // Building 4 (Far Right): Golden Sandstone Heritage Dome Tower
    {
      const cx4 = 1190;
      const bw = 210;
      const bx = cx4 - bw / 2;
      const topY = 420;
      const g4 = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g4.addColorStop(0, '#92400E');
      g4.addColorStop(0.42, '#F59E0B');
      g4.addColorStop(0.65, '#FDE68A');
      g4.addColorStop(1, '#78350F');
      ctx.fillStyle = g4;
      ctx.fillRect(bx, topY, bw, ground - topY);

      // Dome crown
      ctx.beginPath();
      ctx.arc(cx4, topY, 82, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(cx4 - 5, topY - 128, 10, 52);

      // Arched windows
      for (let r = 0; r < 5; r++) {
        for (let col = 0; col < 3; col++) {
          const wx = bx + 26 + col * 58;
          const wy = topY + 34 + r * 78;
          ctx.fillStyle = '#451A03';
          ctx.beginPath();
          ctx.arc(wx + 18, wy + 18, 18, Math.PI, 0);
          ctx.lineTo(wx + 36, wy + 52);
          ctx.lineTo(wx, wy + 52);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, topY, bw, ground - topY);
    }

    return c;
  }

  const w = 900;
  const h = 1200;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { alpha: true })!;
  ctx.clearRect(0, 0, w, h);

  const cx = w / 2;

  if (sampleId === 'burj-tower') {
    // Iconic Burj Khalifa inspired stepped supertall skyscraper
    const tiers: { topY: number; botY: number; halfW: number; wingOffset: number }[] = [
      // Podium & lower Y-wings
      { topY: 1060, botY: 1180, halfW: 230, wingOffset: 0 },
      { topY: 940, botY: 1065, halfW: 185, wingOffset: 6 },
      { topY: 820, botY: 945, halfW: 152, wingOffset: -5 },
      { topY: 700, botY: 825, halfW: 124, wingOffset: 4 },
      { topY: 590, botY: 705, halfW: 100, wingOffset: -4 },
      { topY: 485, botY: 595, halfW: 78, wingOffset: 3 },
      { topY: 390, botY: 490, halfW: 58, wingOffset: -2 },
      { topY: 300, botY: 395, halfW: 42, wingOffset: 2 },
      { topY: 220, botY: 305, halfW: 28, wingOffset: 0 },
      { topY: 145, botY: 225, halfW: 17, wingOffset: 0 },
    ];

    // Needle spire
    const spireGrad = ctx.createLinearGradient(cx - 10, 0, cx + 10, 0);
    spireGrad.addColorStop(0, '#94A3B8');
    spireGrad.addColorStop(0.5, '#F8FAFC');
    spireGrad.addColorStop(1, '#475569');
    ctx.fillStyle = spireGrad;
    ctx.beginPath();
    ctx.moveTo(cx, 24);
    ctx.lineTo(cx + 10, 150);
    ctx.lineTo(cx - 10, 150);
    ctx.closePath();
    ctx.fill();

    // Draw each setback tier with metallic glass facade + mullions
    for (const tier of tiers) {
      const tx = cx - tier.halfW + tier.wingOffset;
      const tw = tier.halfW * 2;
      const th = tier.botY - tier.topY;

      // Left shadowed wing, center bright glass core, right steel wing
      const bodyGrad = ctx.createLinearGradient(tx, 0, tx + tw, 0);
      bodyGrad.addColorStop(0, '#334155');
      bodyGrad.addColorStop(0.24, '#64748B');
      bodyGrad.addColorStop(0.45, '#E2E8F0');
      bodyGrad.addColorStop(0.58, '#93C5FD');
      bodyGrad.addColorStop(0.8, '#475569');
      bodyGrad.addColorStop(1, '#1E293B');

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(tx, tier.topY, tw, th, [12, 12, 2, 2]);
      ctx.fill();

      // Horizontal floor spandrel bands (gives authentic floor-by-floor texture)
      const floorStep = 14;
      for (let fy = tier.topY + 10; fy < tier.botY - 4; fy += floorStep) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
        ctx.fillRect(tx + 3, fy, tw - 6, 4);
        ctx.fillStyle = 'rgba(248, 250, 252, 0.32)';
        ctx.fillRect(tx + 3, fy + 4, tw - 6, 2);
      }

      // Vertical silver ribs
      const ribCount = Math.max(3, Math.round(tw / 28));
      for (let r = 1; r < ribCount; r++) {
        const rx = tx + (tw * r) / ribCount;
        ctx.fillStyle = r === Math.floor(ribCount / 2) ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.22)';
        ctx.fillRect(rx - 1.5, tier.topY + 4, 3, th - 4);
      }

      // Crisp setback crown rim
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(tx + 4, tier.topY, tw - 8, 5);
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(tx, tier.topY, tw, th);
    }

    // Center entrance glass atrium
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(cx - 46, 1110, 92, 70, [14, 14, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(cx - 34, 1122, 68, 58);

    return c;
  }

  if (sampleId === 'modern-tower') {
    // Sleek contemporary twin-facade architectural glass skyscraper
    const bx = 220;
    const bw = 460;
    const topY = 140;
    const botY = 1175;

    // Rooftop antenna & mechanical crown
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 120, 95, 240, 50);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(cx - 5, 35, 10, 65);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(cx, 35, 9, 0, Math.PI * 2);
    ctx.fill();

    // Main concrete & glass body
    const facade = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    facade.addColorStop(0, '#1E293B');
    facade.addColorStop(0.55, '#334155');
    facade.addColorStop(0.56, '#0F172A');
    facade.addColorStop(1, '#1E293B');
    ctx.fillStyle = facade;
    ctx.beginPath();
    ctx.roundRect(bx, topY, bw, botY - topY, [14, 14, 0, 0]);
    ctx.fill();

    // 18 illuminated glass floors
    const floors = 18;
    const floorH = (botY - topY - 40) / floors;
    for (let f = 0; f < floors; f++) {
      const fy = topY + 20 + f * floorH;
      // White architectural slab
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(bx - 6, fy + floorH - 9, bw + 12, 9);

      // Left bright sunlit glass panes
      for (let col = 0; col < 5; col++) {
        const wx = bx + 20 + col * 44;
        const winGrad = ctx.createLinearGradient(wx, fy, wx, fy + floorH - 12);
        winGrad.addColorStop(0, (f + col) % 4 === 0 ? '#FDE68A' : '#38BDF8');
        winGrad.addColorStop(1, '#0284C7');
        ctx.fillStyle = winGrad;
        ctx.fillRect(wx, fy + 4, 34, floorH - 16);
      }
      // Right deeper blue side facade
      for (let col = 0; col < 4; col++) {
        const wx = bx + 266 + col * 44;
        ctx.fillStyle = (f * 3 + col) % 5 === 0 ? '#F59E0B' : '#1D4ED8';
        ctx.fillRect(wx, fy + 4, 34, floorH - 16);
      }
    }

    // Ground lobby
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(bx, botY - 82, bw, 82);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(bx + 150, botY - 64, 160, 64);

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    ctx.strokeRect(bx, topY, bw, botY - topY);
    return c;
  }

  if (sampleId === 'rocket-ship') {
    // Classic multi-stage orbital rocket
    // Side fins
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(cx - 105, 860);
    ctx.lineTo(cx - 225, 1120);
    ctx.lineTo(cx - 110, 1085);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx + 105, 860);
    ctx.lineTo(cx + 225, 1120);
    ctx.lineTo(cx + 110, 1085);
    ctx.closePath();
    ctx.fill();

    // Main rocket hull
    const hull = ctx.createLinearGradient(cx - 125, 0, cx + 125, 0);
    hull.addColorStop(0, '#CBD5E1');
    hull.addColorStop(0.38, '#FFFFFF');
    hull.addColorStop(0.75, '#E2E8F0');
    hull.addColorStop(1, '#64748B');
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(cx, 55);
    ctx.bezierCurveTo(cx + 118, 220, cx + 125, 500, cx + 112, 1090);
    ctx.lineTo(cx - 112, 1090);
    ctx.bezierCurveTo(cx - 125, 500, cx - 118, 220, cx, 55);
    ctx.closePath();
    ctx.fill();

    // Red nose cone
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(cx - 140, 40, 280, 195);
    // Stage divider bands
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(cx - 140, 490, 280, 22);
    ctx.fillRect(cx - 140, 790, 280, 24);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(cx - 140, 995, 280, 32);
    ctx.restore();

    // Outline
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, 55);
    ctx.bezierCurveTo(cx + 118, 220, cx + 125, 500, cx + 112, 1090);
    ctx.lineTo(cx - 112, 1090);
    ctx.bezierCurveTo(cx - 125, 500, cx - 118, 220, cx, 55);
    ctx.closePath();
    ctx.stroke();

    // Porthole window
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(cx, 365, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(cx, 365, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(cx - 14, 351, 14, 0, Math.PI * 2);
    ctx.fill();

    // Engine nozzles at bottom
    ctx.fillStyle = '#334155';
    for (const nx of [-58, 0, 58]) {
      ctx.beginPath();
      ctx.moveTo(cx + nx - 22, 1090);
      ctx.lineTo(cx + nx + 22, 1090);
      ctx.lineTo(cx + nx + 34, 1175);
      ctx.lineTo(cx + nx - 34, 1175);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    return c;
  }

  // Classic sandstone monument / historical minaret tower
  const stoneGrad = ctx.createLinearGradient(cx - 210, 0, cx + 210, 0);
  stoneGrad.addColorStop(0, '#92400E');
  stoneGrad.addColorStop(0.35, '#F59E0B');
  stoneGrad.addColorStop(0.55, '#FDE68A');
  stoneGrad.addColorStop(0.85, '#B45309');
  stoneGrad.addColorStop(1, '#78350F');

  // Stepped base pedestal
  ctx.fillStyle = stoneGrad;
  ctx.fillRect(cx - 220, 1040, 440, 140);
  ctx.fillRect(cx - 170, 960, 340, 85);

  // Tapered main shaft
  ctx.beginPath();
  ctx.moveTo(cx - 132, 965);
  ctx.lineTo(cx - 72, 260);
  ctx.lineTo(cx + 72, 260);
  ctx.lineTo(cx + 132, 965);
  ctx.closePath();
  ctx.fill();

  // Horizontal decorative balconies
  for (const [by, bw] of [
    [760, 268],
    [540, 224],
    [340, 186],
  ]) {
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2, by, bw, 24, 6);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Dome crown
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(cx, 255, 72, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(cx - 5, 110, 10, 80);
  ctx.beginPath();
  ctx.arc(cx, 115, 14, 0, Math.PI * 2);
  ctx.fill();

  // Stone masonry lines
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 300; y < 1160; y += 34) {
    ctx.beginPath();
    ctx.moveTo(cx - 210, y);
    ctx.lineTo(cx + 210, y);
    ctx.stroke();
  }

  // Grand arched gateway
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.arc(cx, 1095, 52, Math.PI, 0);
  ctx.lineTo(cx + 52, 1180);
  ctx.lineTo(cx - 52, 1180);
  ctx.closePath();
  ctx.fill();

  return c;
}

export function getSliceSampleImage(sampleId: string): HTMLImageElement {
  const existing = cachedSamples.get(sampleId);
  if (existing) return existing;
  const c = buildSampleCanvas(sampleId);
  const img = new Image();
  img.src = c.toDataURL('image/png');
  cachedSamples.set(sampleId, img);
  return img;
}
