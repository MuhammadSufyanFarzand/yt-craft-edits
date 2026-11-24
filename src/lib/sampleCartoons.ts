import { DiscoveredImageFile } from './folderReader';

/**
 * Generates crisp, colorful, thick-outlined vector cartoon illustrations across
 * multiple solid backgrounds (White, Chroma Green, Studio Blue, Crimson Red)
 * so users can test multi-color bulk removal, edge-safe preservation, Spot Erase,
 * and ZIP folder export in one click.
 */

interface SampleSpec {
  path: string;
  bgColor: string;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

const INK = '#1E1B2E';

export function drawSampleCat(ctx: CanvasRenderingContext2D) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Tail curled into a loop
  ctx.strokeStyle = INK;
  ctx.lineWidth = 42;
  ctx.beginPath();
  ctx.moveTo(470, 520);
  ctx.bezierCurveTo(640, 520, 660, 310, 540, 320);
  ctx.bezierCurveTo(455, 326, 465, 430, 545, 445);
  ctx.stroke();

  ctx.strokeStyle = '#F97316';
  ctx.lineWidth = 26;
  ctx.stroke();

  // Body
  ctx.fillStyle = '#FB923C';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(350, 505, 130, 145, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // White belly patch
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(350, 530, 68, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ears
  const drawEar = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  drawEar(215, 250, 195, 125, 315, 190);
  drawEar(485, 250, 505, 125, 385, 190);

  // Inner pink ears
  ctx.fillStyle = '#FDA4AF';
  ctx.beginPath();
  ctx.moveTo(232, 232);
  ctx.lineTo(222, 160);
  ctx.lineTo(290, 200);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(468, 232);
  ctx.lineTo(478, 160);
  ctx.lineTo(410, 200);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = '#FB923C';
  ctx.beginPath();
  ctx.ellipse(350, 290, 155, 132, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stripes on forehead
  ctx.fillStyle = '#C2410C';
  for (const dx of [-32, 0, 32]) {
    ctx.beginPath();
    ctx.roundRect(350 + dx - 7, 168, 14, 44, 7);
    ctx.fill();
  }

  // White eyes
  for (const ex of [292, 408]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(ex, 280, 32, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(ex + 4, 282, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex + 10, 274, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // White muzzle
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(350, 344, 62, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Nose & smile
  ctx.fillStyle = '#FB7185';
  ctx.beginPath();
  ctx.moveTo(334, 328);
  ctx.lineTo(366, 328);
  ctx.lineTo(350, 346);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(350, 346);
  ctx.quadraticCurveTo(335, 368, 318, 358);
  ctx.moveTo(350, 346);
  ctx.quadraticCurveTo(365, 368, 382, 358);
  ctx.stroke();

  // Red collar + gold bell
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.roundRect(252, 406, 196, 30, 15);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(350, 442, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function drawSampleRocket(ctx: CanvasRenderingContext2D) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;

  ctx.save();
  ctx.translate(360, 360);
  ctx.rotate(-0.48);

  // Flame
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(-48, 175);
  ctx.quadraticCurveTo(0, 305, 48, 175);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.moveTo(-26, 175);
  ctx.quadraticCurveTo(0, 250, 26, 175);
  ctx.closePath();
  ctx.fill();

  // Fins
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.moveTo(-88, 60);
  ctx.quadraticCurveTo(-165, 130, -140, 210);
  ctx.lineTo(-68, 165);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(88, 60);
  ctx.quadraticCurveTo(165, 130, 140, 210);
  ctx.lineTo(68, 165);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Nozzle
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.roundRect(-55, 145, 110, 40, 12);
  ctx.fill();
  ctx.stroke();

  // White body
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(0, -230);
  ctx.bezierCurveTo(105, -120, 115, 50, 75, 155);
  ctx.lineTo(-75, 155);
  ctx.bezierCurveTo(-115, 50, -105, -120, 0, -230);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Nose cone
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-130, -250, 260, 135);
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(-130, 105, 260, 55);
  ctx.restore();

  // Re-stroke body outline
  ctx.beginPath();
  ctx.moveTo(0, -230);
  ctx.bezierCurveTo(105, -120, 115, 50, 75, 155);
  ctx.lineTo(-75, 155);
  ctx.bezierCurveTo(-115, 50, -105, -120, 0, -230);
  ctx.closePath();
  ctx.stroke();

  // Porthole window
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.arc(0, -20, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(0, -20, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // White glint
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(-12, -32, 10, 16, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawSampleOwl(ctx: CanvasRenderingContext2D) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;

  // Feet
  ctx.fillStyle = '#F59E0B';
  for (const fx of [285, 435]) {
    ctx.beginPath();
    ctx.ellipse(fx, 598, 42, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Wings
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.ellipse(185, 415, 65, 128, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(535, 415, 65, 128, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Body
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.ellipse(360, 385, 178, 215, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ear tufts
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.moveTo(220, 230);
  ctx.lineTo(180, 125);
  ctx.lineTo(295, 185);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(500, 230);
  ctx.lineTo(540, 125);
  ctx.lineTo(425, 185);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream belly
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.ellipse(360, 470, 108, 102, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Feather marks on belly
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 8;
  for (const [x, y] of [
    [320, 445],
    [360, 445],
    [400, 445],
    [340, 490],
    [380, 490],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 16, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  // Big white cartoon eyes
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  for (const ex of [292, 428]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex, 305, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(ex, 305, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 10, 294, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Beak
  ctx.fillStyle = '#EA580C';
  ctx.beginPath();
  ctx.moveTo(332, 345);
  ctx.lineTo(388, 345);
  ctx.lineTo(360, 400);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawSampleTrophy(ctx: CanvasRenderingContext2D) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Handles (creating enclosed background gaps for Spot Erase demonstration!)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 44;
  ctx.beginPath();
  ctx.arc(212, 265, 72, Math.PI * 0.45, Math.PI * 1.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(508, 265, 72, -Math.PI * 0.55, Math.PI * 0.55);
  ctx.stroke();

  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.arc(212, 265, 72, Math.PI * 0.45, Math.PI * 1.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(508, 265, 72, -Math.PI * 0.55, Math.PI * 0.55);
  ctx.stroke();

  // Stem & Base
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.fillStyle = '#EAB308';
  ctx.beginPath();
  ctx.roundRect(325, 425, 70, 95, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(225, 515, 270, 88, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.roundRect(275, 540, 170, 38, 8);
  ctx.fill();
  ctx.stroke();

  // Cup bowl
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(210, 145);
  ctx.lineTo(510, 145);
  ctx.bezierCurveTo(510, 375, 435, 445, 360, 445);
  ctx.bezierCurveTo(285, 445, 210, 375, 210, 145);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rim
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.roundRect(190, 125, 340, 36, 18);
  ctx.fill();
  ctx.stroke();

  // White star emblem in center
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 54 : 24;
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const x = 360 + Math.cos(ang) * r;
    const y = 285 + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawSampleCloudSun(ctx: CanvasRenderingContext2D) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;

  // Sun rays
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 18;
  for (let i = 0; i < 10; i++) {
    const ang = (i * Math.PI * 2) / 10;
    ctx.beginPath();
    ctx.moveTo(445 + Math.cos(ang) * 115, 245 + Math.sin(ang) * 115);
    ctx.lineTo(445 + Math.cos(ang) * 155, 245 + Math.sin(ang) * 155);
    ctx.stroke();
  }

  // Sun disc
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(445, 245, 96, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pure white cartoon cloud (edge flood fill keeps this white cloud solid!)
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(200, 515);
  ctx.arc(205, 440, 75, Math.PI * 0.5, Math.PI * 1.45);
  ctx.arc(305, 370, 92, Math.PI * 1.05, Math.PI * 1.9);
  ctx.arc(430, 400, 82, Math.PI * 1.25, Math.PI * 2.02);
  ctx.arc(495, 455, 60, Math.PI * 1.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute face on white cloud
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(300, 440, 14, 0, Math.PI * 2);
  ctx.arc(400, 440, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FDA4AF';
  ctx.beginPath();
  ctx.ellipse(272, 464, 18, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(428, 464, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(350, 458, 24, 0.15, Math.PI - 0.15);
  ctx.stroke();
}

export function drawSampleRobot(ctx: CanvasRenderingContext2D) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;

  // Antenna
  ctx.beginPath();
  ctx.moveTo(360, 175);
  ctx.lineTo(360, 118);
  ctx.stroke();

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(360, 102, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Legs
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.roundRect(278, 515, 52, 90, 14);
  ctx.roundRect(390, 515, 52, 90, 14);
  ctx.fill();
  ctx.stroke();

  // Arms
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.roundRect(156, 378, 72, 44, 18);
  ctx.roundRect(492, 378, 72, 44, 18);
  ctx.fill();
  ctx.stroke();

  // Torso
  ctx.fillStyle = '#3B82F6';
  ctx.beginPath();
  ctx.roundRect(225, 355, 270, 172, 30);
  ctx.fill();
  ctx.stroke();

  // Chest panel
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(268, 392, 184, 96, 16);
  ctx.fill();
  ctx.stroke();

  // Chest buttons
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.arc(312, 440, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(360, 440, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(408, 440, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = '#60A5FA';
  ctx.beginPath();
  ctx.roundRect(212, 175, 296, 170, 36);
  ctx.fill();
  ctx.stroke();

  // Dark visor
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(245, 212, 230, 90, 22);
  ctx.fill();
  ctx.stroke();

  // Glowing white cartoon eyes inside visor
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(312, 257, 22, 0, Math.PI * 2);
  ctx.arc(408, 257, 22, 0, Math.PI * 2);
  ctx.fill();
}

const SAMPLES: SampleSpec[] = [
  { path: 'cartoon-pack/white-bg/cartoon-cat.png', bgColor: '#FFFFFF', draw: drawSampleCat },
  { path: 'cartoon-pack/green-screen/retro-rocket.png', bgColor: '#16C458', draw: drawSampleRocket },
  { path: 'cartoon-pack/blue-screen/golden-owl.png', bgColor: '#2563EB', draw: drawSampleOwl },
  { path: 'cartoon-pack/red-backdrop/victory-trophy.png', bgColor: '#DC2626', draw: drawSampleTrophy },
  { path: 'cartoon-pack/white-bg/smiling-cloud-sun.png', bgColor: '#FFFFFF', draw: drawSampleCloudSun },
  { path: 'cartoon-pack/green-screen/friendly-robot.png', bgColor: '#22C55E', draw: drawSampleRobot },
];

export async function generateSampleCartoonFiles(): Promise<DiscoveredImageFile[]> {
  const results: DiscoveredImageFile[] = [];

  for (const spec of SAMPLES) {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = spec.bgColor;
    ctx.fillRect(0, 0, 720, 720);
    spec.draw(ctx, 720, 720);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!blob) continue;

    const fileName = spec.path.split('/').pop() || 'sample.png';
    const file = new File([blob], fileName, { type: 'image/png' });
    results.push({ file, relativePath: spec.path });
  }

  return results;
}
