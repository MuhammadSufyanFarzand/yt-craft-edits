import { MinimalBuiltInPropId } from '../types/minimalTemplates';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * High-craft procedural studio editorial illustrations drawn in local coordinates centered at (0, 0)
 * inside a bounding box of [-size/2, size/2]. Every prop can be swapped with any uploaded user image.
 */
export function drawBuiltInMinimalProp(
  ctx: CanvasRenderingContext2D,
  prop: MinimalBuiltInPropId,
  size: number,
  timeSec: number,
  accentColor: string
) {
  const r = size * 0.5;
  ctx.save();

  switch (prop) {
    case 'coffee-cup': {
      // Iconic matte minimalist takeaway coffee cup with sleeve & black lid
      const topW = size * 0.62;
      const botW = size * 0.42;
      const h = size * 0.84;
      const topY = -h * 0.44;
      const botY = h * 0.5;

      // Cup white body with subtle cylindrical shading
      const bodyGrad = ctx.createLinearGradient(-topW * 0.5, 0, topW * 0.5, 0);
      bodyGrad.addColorStop(0, '#D4D4D8');
      bodyGrad.addColorStop(0.28, '#FFFFFF');
      bodyGrad.addColorStop(0.68, '#F4F4F5');
      bodyGrad.addColorStop(1, '#A1A1AA');
      ctx.beginPath();
      ctx.moveTo(-topW * 0.48, topY + h * 0.14);
      ctx.lineTo(topW * 0.48, topY + h * 0.14);
      ctx.lineTo(botW * 0.5, botY);
      ctx.quadraticCurveTo(0, botY + h * 0.06, -botW * 0.5, botY);
      ctx.closePath();
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // Matte charcoal cardboard sleeve
      const sTop = topY + h * 0.29;
      const sBot = topY + h * 0.78;
      const sTopW = topW * 0.46;
      const sBotW = botW * 0.56;
      const sleeveGrad = ctx.createLinearGradient(-sTopW, 0, sTopW, 0);
      sleeveGrad.addColorStop(0, '#3F3F46');
      sleeveGrad.addColorStop(0.32, '#71717A');
      sleeveGrad.addColorStop(0.75, '#52525B');
      sleeveGrad.addColorStop(1, '#27272A');
      ctx.beginPath();
      ctx.moveTo(-sTopW, sTop);
      ctx.lineTo(sTopW, sTop);
      ctx.lineTo(sBotW, sBot);
      ctx.quadraticCurveTo(0, sBot + h * 0.045, -sBotW, sBot);
      ctx.closePath();
      ctx.fillStyle = sleeveGrad;
      ctx.fill();

      // Subtle cup icon + wordmark on sleeve
      ctx.fillStyle = '#18181B';
      ctx.font = `italic 700 ${Math.round(size * 0.12)}px "Playfair Display", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Coffee', 0, (sTop + sBot) * 0.5 - size * 0.04);
      ctx.beginPath();
      ctx.arc(0, (sTop + sBot) * 0.5 + size * 0.09, size * 0.055, 0, Math.PI);
      ctx.fill();

      // Matte black snap lid
      const lidGrad = ctx.createLinearGradient(-topW * 0.55, 0, topW * 0.55, 0);
      lidGrad.addColorStop(0, '#09090B');
      lidGrad.addColorStop(0.35, '#3F3F46');
      lidGrad.addColorStop(0.7, '#18181B');
      lidGrad.addColorStop(1, '#09090B');
      roundRectPath(ctx, -topW * 0.54, topY + h * 0.05, topW * 1.08, h * 0.1, size * 0.025);
      ctx.fillStyle = lidGrad;
      ctx.fill();
      roundRectPath(ctx, -topW * 0.46, topY - h * 0.03, topW * 0.92, h * 0.09, size * 0.02);
      ctx.fillStyle = lidGrad;
      ctx.fill();
      break;
    }

    case 'latte-overhead': {
      // Overhead ceramic saucer + latte cup + monochrome heart art + scattered beans
      // Saucer
      const saucerGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 0.92);
      saucerGrad.addColorStop(0, '#FFFFFF');
      saucerGrad.addColorStop(0.75, '#E4E4E7');
      saucerGrad.addColorStop(1, '#A1A1AA');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.fillStyle = saucerGrad;
      ctx.fill();

      // Roasted beans peeking around saucer bottom-left
      const beanCoords = [
        [-0.55, 0.42, 0.3], [-0.42, 0.58, -0.5], [-0.25, 0.68, 0.8],
        [-0.64, 0.24, -0.2], [0.58, -0.35, 0.6], [0.46, -0.52, -0.4],
      ];
      beanCoords.forEach(([bx, by, ang]) => {
        ctx.save();
        ctx.translate(bx * r, by * r);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.11, r * 0.075, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.strokeStyle = '#52525B';
        ctx.lineWidth = Math.max(1, size * 0.008);
        ctx.beginPath();
        ctx.moveTo(-r * 0.08, 0);
        ctx.quadraticCurveTo(0, r * 0.03, r * 0.08, 0);
        ctx.stroke();
        ctx.restore();
      });

      // Cup handle right
      roundRectPath(ctx, r * 0.58, -r * 0.1, r * 0.36, r * 0.2, r * 0.09);
      ctx.fillStyle = '#E4E4E7';
      ctx.fill();

      // Outer cup rim
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#D4D4D8';
      ctx.lineWidth = size * 0.015;
      ctx.stroke();

      // Dark espresso crema + milk foam swirl
      const foamGrad = ctx.createRadialGradient(-r * 0.12, -r * 0.12, r * 0.06, 0, 0, r * 0.58);
      foamGrad.addColorStop(0, '#F4F4F5');
      foamGrad.addColorStop(0.62, '#A1A1AA');
      foamGrad.addColorStop(0.85, '#3F3F46');
      foamGrad.addColorStop(1, '#18181B');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.57, 0, Math.PI * 2);
      ctx.fillStyle = foamGrad;
      ctx.fill();

      // Dark latte heart center
      ctx.save();
      ctx.translate(0, r * 0.04);
      const hs = r * 0.26;
      ctx.beginPath();
      ctx.moveTo(0, hs * 0.9);
      ctx.bezierCurveTo(-hs * 1.15, hs * 0.15, -hs * 0.95, -hs * 0.95, 0, -hs * 0.25);
      ctx.bezierCurveTo(hs * 0.95, -hs * 0.95, hs * 1.15, hs * 0.15, 0, hs * 0.9);
      ctx.fillStyle = '#18181B';
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'coffee-bean': {
      // Realistic glossy macro dark roasted coffee bean
      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.28, r * 0.05, 0, 0, r * 0.92);
      grad.addColorStop(0, '#52525B');
      grad.addColorStop(0.35, '#27272A');
      grad.addColorStop(0.8, '#09090B');
      grad.addColorStop(1, '#020203');
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.88, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // S-curve center crease
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, -r * 0.05);
      ctx.bezierCurveTo(-r * 0.28, -r * 0.2, r * 0.28, r * 0.2, r * 0.82, r * 0.05);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = size * 0.055;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Specular light rim on upper lobe
      ctx.beginPath();
      ctx.ellipse(-r * 0.15, -r * 0.26, r * 0.42, r * 0.14, -0.15, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fill();
      break;
    }

    case 'brain-mono':
    case 'brain-color': {
      const isMono = prop === 'brain-mono';
      const baseLight = isMono ? '#E4E4E7' : '#D6A88A';
      const baseMid = isMono ? '#71717A' : '#9C684C';
      const baseDark = isMono ? '#18181B' : '#4A2B1D';

      // Two symmetrical brain hemispheres with sculpted sulci folds
      const drawLobe = (side: -1 | 1) => {
        ctx.save();
        ctx.scale(side, 1);
        const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.05, r * 0.25, 0, r * 0.85);
        grad.addColorStop(0, baseLight);
        grad.addColorStop(0.65, baseMid);
        grad.addColorStop(1, baseDark);

        ctx.beginPath();
        ctx.moveTo(r * 0.04, -r * 0.62);
        ctx.bezierCurveTo(r * 0.55, -r * 0.72, r * 0.88, -r * 0.35, r * 0.82, r * 0.08);
        ctx.bezierCurveTo(r * 0.78, r * 0.48, r * 0.48, r * 0.68, r * 0.06, r * 0.56);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = baseDark;
        ctx.lineWidth = size * 0.018;
        ctx.stroke();

        // Organic brain folds
        ctx.strokeStyle = baseDark;
        ctx.lineWidth = size * 0.016;
        ctx.lineCap = 'round';
        const folds: Array<[number, number, number, number, number, number]> = [
          [0.16, -0.42, 0.44, -0.45, 0.55, -0.22],
          [0.2, -0.18, 0.58, -0.14, 0.66, 0.08],
          [0.18, 0.1, 0.48, 0.06, 0.56, 0.32],
          [0.26, 0.38, 0.42, 0.44, 0.32, 0.52],
          [0.36, -0.34, 0.3, -0.12, 0.45, -0.02],
        ];
        folds.forEach(([x1, y1, cx, cy, x2, y2]) => {
          ctx.beginPath();
          ctx.moveTo(x1 * r, y1 * r);
          ctx.quadraticCurveTo(cx * r, cy * r, x2 * r, y2 * r);
          ctx.stroke();
        });
        ctx.restore();
      };
      drawLobe(-1);
      drawLobe(1);

      // Brainstem
      roundRectPath(ctx, -r * 0.1, r * 0.44, r * 0.2, r * 0.36, r * 0.08);
      ctx.fillStyle = baseMid;
      ctx.fill();
      ctx.strokeStyle = baseDark;
      ctx.lineWidth = size * 0.015;
      ctx.stroke();
      break;
    }

    case 'falling-figure': {
      // Dramatic monochrome suspended/falling human figure in spotlight
      ctx.save();
      ctx.rotate(-0.22 + Math.sin(timeSec * 1.8) * 0.04);
      const figGrad = ctx.createLinearGradient(-r * 0.5, -r * 0.5, r * 0.5, r * 0.5);
      figGrad.addColorStop(0, '#FFFFFF');
      figGrad.addColorStop(0.55, '#D4D4D8');
      figGrad.addColorStop(1, '#52525B');
      ctx.fillStyle = figGrad;
      ctx.strokeStyle = figGrad;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Head
      ctx.beginPath();
      ctx.arc(-r * 0.26, r * 0.3, r * 0.14, 0, Math.PI * 2);
      ctx.fill();

      // Torso jacket arched backward
      ctx.beginPath();
      ctx.moveTo(-r * 0.18, r * 0.2);
      ctx.quadraticCurveTo(r * 0.05, r * 0.02, r * 0.26, -r * 0.14);
      ctx.lineTo(r * 0.36, -r * 0.02);
      ctx.quadraticCurveTo(r * 0.14, r * 0.24, -r * 0.08, r * 0.32);
      ctx.closePath();
      ctx.fill();

      // Arms reaching upward into light
      ctx.lineWidth = size * 0.065;
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, r * 0.18);
      ctx.quadraticCurveTo(-r * 0.34, -r * 0.04, -r * 0.52, -r * 0.16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.04, r * 0.24);
      ctx.quadraticCurveTo(-r * 0.24, r * 0.1, -r * 0.38, -r * 0.26);
      ctx.stroke();

      // Bent legs tumbling upward
      ctx.lineWidth = size * 0.085;
      ctx.beginPath();
      ctx.moveTo(r * 0.26, -r * 0.06);
      ctx.lineTo(r * 0.42, -r * 0.36);
      ctx.lineTo(r * 0.18, -r * 0.56);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.32, -r * 0.02);
      ctx.lineTo(r * 0.56, -r * 0.22);
      ctx.lineTo(r * 0.44, -r * 0.48);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'creator-portrait':
    case 'monochrome-portrait': {
      // Stylized editorial half-body studio portrait cutout
      const isMono = prop === 'monochrome-portrait';
      const skin = isMono ? '#A1A1AA' : '#D4A373';
      const skinShadow = isMono ? '#52525B' : '#9C6644';
      const outfit = isMono ? '#18181B' : '#F5F0EC';
      const outfitShade = isMono ? '#3F3F46' : '#D6CFC9';

      // Shoulders / Hoodie / Vest
      const shGrad = ctx.createLinearGradient(-r * 0.6, 0, r * 0.6, r * 0.8);
      shGrad.addColorStop(0, outfit);
      shGrad.addColorStop(1, outfitShade);
      ctx.beginPath();
      ctx.moveTo(-r * 0.68, r * 0.9);
      ctx.quadraticCurveTo(-r * 0.66, r * 0.06, -r * 0.22, -r * 0.06);
      ctx.lineTo(r * 0.22, -r * 0.06);
      ctx.quadraticCurveTo(r * 0.66, r * 0.06, r * 0.68, r * 0.9);
      ctx.closePath();
      ctx.fillStyle = shGrad;
      ctx.fill();

      // Collar detail
      ctx.beginPath();
      ctx.arc(0, -r * 0.02, r * 0.22, 0.1, Math.PI - 0.1);
      ctx.strokeStyle = isMono ? '#52525B' : '#B8AFA8';
      ctx.lineWidth = size * 0.024;
      ctx.stroke();

      // Neck
      roundRectPath(ctx, -r * 0.13, -r * 0.26, r * 0.26, r * 0.26, r * 0.06);
      ctx.fillStyle = skinShadow;
      ctx.fill();

      // Head
      const headGrad = ctx.createRadialGradient(-r * 0.08, -r * 0.48, r * 0.05, 0, -r * 0.44, r * 0.34);
      headGrad.addColorStop(0, skin);
      headGrad.addColorStop(1, skinShadow);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.46, r * 0.24, r * 0.31, 0, 0, Math.PI * 2);
      ctx.fillStyle = headGrad;
      ctx.fill();

      // Hair crown
      ctx.beginPath();
      ctx.arc(0, -r * 0.54, r * 0.245, Math.PI * 0.95, Math.PI * 2.05);
      ctx.quadraticCurveTo(r * 0.1, -r * 0.62, -r * 0.24, -r * 0.56);
      ctx.fillStyle = '#18181B';
      ctx.fill();

      // Beard / jawline accent for monochrome editorial feel
      if (isMono) {
        ctx.beginPath();
        ctx.arc(0, -r * 0.41, r * 0.225, 0.2, Math.PI - 0.2);
        ctx.fillStyle = 'rgba(9,9,11,0.55)';
        ctx.fill();
      }
      break;
    }

    case 'gold-trophy': {
      // Sculpted golden gramophone / award trophy
      const gold = ctx.createLinearGradient(-r * 0.5, -r * 0.7, r * 0.5, r * 0.6);
      gold.addColorStop(0, '#FEF08A');
      gold.addColorStop(0.35, '#EAB308');
      gold.addColorStop(0.7, '#A16207');
      gold.addColorStop(1, '#FACC15');

      // Black marble base
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, r * 0.78);
      ctx.lineTo(r * 0.52, r * 0.78);
      ctx.lineTo(r * 0.42, r * 0.44);
      ctx.lineTo(-r * 0.42, r * 0.44);
      ctx.closePath();
      ctx.fillStyle = '#09090B';
      ctx.fill();
      ctx.strokeStyle = '#3F3F46';
      ctx.lineWidth = size * 0.014;
      ctx.stroke();

      // Golden box & stem
      roundRectPath(ctx, -r * 0.24, r * 0.14, r * 0.48, r * 0.3, r * 0.04);
      ctx.fillStyle = gold;
      ctx.fill();

      // Curved horn
      ctx.beginPath();
      ctx.moveTo(0, r * 0.14);
      ctx.quadraticCurveTo(r * 0.22, -r * 0.12, -r * 0.08, -r * 0.38);
      ctx.lineTo(-r * 0.36, -r * 0.68);
      ctx.quadraticCurveTo(r * 0.38, -r * 0.72, r * 0.48, -r * 0.12);
      ctx.quadraticCurveTo(r * 0.25, r * 0.05, r * 0.12, r * 0.16);
      ctx.closePath();
      ctx.fillStyle = gold;
      ctx.fill();

      // Inner horn bell aperture
      ctx.beginPath();
      ctx.ellipse(-r * 0.02, -r * 0.46, r * 0.26, r * 0.34, -0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#713F12';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-r * 0.02, -r * 0.46, r * 0.16, r * 0.22, -0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#422006';
      ctx.fill();
      break;
    }

    case 'dollar-bill': {
      // Crisp vintage engraved $100 currency bill
      const bw = size * 0.94;
      const bh = size * 0.44;
      roundRectPath(ctx, -bw * 0.5, -bh * 0.5, bw, bh, size * 0.02);
      ctx.fillStyle = '#DCE3D5';
      ctx.fill();
      ctx.strokeStyle = '#2F4834';
      ctx.lineWidth = size * 0.022;
      ctx.stroke();

      roundRectPath(ctx, -bw * 0.45, -bh * 0.41, bw * 0.9, bh * 0.82, size * 0.015);
      ctx.strokeStyle = '#3F5E45';
      ctx.lineWidth = size * 0.01;
      ctx.stroke();

      // Center portrait oval
      ctx.beginPath();
      ctx.ellipse(0, 0, bh * 0.3, bh * 0.38, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#CBD6C4';
      ctx.fill();
      ctx.strokeStyle = '#2F4834';
      ctx.lineWidth = size * 0.015;
      ctx.stroke();

      // Silhouette head inside oval
      ctx.beginPath();
      ctx.arc(0, -bh * 0.06, bh * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = '#26382B';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, bh * 0.22, bh * 0.2, bh * 0.14, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      // Corner 100s
      ctx.fillStyle = '#1E3323';
      ctx.font = `800 ${Math.round(bh * 0.26)}px "Playfair Display", serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('100', -bw * 0.41, -bh * 0.36);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('100', bw * 0.41, bh * 0.36);
      break;
    }

    case 'luxury-watch': {
      // Polished silver stainless fluted bezel luxury wristwatch
      const bandW = size * 0.36;
      const metalGrad = ctx.createLinearGradient(-bandW * 0.5, 0, bandW * 0.5, 0);
      metalGrad.addColorStop(0, '#9CA3AF');
      metalGrad.addColorStop(0.25, '#F9FAFB');
      metalGrad.addColorStop(0.5, '#D1D5DB');
      metalGrad.addColorStop(0.75, '#FFFFFF');
      metalGrad.addColorStop(1, '#6B7280');

      // Top & bottom bracelet links
      roundRectPath(ctx, -bandW * 0.5, -r * 0.96, bandW, r * 1.92, size * 0.03);
      ctx.fillStyle = metalGrad;
      ctx.fill();
      for (let i = -7; i <= 7; i++) {
        ctx.strokeStyle = 'rgba(31,41,55,0.28)';
        ctx.lineWidth = size * 0.009;
        ctx.beginPath();
        ctx.moveTo(-bandW * 0.5, i * r * 0.125);
        ctx.lineTo(bandW * 0.5, i * r * 0.125);
        ctx.stroke();
      }

      // Fluted case bezel
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = metalGrad;
      ctx.fill();
      ctx.strokeStyle = '#6B7280';
      ctx.lineWidth = size * 0.015;
      ctx.stroke();

      // White enamel dial
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.33, 0, Math.PI * 2);
      ctx.fillStyle = '#FAFAFA';
      ctx.fill();

      // Hour ticks
      for (let h = 0; h < 12; h++) {
        const ang = (h / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r * 0.25, Math.sin(ang) * r * 0.25);
        ctx.lineTo(Math.cos(ang) * r * 0.3, Math.sin(ang) * r * 0.3);
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = size * 0.012;
        ctx.stroke();
      }

      // Animated watch hands (10:10 aesthetic + subtle live second sweep)
      ctx.strokeStyle = '#111827';
      ctx.lineCap = 'round';
      ctx.lineWidth = size * 0.022;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-r * 0.14, -r * 0.12);
      ctx.stroke();
      ctx.lineWidth = size * 0.016;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.18, -r * 0.15);
      ctx.stroke();

      const secAng = -Math.PI * 0.5 + timeSec * 0.7;
      ctx.strokeStyle = accentColor || '#14532D';
      ctx.lineWidth = size * 0.008;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(secAng) * r * 0.24, Math.sin(secAng) * r * 0.24);
      ctx.stroke();
      break;
    }

    case 'classical-bust': {
      // Surrealist sliced monochrome classical marble sculpture bust
      const marble = ctx.createLinearGradient(-r * 0.5, -r * 0.4, r * 0.5, r * 0.6);
      marble.addColorStop(0, '#E4E4E7');
      marble.addColorStop(0.5, '#A1A1AA');
      marble.addColorStop(1, '#27272A');

      ctx.beginPath();
      ctx.moveTo(-r * 0.48, -r * 0.12);
      ctx.lineTo(r * 0.44, -r * 0.54);
      ctx.quadraticCurveTo(r * 0.54, r * 0.15, r * 0.22, r * 0.68);
      ctx.quadraticCurveTo(0, r * 0.84, -r * 0.24, r * 0.68);
      ctx.quadraticCurveTo(-r * 0.46, r * 0.28, -r * 0.48, -r * 0.12);
      ctx.closePath();
      ctx.fillStyle = marble;
      ctx.fill();

      // Diagonal hollow slice plane at top
      ctx.save();
      ctx.translate(-r * 0.02, -r * 0.33);
      ctx.rotate(-0.43);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.52, r * 0.11, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#F4F4F5';
      ctx.fill();
      ctx.strokeStyle = '#52525B';
      ctx.lineWidth = size * 0.015;
      ctx.stroke();
      ctx.restore();

      // Sculpted nose & lips contour
      ctx.strokeStyle = '#27272A';
      ctx.lineWidth = size * 0.018;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.12);
      ctx.lineTo(-r * 0.04, r * 0.14);
      ctx.lineTo(r * 0.06, r * 0.16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, r * 0.32);
      ctx.quadraticCurveTo(0, r * 0.25, r * 0.16, r * 0.32);
      ctx.quadraticCurveTo(0, r * 0.42, -r * 0.16, r * 0.32);
      ctx.fillStyle = '#52525B';
      ctx.fill();
      break;
    }

    case 'bank-facade': {
      // Neoclassical stone bank building facade (for ripped-paper window)
      const stone = ctx.createLinearGradient(0, -r, 0, r);
      stone.addColorStop(0, '#D6C4B0');
      stone.addColorStop(0.55, '#B79F86');
      stone.addColorStop(1, '#7C6550');
      ctx.fillStyle = stone;
      ctx.fillRect(-r, -r, size, size);

      // Pediment cornice
      ctx.fillStyle = '#8C745D';
      ctx.fillRect(-r, -r * 0.45, size, r * 0.18);
      ctx.fillStyle = '#E8DACA';
      ctx.fillRect(-r, -r * 0.27, size, r * 0.26);

      // Pillars
      for (let i = -3; i <= 3; i++) {
        const px = i * r * 0.29;
        const pGrad = ctx.createLinearGradient(px - r * 0.08, 0, px + r * 0.08, 0);
        pGrad.addColorStop(0, '#9A826B');
        pGrad.addColorStop(0.45, '#EFE5D8');
        pGrad.addColorStop(1, '#78624D');
        ctx.fillStyle = pGrad;
        ctx.fillRect(px - r * 0.075, 0, r * 0.15, r * 0.95);
      }

      // Dark arched window recess center
      ctx.beginPath();
      ctx.arc(0, r * 0.35, r * 0.18, Math.PI, 0);
      ctx.lineTo(r * 0.18, r * 0.95);
      ctx.lineTo(-r * 0.18, r * 0.95);
      ctx.closePath();
      ctx.fillStyle = '#1C1917';
      ctx.fill();
      break;
    }

    case 'overhead-person': {
      // Crisp monochrome top-down standing person silhouette (head, shoulders, blazer, shoes)
      // Shoes peeking bottom
      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.ellipse(-r * 0.14, r * 0.72, r * 0.12, r * 0.2, 0.08, 0, Math.PI * 2);
      ctx.ellipse(r * 0.14, r * 0.72, r * 0.12, r * 0.2, -0.08, 0, Math.PI * 2);
      ctx.fill();

      // Blazer shoulders overhead
      const coat = ctx.createRadialGradient(0, -r * 0.05, r * 0.1, 0, r * 0.1, r * 0.72);
      coat.addColorStop(0, '#71717A');
      coat.addColorStop(0.6, '#3F3F46');
      coat.addColorStop(1, '#18181B');
      ctx.beginPath();
      ctx.ellipse(0, r * 0.12, r * 0.66, r * 0.44, 0, 0, Math.PI * 2);
      ctx.fillStyle = coat;
      ctx.fill();

      // White shirt V-collar
      ctx.beginPath();
      ctx.moveTo(-r * 0.14, r * 0.2);
      ctx.lineTo(0, r * 0.45);
      ctx.lineTo(r * 0.14, r * 0.2);
      ctx.closePath();
      ctx.fillStyle = '#E4E4E7';
      ctx.fill();

      // Top of head with subtle hair sheen
      const hair = ctx.createRadialGradient(-r * 0.08, -r * 0.24, r * 0.04, 0, -r * 0.14, r * 0.36);
      hair.addColorStop(0, '#52525B');
      hair.addColorStop(0.6, '#18181B');
      hair.addColorStop(1, '#09090B');
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.14, r * 0.3, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fillStyle = hair;
      ctx.fill();
      break;
    }

    case 'eye-closeup': {
      // Monochrome editorial realistic macro eye
      ctx.beginPath();
      ctx.moveTo(-r * 0.86, 0);
      ctx.quadraticCurveTo(0, -r * 0.66, r * 0.86, 0);
      ctx.quadraticCurveTo(0, r * 0.66, -r * 0.86, 0);
      ctx.closePath();
      ctx.fillStyle = '#F4F4F5';
      ctx.fill();
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = size * 0.035;
      ctx.stroke();

      // Iris
      const iris = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 0.34);
      iris.addColorStop(0, '#09090B');
      iris.addColorStop(0.45, '#52525B');
      iris.addColorStop(0.85, '#27272A');
      iris.addColorStop(1, '#09090B');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = iris;
      ctx.fill();

      // Pupil + studio catchlight
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = '#000000';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-r * 0.1, -r * 0.1, r * 0.06, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      break;
    }

    case 'vintage-camera': {
      // Monochrome classic Leica-style rangefinder film camera
      const bodyW = size * 0.88;
      const bodyH = size * 0.56;
      roundRectPath(ctx, -bodyW * 0.5, -bodyH * 0.5, bodyW, bodyH, size * 0.06);
      ctx.fillStyle = '#18181B';
      ctx.fill();

      // Brushed silver top plate
      const silver = ctx.createLinearGradient(-bodyW * 0.5, 0, bodyW * 0.5, 0);
      silver.addColorStop(0, '#9CA3AF');
      silver.addColorStop(0.3, '#F9FAFB');
      silver.addColorStop(0.65, '#D4D4D8');
      silver.addColorStop(1, '#71717A');
      roundRectPath(ctx, -bodyW * 0.5, -bodyH * 0.5, bodyW, bodyH * 0.32, size * 0.04);
      ctx.fillStyle = silver;
      ctx.fill();

      // Viewfinder glass
      roundRectPath(ctx, bodyW * 0.14, -bodyH * 0.42, bodyW * 0.22, bodyH * 0.16, size * 0.015);
      ctx.fillStyle = '#18181B';
      ctx.fill();

      // Shutter dial
      roundRectPath(ctx, -bodyW * 0.34, -bodyH * 0.62, bodyW * 0.18, bodyH * 0.12, size * 0.015);
      ctx.fillStyle = '#D4D4D8';
      ctx.fill();

      // Center chrome + glass lens barrel
      ctx.beginPath();
      ctx.arc(0, bodyH * 0.08, bodyH * 0.39, 0, Math.PI * 2);
      ctx.fillStyle = silver;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, bodyH * 0.08, bodyH * 0.31, 0, Math.PI * 2);
      ctx.fillStyle = '#09090B';
      ctx.fill();
      const lensGlass = ctx.createRadialGradient(-bodyH * 0.08, 0, 2, 0, bodyH * 0.08, bodyH * 0.22);
      lensGlass.addColorStop(0, '#52525B');
      lensGlass.addColorStop(0.5, '#18181B');
      lensGlass.addColorStop(1, '#000000');
      ctx.beginPath();
      ctx.arc(0, bodyH * 0.08, bodyH * 0.21, 0, Math.PI * 2);
      ctx.fillStyle = lensGlass;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-bodyH * 0.07, 0, bodyH * 0.05, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fill();
      break;
    }

    case 'white-daisy': {
      // Crisp macro white daisy with layered shaded petals & textured golden pollen center
      const petals = 22;
      for (let i = 0; i < petals; i++) {
        const ang = (i / petals) * Math.PI * 2;
        ctx.save();
        ctx.rotate(ang);
        const pGrad = ctx.createLinearGradient(0, -r * 0.25, 0, -r * 0.94);
        pGrad.addColorStop(0, '#D4D4D8');
        pGrad.addColorStop(0.35, '#FFFFFF');
        pGrad.addColorStop(1, '#F4F4F5');
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.56, r * 0.115, r * 0.38, 0, 0, Math.PI * 2);
        ctx.fillStyle = pGrad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(161,161,170,0.35)';
        ctx.lineWidth = Math.max(1, size * 0.004);
        ctx.stroke();
        ctx.restore();
      }
      // Golden pollen disc
      const centerGrad = ctx.createRadialGradient(-r * 0.08, -r * 0.08, r * 0.03, 0, 0, r * 0.28);
      centerGrad.addColorStop(0, '#FEF08A');
      centerGrad.addColorStop(0.55, '#EAB308');
      centerGrad.addColorStop(1, '#A16207');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = centerGrad;
      ctx.fill();
      break;
    }

    case 'eyeball-rod': {
      // Surrealist monochrome 3D eyeball pierced by a bold diagonal black pointer rod
      ctx.save();
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = size * 0.065;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.68, -r * 0.68);
      ctx.lineTo(r * 1.4, r * 1.4);
      ctx.stroke();

      // 3D sphere sclera
      const sphere = ctx.createRadialGradient(-r * 0.22, -r * 0.25, r * 0.06, 0, 0, r * 0.72);
      sphere.addColorStop(0, '#FFFFFF');
      sphere.addColorStop(0.62, '#E4E4E7');
      sphere.addColorStop(0.88, '#71717A');
      sphere.addColorStop(1, '#18181B');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
      ctx.fillStyle = sphere;
      ctx.fill();

      // Subtle monochrome iris looking slightly down-left
      const ix = -r * 0.06;
      const iy = r * 0.24;
      const iris = ctx.createRadialGradient(ix, iy, r * 0.04, ix, iy, r * 0.28);
      iris.addColorStop(0, '#000000');
      iris.addColorStop(0.45, '#52525B');
      iris.addColorStop(0.8, '#27272A');
      iris.addColorStop(1, '#09090B');
      ctx.beginPath();
      ctx.ellipse(ix, iy, r * 0.28, r * 0.23, -0.1, 0, Math.PI * 2);
      ctx.fillStyle = iris;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ix, iy, r * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = '#000000';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ix - r * 0.08, iy - r * 0.06, r * 0.05, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'lightbulb': {
      // Clean minimal incandescent glass bulb with animated glowing filament
      const pulse = 0.55 + 0.45 * Math.sin(timeSec * 3.2);
      // Soft radial illumination halo
      const halo = ctx.createRadialGradient(0, -r * 0.15, r * 0.06, 0, -r * 0.15, r * 0.95);
      halo.addColorStop(0, `rgba(251, 191, 36, ${0.35 * pulse})`);
      halo.addColorStop(0.6, `rgba(251, 191, 36, ${0.09 * pulse})`);
      halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -r * 0.15, r * 0.95, 0, Math.PI * 2);
      ctx.fill();

      // Glass globe
      const glass = ctx.createRadialGradient(-r * 0.18, -r * 0.35, r * 0.05, 0, -r * 0.15, r * 0.65);
      glass.addColorStop(0, '#FFFFFF');
      glass.addColorStop(0.55, '#E4E4E7');
      glass.addColorStop(1, '#A1A1AA');
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.52, Math.PI * 0.78, Math.PI * 2.22);
      ctx.quadraticCurveTo(r * 0.32, r * 0.32, r * 0.24, r * 0.45);
      ctx.lineTo(-r * 0.24, r * 0.45);
      ctx.quadraticCurveTo(-r * 0.32, r * 0.32, -r * 0.4, r * 0.13);
      ctx.closePath();
      ctx.fillStyle = glass;
      ctx.fill();
      ctx.strokeStyle = '#71717A';
      ctx.lineWidth = size * 0.012;
      ctx.stroke();

      // Filament inside
      ctx.strokeStyle = pulse > 0.6 ? '#F59E0B' : '#52525B';
      ctx.lineWidth = size * 0.014;
      ctx.beginPath();
      ctx.moveTo(-r * 0.08, r * 0.42);
      ctx.lineTo(-r * 0.12, -r * 0.08);
      ctx.lineTo(0, -r * 0.18);
      ctx.lineTo(r * 0.12, -r * 0.08);
      ctx.lineTo(r * 0.08, r * 0.42);
      ctx.stroke();

      // Dark screw base
      roundRectPath(ctx, -r * 0.23, r * 0.44, r * 0.46, r * 0.34, r * 0.08);
      ctx.fillStyle = '#18181B';
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = '#52525B';
        ctx.lineWidth = size * 0.014;
        ctx.beginPath();
        ctx.moveTo(-r * 0.22, r * (0.53 + i * 0.09));
        ctx.lineTo(r * 0.22, r * (0.53 + i * 0.09));
        ctx.stroke();
      }
      break;
    }

    case 'brass-compass': {
      // Vintage open pocket brass compass with live oscillating red/black needle
      const brass = ctx.createLinearGradient(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7);
      brass.addColorStop(0, '#FEF08A');
      brass.addColorStop(0.4, '#CA8A04');
      brass.addColorStop(0.75, '#854D0E');
      brass.addColorStop(1, '#EAB308');

      // Open lid top-left
      ctx.save();
      ctx.translate(-r * 0.56, -r * 0.46);
      ctx.rotate(-0.42);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.42, r * 0.26, 0, 0, Math.PI * 2);
      ctx.fillStyle = brass;
      ctx.fill();
      ctx.restore();

      // Main brass bezel
      ctx.beginPath();
      ctx.arc(r * 0.06, r * 0.06, r * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = brass;
      ctx.fill();

      // Cream dial
      ctx.beginPath();
      ctx.arc(r * 0.06, r * 0.06, r * 0.52, 0, Math.PI * 2);
      ctx.fillStyle = '#FEFCE8';
      ctx.fill();

      // Compass rose ticks
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(r * 0.06 + Math.cos(ang) * r * 0.4, r * 0.06 + Math.sin(ang) * r * 0.4);
        ctx.lineTo(r * 0.06 + Math.cos(ang) * r * 0.49, r * 0.06 + Math.sin(ang) * r * 0.49);
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = i % 4 === 0 ? size * 0.016 : size * 0.008;
        ctx.stroke();
      }

      // Animated magnetic needle settling to North-West
      ctx.save();
      ctx.translate(r * 0.06, r * 0.06);
      const needleAng = -2.35 + Math.sin(timeSec * 2.8) * 0.14 * Math.exp(-timeSec * 0.35);
      ctx.rotate(needleAng);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.07);
      ctx.lineTo(r * 0.42, 0);
      ctx.lineTo(0, r * 0.07);
      ctx.closePath();
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.07);
      ctx.lineTo(-r * 0.42, 0);
      ctx.lineTo(0, r * 0.07);
      ctx.closePath();
      ctx.fillStyle = '#18181B';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.06, 0, Math.PI * 2);
      ctx.fillStyle = '#CA8A04';
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'suit-silhouette': {
      // Sharp monochrome back-view person in tailored suit looking into horizon
      const suit = ctx.createLinearGradient(-r * 0.45, -r * 0.2, r * 0.45, r * 0.9);
      suit.addColorStop(0, '#52525B');
      suit.addColorStop(0.5, '#18181B');
      suit.addColorStop(1, '#09090B');

      // Back of head
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.62, r * 0.16, r * 0.21, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#27272A';
      ctx.fill();

      // Neck
      ctx.fillStyle = '#52525B';
      ctx.fillRect(-r * 0.08, -r * 0.45, r * 0.16, r * 0.14);

      // Tailored suit jacket & arms behind back
      ctx.beginPath();
      ctx.moveTo(-r * 0.14, -r * 0.34);
      ctx.quadraticCurveTo(-r * 0.48, -r * 0.26, -r * 0.5, r * 0.04);
      ctx.lineTo(-r * 0.38, r * 0.42);
      ctx.lineTo(-r * 0.32, r * 0.95);
      ctx.lineTo(r * 0.32, r * 0.95);
      ctx.lineTo(r * 0.38, r * 0.42);
      ctx.lineTo(r * 0.5, r * 0.04);
      ctx.quadraticCurveTo(r * 0.48, -r * 0.26, r * 0.14, -r * 0.34);
      ctx.closePath();
      ctx.fillStyle = suit;
      ctx.fill();

      // Center seam subtle highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = size * 0.01;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.3);
      ctx.lineTo(0, r * 0.45);
      ctx.stroke();
      break;
    }

    case 'dark-hand-icon': {
      // Moody dark square emblem with stylized hand/symbol silhouette
      roundRectPath(ctx, -r, -r, size, size, size * 0.16);
      ctx.fillStyle = '#09090B';
      ctx.fill();

      // Subtle rim glow
      const glow = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.85);
      glow.addColorStop(0, 'rgba(255,255,255,0.16)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.fill();

      // Iconic minimal white gloved OK/emblem mark
      ctx.strokeStyle = '#E4E4E7';
      ctx.lineWidth = size * 0.06;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.2);
      ctx.lineTo(r * 0.26, -r * 0.54);
      ctx.moveTo(-r * 0.12, -r * 0.18);
      ctx.lineTo(-r * 0.02, -r * 0.58);
      ctx.stroke();
      break;
    }

    case 'padlock-silver': {
      // Brushed 3D metallic padlock with chrome U-shackle (Ref Video 2)
      // Shackle
      ctx.save();
      ctx.strokeStyle = '#9CA3AF';
      ctx.lineWidth = size * 0.11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -r * 0.25, r * 0.36, Math.PI, 0, false);
      ctx.lineTo(r * 0.36, r * 0.1);
      ctx.moveTo(-r * 0.36, -r * 0.25);
      ctx.lineTo(-r * 0.36, r * 0.1);
      ctx.stroke();

      // Chrome specular highlight on shackle
      ctx.strokeStyle = '#F9FAFB';
      ctx.lineWidth = size * 0.036;
      ctx.beginPath();
      ctx.arc(-r * 0.02, -r * 0.26, r * 0.37, Math.PI * 1.08, Math.PI * 1.86, false);
      ctx.stroke();

      // Brushed metal body
      const bw = size * 0.66;
      const bh = size * 0.52;
      const bx = -bw * 0.5;
      const by = -r * 0.06;
      const bodyGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      bodyGrad.addColorStop(0, '#E5E7EB');
      bodyGrad.addColorStop(0.28, '#FFFFFF');
      bodyGrad.addColorStop(0.58, '#A1A1AA');
      bodyGrad.addColorStop(0.85, '#D4D4D8');
      bodyGrad.addColorStop(1, '#71717A');
      roundRectPath(ctx, bx, by, bw, bh, size * 0.055);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = Math.max(1, size * 0.012);
      ctx.stroke();

      // Top chamfer highlight
      const topGrad = ctx.createLinearGradient(bx, by, bx, by + bh * 0.24);
      topGrad.addColorStop(0, 'rgba(255,255,255,0.85)');
      topGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = topGrad;
      roundRectPath(ctx, bx + 2, by + 2, bw - 4, bh * 0.22, size * 0.04);
      ctx.fill();

      // Subtle keyhole recess
      ctx.fillStyle = '#3F3F46';
      ctx.beginPath();
      ctx.arc(0, by + bh * 0.45, size * 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-size * 0.018, by + bh * 0.46, size * 0.036, size * 0.09);
      ctx.restore();
      break;
    }

    case 'boxing-gloves': {
      // Glossy black leather boxing gloves hanging on a tied cord (Ref Video 2)
      const sway = Math.sin(timeSec * 2.1) * 0.04;
      ctx.save();
      ctx.rotate(sway);
      // Hanging cords & knot
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = Math.max(2, size * 0.018);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.84);
      ctx.lineTo(-r * 0.22, -r * 0.1);
      ctx.moveTo(0, -r * 0.84);
      ctx.lineTo(r * 0.24, -r * 0.02);
      ctx.stroke();
      ctx.fillStyle = '#09090B';
      ctx.beginPath();
      ctx.arc(0, -r * 0.84, size * 0.035, 0, Math.PI * 2);
      ctx.fill();

      const drawGlove = (gx: number, gy: number, rot: number, flip: number) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(rot);
        ctx.scale(flip, 1);
        // Cuff
        roundRectPath(ctx, -r * 0.2, -r * 0.34, r * 0.4, r * 0.24, r * 0.06);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        // Main padded glove fist
        const gGrad = ctx.createRadialGradient(-r * 0.1, r * 0.04, r * 0.05, 0, r * 0.16, r * 0.44);
        gGrad.addColorStop(0, '#52525B');
        gGrad.addColorStop(0.45, '#18181B');
        gGrad.addColorStop(1, '#050505');
        ctx.beginPath();
        ctx.ellipse(0, r * 0.16, r * 0.34, r * 0.42, 0.08, 0, Math.PI * 2);
        ctx.fillStyle = gGrad;
        ctx.fill();
        // Thumb bulge
        ctx.beginPath();
        ctx.ellipse(r * 0.27, r * 0.05, r * 0.12, r * 0.22, -0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#27272A';
        ctx.fill();
        // Specular leather gleam
        ctx.beginPath();
        ctx.ellipse(-r * 0.12, r * 0.02, r * 0.08, r * 0.18, -0.15, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fill();
        ctx.restore();
      };
      drawGlove(-r * 0.26, r * 0.16, 0.18, 1);
      drawGlove(r * 0.24, r * 0.26, -0.14, -1);
      ctx.restore();
      break;
    }

    case 'theater-mask': {
      // Glowing pale smiling theatrical mask with dark expressive eyes & grin (Ref Video 2)
      ctx.save();
      const mg = ctx.createRadialGradient(-r * 0.14, -r * 0.2, r * 0.08, 0, 0, r * 0.88);
      mg.addColorStop(0, '#FFFFFF');
      mg.addColorStop(0.65, '#D4D4D8');
      mg.addColorStop(1, '#52525B');
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.bezierCurveTo(r * 0.72, -r * 0.82, r * 0.78, -r * 0.06, r * 0.5, r * 0.48);
      ctx.bezierCurveTo(r * 0.28, r * 0.82, -r * 0.28, r * 0.82, -r * 0.5, r * 0.48);
      ctx.bezierCurveTo(-r * 0.78, -r * 0.06, -r * 0.72, -r * 0.82, 0, -r * 0.82);
      ctx.closePath();
      ctx.fillStyle = mg;
      ctx.fill();

      // Happy curved eye cutouts
      ctx.fillStyle = '#050505';
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.12, -r * 0.12);
        ctx.quadraticCurveTo(side * r * 0.3, -r * 0.34, side * r * 0.46, -r * 0.12);
        ctx.quadraticCurveTo(side * r * 0.3, -r * 0.22, side * r * 0.12, -r * 0.12);
        ctx.fill();
      });

      // Wide smiling mouth cutout
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, r * 0.14);
      ctx.quadraticCurveTo(0, r * 0.68, r * 0.42, r * 0.14);
      ctx.quadraticCurveTo(0, r * 0.4, -r * 0.42, r * 0.14);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'wall-clock': {
      // Metallic round studio wall clock with rapidly spinning hands (Ref Video 2)
      ctx.save();
      // Outer metallic bezel
      const bez = ctx.createLinearGradient(-r, -r, r, r);
      bez.addColorStop(0, '#F4F4F5');
      bez.addColorStop(0.5, '#A1A1AA');
      bez.addColorStop(1, '#E4E4E7');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.fillStyle = bez;
      ctx.fill();

      // Inner white clock dial
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#D4D4D8';
      ctx.lineWidth = Math.max(1.5, size * 0.014);
      ctx.stroke();

      // Crisp 1-12 numerals
      ctx.fillStyle = '#09090B';
      ctx.font = `700 ${Math.round(size * 0.095)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let n = 1; n <= 12; n++) {
        const ang = (n / 12) * Math.PI * 2 - Math.PI * 0.5;
        ctx.fillText(String(n), Math.cos(ang) * r * 0.58, Math.sin(ang) * r * 0.58);
      }

      // Fast-spinning hour & minute hands
      const minAng = timeSec * 4.8 - Math.PI * 0.5;
      const hrAng = timeSec * 0.85 - Math.PI * 0.5;
      ctx.strokeStyle = '#09090B';
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2.5, size * 0.032);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(hrAng) * r * 0.36, Math.sin(hrAng) * r * 0.36);
      ctx.stroke();

      ctx.lineWidth = Math.max(2, size * 0.022);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(minAng) * r * 0.54, Math.sin(minAng) * r * 0.54);
      ctx.stroke();

      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'shopping-basket': {
      // Minimal 3D gray shopping basket (Ref Video 2)
      ctx.save();
      // Handles
      ctx.strokeStyle = '#3F3F46';
      ctx.lineWidth = Math.max(3, size * 0.052);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.14);
      ctx.lineTo(-r * 0.14, -r * 0.56);
      ctx.moveTo(r * 0.44, -r * 0.14);
      ctx.lineTo(r * 0.14, -r * 0.56);
      ctx.stroke();

      // Top rim
      roundRectPath(ctx, -r * 0.86, -r * 0.18, r * 1.72, r * 0.2, r * 0.06);
      ctx.fillStyle = '#A1A1AA';
      ctx.fill();

      // Tapered basket trapezoid
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, r * 0.02);
      ctx.lineTo(r * 0.78, r * 0.02);
      ctx.lineTo(r * 0.62, r * 0.64);
      ctx.lineTo(-r * 0.62, r * 0.64);
      ctx.closePath();
      const bg = ctx.createLinearGradient(0, 0, 0, r * 0.64);
      bg.addColorStop(0, '#9CA3AF');
      bg.addColorStop(1, '#52525B');
      ctx.fillStyle = bg;
      ctx.fill();

      // 3 vertical cutout slots
      ctx.fillStyle = '#F4EFE6';
      [-0.32, 0, 0.32].forEach((sx) => {
        roundRectPath(ctx, sx * r - r * 0.075, r * 0.14, r * 0.15, r * 0.36, r * 0.05);
        ctx.fill();
      });
      ctx.restore();
      break;
    }

    case 'chain-link': {
      // Interlocking 3D chrome metallic chain links (Ref Video 2)
      ctx.save();
      ctx.rotate(-0.55);
      const drawLink = (lx: number, ly: number) => {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.lineWidth = size * 0.13;
        ctx.strokeStyle = '#71717A';
        roundRectPath(ctx, -r * 0.48, -r * 0.23, r * 0.96, r * 0.46, r * 0.23);
        ctx.stroke();

        ctx.lineWidth = size * 0.085;
        const cg = ctx.createLinearGradient(-r * 0.48, -r * 0.23, r * 0.48, r * 0.23);
        cg.addColorStop(0, '#FFFFFF');
        cg.addColorStop(0.4, '#D4D4D8');
        cg.addColorStop(0.75, '#71717A');
        cg.addColorStop(1, '#F4F4F5');
        ctx.strokeStyle = cg;
        roundRectPath(ctx, -r * 0.48, -r * 0.23, r * 0.96, r * 0.46, r * 0.23);
        ctx.stroke();
        ctx.restore();
      };
      drawLink(-r * 0.26, 0);
      drawLink(r * 0.26, 0);
      ctx.restore();
      break;
    }

    case 'cash-rolls': {
      // Rolled monochrome/green currency stack tied with band (Ref Video 4)
      ctx.save();
      ctx.rotate(-0.28);
      const cg = ctx.createLinearGradient(-r * 0.7, -r * 0.35, r * 0.7, r * 0.35);
      cg.addColorStop(0, '#E4E4E7');
      cg.addColorStop(0.5, '#A1A1AA');
      cg.addColorStop(1, '#52525B');
      roundRectPath(ctx, -r * 0.74, -r * 0.36, r * 1.48, r * 0.72, r * 0.16);
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = '#27272A';
      ctx.lineWidth = Math.max(1.5, size * 0.015);
      ctx.stroke();

      // Spiral roll end on left
      ctx.beginPath();
      ctx.ellipse(-r * 0.58, 0, r * 0.18, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#F4F4F5';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-r * 0.58, 0, r * 0.1, r * 0.2, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Currency band
      ctx.fillStyle = '#18181B';
      ctx.fillRect(-r * 0.08, -r * 0.37, r * 0.24, r * 0.74);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(size * 0.12)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', r * 0.04, 0);
      ctx.restore();
      break;
    }

    case 'casino-dice': {
      // Pair of glossy black casino dice with crisp white pips (Ref Video 4)
      const drawDie = (dx: number, dy: number, s: number, rot: number, pips: Array<[number, number]>) => {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(rot);
        const half = s * 0.5;
        const dg = ctx.createLinearGradient(-half, -half, half, half);
        dg.addColorStop(0, '#3F3F46');
        dg.addColorStop(0.45, '#18181B');
        dg.addColorStop(1, '#050505');
        roundRectPath(ctx, -half, -half, s, s, s * 0.18);
        ctx.fillStyle = dg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = Math.max(1, s * 0.025);
        ctx.stroke();

        ctx.fillStyle = '#F9FAFB';
        pips.forEach(([px, py]) => {
          ctx.beginPath();
          ctx.arc(px * half * 0.62, py * half * 0.62, s * 0.085, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      };
      drawDie(-r * 0.32, r * 0.18, size * 0.44, -0.25, [
        [-0.85, -0.85], [0.85, -0.85], [-0.85, 0], [0.85, 0], [-0.85, 0.85], [0.85, 0.85],
      ]);
      drawDie(r * 0.3, -r * 0.14, size * 0.42, 0.22, [
        [-0.8, -0.8], [0.8, -0.8], [0, 0], [-0.8, 0.8], [0.8, 0.8],
      ]);
      break;
    }

    case 'hourglass-hand': {
      // Dark sculpted silhouette hand supporting a translucent glass hourglass (Ref Video 4)
      ctx.save();
      // Glass hourglass resting above palm
      const hgW = size * 0.32;
      const hgH = size * 0.48;
      const hgY = -r * 0.38;
      ctx.fillStyle = '#27272A';
      roundRectPath(ctx, -hgW * 0.56, hgY - hgH * 0.52, hgW * 1.12, size * 0.036, 4);
      ctx.fill();
      roundRectPath(ctx, -hgW * 0.56, hgY + hgH * 0.48, hgW * 1.12, size * 0.036, 4);
      ctx.fill();

      // Glass bulbs
      ctx.fillStyle = 'rgba(203,213,225,0.55)';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = Math.max(1.5, size * 0.015);
      ctx.beginPath();
      ctx.moveTo(-hgW * 0.46, hgY - hgH * 0.48);
      ctx.lineTo(hgW * 0.46, hgY - hgH * 0.48);
      ctx.bezierCurveTo(hgW * 0.46, hgY - hgH * 0.06, hgW * 0.08, hgY, hgW * 0.08, hgY);
      ctx.bezierCurveTo(hgW * 0.08, hgY, hgW * 0.46, hgY + hgH * 0.06, hgW * 0.46, hgY + hgH * 0.48);
      ctx.lineTo(-hgW * 0.46, hgY + hgH * 0.48);
      ctx.bezierCurveTo(-hgW * 0.46, hgY + hgH * 0.06, -hgW * 0.08, hgY, -hgW * 0.08, hgY);
      ctx.bezierCurveTo(-hgW * 0.08, hgY, -hgW * 0.46, hgY - hgH * 0.06, -hgW * 0.46, hgY - hgH * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sand in lower & upper bulb
      const sandP = (timeSec * 0.22) % 1;
      ctx.fillStyle = '#71717A';
      ctx.beginPath();
      ctx.moveTo(-hgW * 0.34, hgY + hgH * 0.46);
      ctx.lineTo(hgW * 0.34, hgY + hgH * 0.46);
      ctx.lineTo(0, hgY + hgH * (0.32 - sandP * 0.14));
      ctx.closePath();
      ctx.fill();

      // Dark sculptural cradling hand below
      const handG = ctx.createLinearGradient(-r * 0.5, r * 0.05, r * 0.5, r * 0.85);
      handG.addColorStop(0, '#3F3F46');
      handG.addColorStop(0.5, '#18181B');
      handG.addColorStop(1, '#09090B');
      ctx.fillStyle = handG;
      ctx.beginPath();
      ctx.moveTo(-r * 0.58, r * 0.12);
      ctx.quadraticCurveTo(-r * 0.38, r * 0.44, 0, r * 0.48);
      ctx.quadraticCurveTo(r * 0.48, r * 0.48, r * 0.6, r * 0.24);
      ctx.quadraticCurveTo(r * 0.55, r * 0.72, r * 0.14, r * 0.86);
      ctx.lineTo(-r * 0.24, r * 0.86);
      ctx.quadraticCurveTo(-r * 0.56, r * 0.52, -r * 0.58, r * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'rubiks-cube': {
      // Isometric 3D monochrome Rubik's cube (Ref Video 4)
      ctx.save();
      const s = r * 0.72;
      const dx = s * 0.866;
      const dy = s * 0.5;
      const shadesTop = ['#E4E4E7', '#D4D4D8', '#F4F4F5', '#A1A1AA', '#FFFFFF', '#D4D4D8', '#E4E4E7', '#A1A1AA', '#F4F4F5'];
      const shadesL = ['#52525B', '#3F3F46', '#71717A', '#27272A', '#52525B', '#3F3F46', '#71717A', '#27272A', '#52525B'];
      const shadesR = ['#27272A', '#18181B', '#3F3F46', '#09090B', '#27272A', '#18181B', '#3F3F46', '#18181B', '#09090B'];

      // Top face (3x3 tiles)
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          const u0 = i / 3;
          const u1 = (i + 1) / 3;
          const v0 = j / 3;
          const v1 = (j + 1) / 3;
          const pt = (u: number, v: number): [number, number] => [
            (u - v) * dx,
            -s + (u + v) * dy,
          ];
          const [p1, p2, p3, p4] = [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)];
          ctx.beginPath();
          ctx.moveTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.lineTo(p3[0], p3[1]);
          ctx.lineTo(p4[0], p4[1]);
          ctx.closePath();
          ctx.fillStyle = shadesTop[i * 3 + j];
          ctx.fill();
          ctx.strokeStyle = '#09090B';
          ctx.lineWidth = Math.max(1, size * 0.01);
          ctx.stroke();
        }
      }
      // Left face
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          const u0 = i / 3;
          const u1 = (i + 1) / 3;
          const v0 = j / 3;
          const v1 = (j + 1) / 3;
          const pt = (u: number, v: number): [number, number] => [
            -dx + u * dx,
            -dy + u * dy + v * s,
          ];
          const [p1, p2, p3, p4] = [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)];
          ctx.beginPath();
          ctx.moveTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.lineTo(p3[0], p3[1]);
          ctx.lineTo(p4[0], p4[1]);
          ctx.closePath();
          ctx.fillStyle = shadesL[i * 3 + j];
          ctx.fill();
          ctx.strokeStyle = '#09090B';
          ctx.lineWidth = Math.max(1, size * 0.01);
          ctx.stroke();
        }
      }
      // Right face
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          const u0 = i / 3;
          const u1 = (i + 1) / 3;
          const v0 = j / 3;
          const v1 = (j + 1) / 3;
          const pt = (u: number, v: number): [number, number] => [
            u * dx,
            -u * dy + v * s,
          ];
          const [p1, p2, p3, p4] = [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)];
          ctx.beginPath();
          ctx.moveTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.lineTo(p3[0], p3[1]);
          ctx.lineTo(p4[0], p4[1]);
          ctx.closePath();
          ctx.fillStyle = shadesR[i * 3 + j];
          ctx.fill();
          ctx.strokeStyle = '#09090B';
          ctx.lineWidth = Math.max(1, size * 0.01);
          ctx.stroke();
        }
      }
      ctx.restore();
      break;
    }

    case 'upward-badge': {
      // Glowing crimson circle with jagged white rising stock arrow (Ref Video 4)
      ctx.save();
      const glow = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 0.98);
      glow.addColorStop(0, accentColor || '#DC2626');
      glow.addColorStop(0.75, accentColor || '#DC2626');
      glow.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = accentColor || '#DC2626';
      ctx.fill();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(4, size * 0.065);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, r * 0.14);
      ctx.lineTo(-r * 0.14, -r * 0.1);
      ctx.lineTo(r * 0.04, r * 0.04);
      ctx.lineTo(r * 0.36, -r * 0.26);
      ctx.stroke();

      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(r * 0.16, -r * 0.26);
      ctx.lineTo(r * 0.38, -r * 0.28);
      ctx.lineTo(r * 0.34, -r * 0.06);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'coin-hands': {
      // Two monochrome editorial hands passing a gleaming stack of gold coins (Ref Video 4)
      ctx.save();
      // Upper left hand reaching right
      ctx.fillStyle = '#D4D4D8';
      roundRectPath(ctx, -r * 0.9, -r * 0.44, r * 0.85, r * 0.22, r * 0.11);
      ctx.fill();
      // Lower right palm catching
      ctx.fillStyle = '#E4E4E7';
      roundRectPath(ctx, -r * 0.05, r * 0.24, r * 0.92, r * 0.2, r * 0.1);
      ctx.fill();

      // Stacked gold coins between hands
      const bob = Math.sin(timeSec * 3.0) * r * 0.03;
      for (let c = 0; c < 6; c++) {
        const cy = r * 0.14 - c * r * 0.085 + bob;
        ctx.beginPath();
        ctx.ellipse(0, cy, r * 0.22, r * 0.075, 0, 0, Math.PI * 2);
        const cg = ctx.createLinearGradient(-r * 0.22, cy, r * 0.22, cy);
        cg.addColorStop(0, '#92400E');
        cg.addColorStop(0.5, '#FDE68A');
        cg.addColorStop(1, '#B45309');
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = Math.max(1, size * 0.008);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'chart-laptop': {
      // Open sleek laptop displaying dark candlestick & indicator screen (Ref Video 4)
      ctx.save();
      const sw = size * 0.74;
      const sh = size * 0.48;
      // Screen lid
      roundRectPath(ctx, -sw * 0.5, -sh * 0.65, sw, sh, size * 0.03);
      ctx.fillStyle = '#18181B';
      ctx.fill();
      ctx.strokeStyle = '#52525B';
      ctx.lineWidth = Math.max(2, size * 0.015);
      ctx.stroke();

      // Inner dark chart display
      ctx.fillStyle = '#09090B';
      ctx.fillRect(-sw * 0.46, -sh * 0.58, sw * 0.92, sh * 0.84);

      // Animated trend lines inside screen
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = Math.max(1.2, size * 0.008);
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const lx = -sw * 0.42 + (i / 16) * sw * 0.84;
        const ly = -sh * 0.14 - Math.sin(i * 0.65 + timeSec * 0.6) * sh * 0.18 - i * sh * 0.012;
        if (i === 0) ctx.moveTo(lx, ly);
        else ctx.lineTo(lx, ly);
      }
      ctx.stroke();

      // Silver metallic base deck
      roundRectPath(ctx, -sw * 0.6, sh * 0.34, sw * 1.2, size * 0.05, size * 0.02);
      const baseG = ctx.createLinearGradient(-sw * 0.6, 0, sw * 0.6, 0);
      baseG.addColorStop(0, '#A1A1AA');
      baseG.addColorStop(0.5, '#F4F4F5');
      baseG.addColorStop(1, '#71717A');
      ctx.fillStyle = baseG;
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'candlestick-pair': {
      // Annotated Bullish Green & Bearish Red Candlesticks (Ref Video 4)
      ctx.save();
      const cw = size * 0.22;
      const ch = size * 0.36;
      const drawCandle = (cx: number, fill: string, labels: [string, string]) => {
        ctx.save();
        ctx.translate(cx, 0);
        // Wick
        ctx.strokeStyle = '#3F3F46';
        ctx.lineWidth = Math.max(2, size * 0.016);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.72);
        ctx.lineTo(0, r * 0.72);
        ctx.stroke();
        // Candle body
        ctx.fillStyle = fill;
        ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
        // Micro labels
        ctx.fillStyle = '#18181B';
        ctx.font = `600 ${Math.round(size * 0.065)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('High', 0, -r * 0.78);
        ctx.fillText('Low', 0, r * 0.84);
        ctx.font = `500 ${Math.round(size * 0.055)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(labels[0], -cw * 0.92, -ch * 0.44);
        ctx.fillText(labels[1], -cw * 0.92, ch * 0.48);
        ctx.restore();
      };
      drawCandle(-r * 0.36, '#16A34A', ['Close', 'Open']);
      drawCandle(r * 0.36, '#DC2626', ['Open', 'Close']);
      ctx.restore();
      break;
    }

    case 'dollar-trader': {
      // Suit trader whose head is a glowing emerald $ holding magnifier & laptop (Ref Video 4)
      ctx.save();
      // Tailored suit torso
      ctx.fillStyle = '#27272A';
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, r * 0.82);
      ctx.lineTo(-r * 0.42, r * 0.08);
      ctx.quadraticCurveTo(0, -r * 0.04, r * 0.42, r * 0.08);
      ctx.lineTo(r * 0.48, r * 0.82);
      ctx.closePath();
      ctx.fill();

      // White shirt V & yellow tie
      ctx.fillStyle = '#F4F4F5';
      ctx.beginPath();
      ctx.moveTo(-r * 0.14, r * 0.06);
      ctx.lineTo(r * 0.14, r * 0.06);
      ctx.lineTo(0, r * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#CA8A04';
      ctx.beginPath();
      ctx.moveTo(-r * 0.04, r * 0.12);
      ctx.lineTo(r * 0.04, r * 0.12);
      ctx.lineTo(r * 0.06, r * 0.52);
      ctx.lineTo(0, r * 0.62);
      ctx.lineTo(-r * 0.06, r * 0.52);
      ctx.closePath();
      ctx.fill();

      // Glowing emerald $ head
      ctx.shadowColor = '#22C55E';
      ctx.shadowBlur = size * 0.1;
      ctx.fillStyle = '#4ADE80';
      ctx.font = `900 ${Math.round(size * 0.46)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, -r * 0.38);
      ctx.shadowBlur = 0;

      // Magnifying glass on left
      ctx.strokeStyle = '#71717A';
      ctx.lineWidth = Math.max(3, size * 0.028);
      ctx.beginPath();
      ctx.arc(-r * 0.62, r * 0.22, r * 0.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, r * 0.4);
      ctx.lineTo(-r * 0.62, r * 0.64);
      ctx.stroke();

      // White laptop held on right
      ctx.fillStyle = '#E4E4E7';
      ctx.beginPath();
      ctx.moveTo(r * 0.16, r * 0.22);
      ctx.lineTo(r * 0.84, r * 0.14);
      ctx.lineTo(r * 0.72, r * 0.62);
      ctx.lineTo(r * 0.08, r * 0.64);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'soup-bowl': {
      // Glossy 3D white steaming soup pot/bowl with greens & broth (Ref Video 5)
      ctx.save();
      // Rising soft steam wisps
      ctx.strokeStyle = 'rgba(161,161,170,0.45)';
      ctx.lineWidth = Math.max(2, size * 0.025);
      ctx.lineCap = 'round';
      [-0.22, 0.02, 0.22].forEach((sx, idx) => {
        const wave = Math.sin(timeSec * 2.5 + idx) * r * 0.06;
        ctx.beginPath();
        ctx.moveTo(sx * r, -r * 0.26);
        ctx.quadraticCurveTo(sx * r + wave, -r * 0.56, sx * r - wave, -r * 0.82);
        ctx.stroke();
      });

      // White ceramic bowl body
      const bowlG = ctx.createRadialGradient(-r * 0.2, r * 0.2, r * 0.1, 0, r * 0.2, r * 0.85);
      bowlG.addColorStop(0, '#FFFFFF');
      bowlG.addColorStop(0.7, '#E4E4E7');
      bowlG.addColorStop(1, '#A1A1AA');
      ctx.beginPath();
      ctx.ellipse(0, r * 0.22, r * 0.72, r * 0.46, 0, 0, Math.PI * 2);
      ctx.fillStyle = bowlG;
      ctx.fill();

      // Side handles
      ctx.fillStyle = '#D4D4D8';
      roundRectPath(ctx, -r * 0.88, -r * 0.06, r * 0.22, r * 0.14, r * 0.07);
      ctx.fill();
      roundRectPath(ctx, r * 0.66, -r * 0.06, r * 0.22, r * 0.14, r * 0.07);
      ctx.fill();

      // Cream broth top surface
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.02, r * 0.64, r * 0.26, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#E7E2CE';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2, size * 0.02);
      ctx.stroke();

      // Carrots & fresh green basil leaves
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.ellipse(r * 0.18, r * 0.02, r * 0.1, r * 0.06, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16A34A';
      ctx.beginPath();
      ctx.ellipse(-r * 0.2, -r * 0.04, r * 0.18, r * 0.09, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-r * 0.02, -r * 0.1, r * 0.14, r * 0.07, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'flame-icon': {
      // Vibrant glowing fire flame icon (Ref Video 5)
      const flicker = 1 + Math.sin(timeSec * 8.0) * 0.04;
      ctx.save();
      ctx.scale(1, flicker);
      const fg = ctx.createLinearGradient(0, -r * 0.85, 0, r * 0.82);
      fg.addColorStop(0, '#EF4444');
      fg.addColorStop(0.55, '#F97316');
      fg.addColorStop(1, '#FACC15');
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85);
      ctx.bezierCurveTo(r * 0.58, -r * 0.3, r * 0.72, r * 0.35, 0, r * 0.82);
      ctx.bezierCurveTo(-r * 0.72, r * 0.35, -r * 0.58, -r * 0.3, 0, -r * 0.85);
      ctx.fillStyle = fg;
      ctx.fill();

      // Inner bright golden core
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.24);
      ctx.bezierCurveTo(r * 0.32, r * 0.1, r * 0.34, r * 0.56, 0, r * 0.76);
      ctx.bezierCurveTo(-r * 0.34, r * 0.56, -r * 0.32, r * 0.1, 0, -r * 0.24);
      ctx.fillStyle = '#FEF08A';
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'blue-butterfly': {
      // Luminous royal cobalt morpho butterfly with gentle wing flutter (Ref Video 6)
      const flap = 0.84 + Math.sin(timeSec * 5.2) * 0.16;
      ctx.save();
      ctx.rotate(-0.18);
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.scale(side * flap, 1);
        // Upper wing
        const wg = ctx.createRadialGradient(r * 0.25, -r * 0.22, r * 0.05, r * 0.35, -r * 0.2, r * 0.65);
        wg.addColorStop(0, '#38BDF8');
        wg.addColorStop(0.55, '#0284C7');
        wg.addColorStop(0.88, '#0369A1');
        wg.addColorStop(1, '#09090B');
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.04);
        ctx.bezierCurveTo(r * 0.35, -r * 0.85, r * 0.96, -r * 0.68, r * 0.82, -r * 0.05);
        ctx.bezierCurveTo(r * 0.66, r * 0.15, r * 0.2, r * 0.08, 0, -r * 0.04);
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.strokeStyle = '#09090B';
        ctx.lineWidth = Math.max(2, size * 0.022);
        ctx.stroke();

        // Lower wing
        ctx.beginPath();
        ctx.moveTo(0, r * 0.04);
        ctx.bezierCurveTo(r * 0.68, r * 0.04, r * 0.74, r * 0.66, r * 0.26, r * 0.72);
        ctx.bezierCurveTo(r * 0.06, r * 0.72, r * 0.02, r * 0.32, 0, r * 0.04);
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Dark slender thorax & antennae
      ctx.fillStyle = '#09090B';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.06, size * 0.032, r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = Math.max(1.2, size * 0.01);
      ctx.beginPath();
      ctx.moveTo(-r * 0.02, -r * 0.28);
      ctx.quadraticCurveTo(-r * 0.14, -r * 0.56, -r * 0.22, -r * 0.6);
      ctx.moveTo(r * 0.02, -r * 0.28);
      ctx.quadraticCurveTo(r * 0.14, -r * 0.56, r * 0.22, -r * 0.6);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'dandelion-puff': {
      // Ethereal white dandelion puff on gracefully curved cobalt blue stem (Ref Video 6)
      ctx.save();
      // Curved cobalt stem
      ctx.strokeStyle = accentColor || '#0B63A3';
      ctx.lineWidth = Math.max(2.5, size * 0.028);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.1);
      ctx.quadraticCurveTo(-r * 0.28, r * 0.4, r * 0.06, r * 0.92);
      ctx.stroke();

      // Soft airy dandelion head
      const cy = -r * 0.24;
      const puffG = ctx.createRadialGradient(0, cy, r * 0.05, 0, cy, r * 0.54);
      puffG.addColorStop(0, '#0284C7');
      puffG.addColorStop(0.28, '#E0F2FE');
      puffG.addColorStop(0.75, 'rgba(255,255,255,0.92)');
      puffG.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = puffG;
      ctx.beginPath();
      ctx.arc(0, cy, r * 0.54, 0, Math.PI * 2);
      ctx.fill();

      // Delicate radiating seed filaments
      ctx.strokeStyle = 'rgba(14,116,144,0.35)';
      ctx.lineWidth = Math.max(1, size * 0.006);
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 + timeSec * 0.06;
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.lineTo(Math.cos(ang) * r * 0.46, cy + Math.sin(ang) * r * 0.46);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * r * 0.48, cy + Math.sin(ang) * r * 0.48, size * 0.022, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'glass-hourglass': {
      // Tilted modern 3D glass hourglass with warm copper sand & teal reflections (Ref Video 6)
      ctx.save();
      ctx.rotate(-0.18);
      const wTop = r * 0.72;
      const hHalf = r * 0.78;
      // Silver end plates
      const plateG = ctx.createLinearGradient(-wTop, 0, wTop, 0);
      plateG.addColorStop(0, '#94A3B8');
      plateG.addColorStop(0.5, '#F8FAFC');
      plateG.addColorStop(1, '#475569');
      roundRectPath(ctx, -wTop, -hHalf - r * 0.1, wTop * 2, r * 0.13, r * 0.04);
      ctx.fillStyle = plateG;
      ctx.fill();
      roundRectPath(ctx, -wTop, hHalf - r * 0.03, wTop * 2, r * 0.13, r * 0.04);
      ctx.fill();

      // Side metallic rods
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = Math.max(2, size * 0.022);
      ctx.beginPath();
      ctx.moveTo(-wTop * 0.82, -hHalf);
      ctx.lineTo(-wTop * 0.82, hHalf);
      ctx.moveTo(wTop * 0.82, -hHalf);
      ctx.lineTo(wTop * 0.82, hHalf);
      ctx.stroke();

      // Glass silhouette
      ctx.beginPath();
      ctx.moveTo(-wTop * 0.65, -hHalf);
      ctx.lineTo(wTop * 0.65, -hHalf);
      ctx.bezierCurveTo(wTop * 0.65, -hHalf * 0.12, r * 0.08, 0, r * 0.08, 0);
      ctx.bezierCurveTo(r * 0.08, 0, wTop * 0.65, hHalf * 0.12, wTop * 0.65, hHalf);
      ctx.lineTo(-wTop * 0.65, hHalf);
      ctx.bezierCurveTo(-wTop * 0.65, hHalf * 0.12, -r * 0.08, 0, -r * 0.08, 0);
      ctx.bezierCurveTo(-r * 0.08, 0, -wTop * 0.65, -hHalf * 0.12, -wTop * 0.65, -hHalf);
      ctx.closePath();
      ctx.fillStyle = 'rgba(224,242,254,0.52)';
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = Math.max(1.5, size * 0.015);
      ctx.stroke();

      // Upper copper sand
      const sandG = ctx.createLinearGradient(-r * 0.4, -hHalf * 0.6, r * 0.4, 0);
      sandG.addColorStop(0, '#EA580C');
      sandG.addColorStop(0.5, '#C2410C');
      sandG.addColorStop(1, '#7C2D12');
      ctx.fillStyle = sandG;
      ctx.beginPath();
      ctx.moveTo(-wTop * 0.48, -hHalf * 0.48);
      ctx.lineTo(wTop * 0.48, -hHalf * 0.48);
      ctx.lineTo(0, -r * 0.04);
      ctx.closePath();
      ctx.fill();

      // Lower copper-teal sand pile
      ctx.beginPath();
      ctx.moveTo(-wTop * 0.56, hHalf * 0.94);
      ctx.lineTo(wTop * 0.56, hHalf * 0.94);
      ctx.quadraticCurveTo(0, hHalf * 0.25, -wTop * 0.56, hHalf * 0.94);
      ctx.fillStyle = '#0E7490';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-wTop * 0.36, hHalf * 0.94);
      ctx.lineTo(wTop * 0.36, hHalf * 0.94);
      ctx.lineTo(0, hHalf * 0.44);
      ctx.closePath();
      ctx.fillStyle = '#D97706';
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'mini-cafe': {
      // Isometric 3D sunlit corner minimalist cafe with awnings & map pin (Ref Video 9)
      ctx.save();
      // Isometric floor tile
      ctx.beginPath();
      ctx.moveTo(0, r * 0.14);
      ctx.lineTo(r * 0.84, r * 0.46);
      ctx.lineTo(0, r * 0.78);
      ctx.lineTo(-r * 0.84, r * 0.46);
      ctx.closePath();
      ctx.fillStyle = '#F5E6D3';
      ctx.fill();
      ctx.strokeStyle = '#D6B896';
      ctx.lineWidth = Math.max(1.5, size * 0.012);
      ctx.stroke();

      // Left wall
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, r * 0.34);
      ctx.lineTo(0, r * 0.54);
      ctx.lineTo(0, -r * 0.12);
      ctx.lineTo(-r * 0.52, -r * 0.32);
      ctx.closePath();
      ctx.fillStyle = '#FAF5EE';
      ctx.fill();

      // Right wall
      ctx.beginPath();
      ctx.moveTo(0, r * 0.54);
      ctx.lineTo(r * 0.52, r * 0.34);
      ctx.lineTo(r * 0.52, -r * 0.32);
      ctx.lineTo(0, -r * 0.12);
      ctx.closePath();
      ctx.fillStyle = '#E7D8C9';
      ctx.fill();

      // Roof slab
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.52);
      ctx.lineTo(r * 0.58, -r * 0.3);
      ctx.lineTo(0, -r * 0.08);
      ctx.lineTo(-r * 0.58, -r * 0.3);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#94A3B8';
      ctx.stroke();

      // Warm glass window panes
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, r * 0.24);
      ctx.lineTo(-r * 0.08, r * 0.38);
      ctx.lineTo(-r * 0.08, r * 0.02);
      ctx.lineTo(-r * 0.42, -r * 0.1);
      ctx.closePath();
      ctx.fill();

      // Striped peach-white awning
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? accentColor || '#F97316' : '#FFFFFF';
        ctx.fillRect(-r * 0.46 + i * r * 0.11, -r * 0.18 + i * r * 0.04, r * 0.11, r * 0.15);
      }

      // Floating orange map location pin on right
      const pinBob = Math.sin(timeSec * 2.8) * r * 0.05;
      ctx.save();
      ctx.translate(r * 0.56, -r * 0.34 + pinBob);
      ctx.fillStyle = accentColor || '#F97316';
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, -r * 0.02);
      ctx.lineTo(r * 0.16, -r * 0.02);
      ctx.lineTo(0, r * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 0.085, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();
      break;
    }

    case 'city-skyline': {
      // Minimalist 3D architectural monochrome skyscraper cluster (Ref Video 9)
      ctx.save();
      const towers = [
        { x: -0.74, w: 0.2, h: 0.48, c: '#52525B' },
        { x: -0.52, w: 0.22, h: 0.72, c: '#D4D4D8' },
        { x: -0.28, w: 0.22, h: 0.92, c: '#A1A1AA' },
        { x: -0.04, w: 0.24, h: 1.08, c: '#E4E4E7' },
        { x: 0.22, w: 0.2, h: 0.84, c: '#71717A' },
        { x: 0.44, w: 0.22, h: 0.68, c: '#D4D4D8' },
        { x: 0.66, w: 0.18, h: 0.54, c: '#3F3F46' },
      ];
      const baseY = r * 0.54;
      towers.forEach((tw) => {
        const tx = tw.x * r;
        const twW = tw.w * r;
        const twH = tw.h * r;
        ctx.fillStyle = tw.c;
        ctx.fillRect(tx, baseY - twH, twW, twH);
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(tx + twW * 0.66, baseY - twH, twW * 0.34, twH);
      });
      ctx.restore();
      break;
    }

    case 'village-hill': {
      // Sunlit green village island with tiny red-roof cottages & puffy white clouds (Ref Video 9)
      ctx.save();
      // Floating white clouds
      const drawCloud = (cx: number, cy: number, sc: number) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx, cy, sc, 0, Math.PI * 2);
        ctx.arc(cx - sc * 0.85, cy + sc * 0.2, sc * 0.72, 0, Math.PI * 2);
        ctx.arc(cx + sc * 0.85, cy + sc * 0.2, sc * 0.72, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud(-r * 0.44, -r * 0.48, r * 0.14);
      drawCloud(r * 0.46, -r * 0.36, r * 0.12);

      // Rolling sunlit green hill mound
      const hillG = ctx.createRadialGradient(-r * 0.15, -r * 0.06, r * 0.1, 0, r * 0.2, r * 0.9);
      hillG.addColorStop(0, '#A3E635');
      hillG.addColorStop(0.65, '#65A30D');
      hillG.addColorStop(1, '#3F6212');
      ctx.beginPath();
      ctx.ellipse(0, r * 0.22, r * 0.82, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fillStyle = hillG;
      ctx.fill();

      // Winding village lane
      ctx.strokeStyle = '#FEF3C7';
      ctx.lineWidth = Math.max(4, size * 0.04);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, r * 0.66);
      ctx.quadraticCurveTo(r * 0.12, r * 0.28, -r * 0.04, -r * 0.04);
      ctx.stroke();

      // 3 miniature cottages
      const drawHouse = (hx: number, hy: number, hs: number, roof: string) => {
        ctx.fillStyle = '#FEF9C3';
        ctx.fillRect(hx - hs * 0.5, hy, hs, hs * 0.75);
        ctx.fillStyle = roof;
        ctx.beginPath();
        ctx.moveTo(hx - hs * 0.65, hy);
        ctx.lineTo(hx, hy - hs * 0.58);
        ctx.lineTo(hx + hs * 0.65, hy);
        ctx.closePath();
        ctx.fill();
      };
      drawHouse(-r * 0.36, r * 0.12, r * 0.24, '#EA580C');
      drawHouse(r * 0.28, r * 0.04, r * 0.26, '#DC2626');
      drawHouse(0, -r * 0.22, r * 0.22, '#D97706');
      ctx.restore();
      break;
    }

    case 'gold-frame-photo': {
      // Ornate baroque gold picture frame holding a sunlit landmark photo (Ref Video 9)
      ctx.save();
      const fw = size * 0.64;
      const fh = size * 0.82;
      const fg = ctx.createLinearGradient(-fw * 0.5, -fh * 0.5, fw * 0.5, fh * 0.5);
      fg.addColorStop(0, '#FDE68A');
      fg.addColorStop(0.35, '#B45309');
      fg.addColorStop(0.65, '#FEF08A');
      fg.addColorStop(1, '#78350F');
      roundRectPath(ctx, -fw * 0.5, -fh * 0.5, fw, fh, size * 0.03);
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = Math.max(2, size * 0.018);
      ctx.stroke();

      // Inner sunset landmark scene
      const pad = size * 0.075;
      const iw = fw - pad * 2;
      const ih = fh - pad * 2;
      const skyG = ctx.createLinearGradient(0, -ih * 0.5, 0, ih * 0.5);
      skyG.addColorStop(0, '#1D4ED8');
      skyG.addColorStop(0.6, '#60A5FA');
      skyG.addColorStop(1, '#FDBA74');
      ctx.fillStyle = skyG;
      ctx.fillRect(-iw * 0.5, -ih * 0.5, iw, ih);

      // Stylized Eiffel tower silhouette inside frame
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.moveTo(0, -ih * 0.38);
      ctx.lineTo(iw * 0.24, ih * 0.5);
      ctx.lineTo(iw * 0.1, ih * 0.5);
      ctx.quadraticCurveTo(0, ih * 0.22, -iw * 0.1, ih * 0.5);
      ctx.lineTo(-iw * 0.24, ih * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    default: {
      // Styled editorial cover / reel art tiles (album-art-1..6, reel-tile-1..4)
      const palettes: Record<string, [string, string, string, string]> = {
        'album-art-1': ['#09090B', '#27272A', '#E4E4E7', '01'],
        'album-art-2': ['#312E81', '#1E1B4B', '#C7D2FE', '02'],
        'album-art-3': ['#0F172A', '#0284C7', '#E0F2FE', '03'],
        'album-art-4': ['#3F2B24', '#1C1917', '#FDE68A', '04'],
        'album-art-5': ['#18181B', '#52525B', '#FFFFFF', '05'],
        'album-art-6': ['#4C1D95', '#BE185D', '#FCE7F3', '06'],
        'reel-tile-1': ['#0F172A', '#1D4ED8', '#93C5FD', 'REEL 01'],
        'reel-tile-2': ['#111827', '#0F766E', '#99F6E4', 'REEL 02'],
        'reel-tile-3': ['#1E1B4B', '#7C3AED', '#DDD6FE', 'REEL 03'],
        'reel-tile-4': ['#18181B', '#B91C1C', '#FECACA', 'REEL 04'],
      };
      const [c1, c2, fg, tag] = palettes[prop] ?? ['#18181B', '#3F3F46', '#F4F4F5', 'ART'];
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      roundRectPath(ctx, -r, -r, size, size, size * 0.08);
      ctx.fillStyle = g;
      ctx.fill();

      // Minimal graphic motif inside tile
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = size * 0.025;
      ctx.beginPath();
      ctx.arc(0, -r * 0.08, r * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = fg;
      ctx.font = `700 ${Math.round(size * 0.14)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, 0, r * 0.04);
      break;
    }
  }

  ctx.restore();
}
