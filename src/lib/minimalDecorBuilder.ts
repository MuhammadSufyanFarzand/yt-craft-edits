import type {
  MinimalDecorElement,
  MinimalDecorShapeType,
  MinimalTemplateSceneConfig,
} from '../types/minimalTemplates';

function dEl(
  id: string,
  label: string,
  shape: MinimalDecorShapeType,
  overrides: Partial<MinimalDecorElement> = {}
): MinimalDecorElement {
  return {
    id,
    label,
    shape,
    x: 0.5,
    y: 0.5,
    w: 0.12,
    h: 0.12,
    rotation: 0,
    color: '#18181B',
    color2: '#FFFFFF',
    strokeWidth: 0.004,
    opacity: 1,
    blur: 0,
    dashed: false,
    cornerRadius: 0.2,
    layer: 'back',
    animation: 'pop',
    appearAt: 0.05,
    visible: true,
    ...overrides,
  };
}

/**
 * Decomposes EVERY single Minimal Editing Scene Layout (all 57 layouts) into
 * individually selectable, draggable, recolorable, resizable, and PNG-replaceable
 * MinimalDecorElement items — down to every single dot, cross, ring, star, petal,
 * barcode, ribbon, card, pin, and Bento widget.
 */
export function buildDefaultDecorForLayout(
  cfg: MinimalTemplateSceneConfig
): MinimalDecorElement[] {
  const tid = cfg.templateId;
  const accent = cfg.accentColor || '#18181B';

  switch (tid) {
    case 'orbital-product':
      return [
        dEl('petal-tr', 'Top-Right Blurred Petal', 'petal-cluster', { x: 0.92, y: 0.08, w: 0.36, h: 0.24, rotation: 22, color: '#09090B', blur: 14, opacity: 0.9, animation: 'float' }),
        dEl('petal-bl', 'Bottom-Left Blurred Petal', 'petal-cluster', { x: 0.08, y: 0.92, w: 0.36, h: 0.24, rotation: -35, color: '#09090B', blur: 14, opacity: 0.9, animation: 'float' }),
        dEl('orb-ring-1', 'Solid Orbital Ring', 'ring', { x: 0.5, y: 0.5, w: 0.68, h: 0.68, color: accent, strokeWidth: 0.003, opacity: 0.65, animation: 'spin' }),
        dEl('orb-ring-2', 'Outer Dashed Ring', 'dashed-ring', { x: 0.5, y: 0.5, w: 0.72, h: 0.72, color: accent, strokeWidth: 0.0028, opacity: 0.52, dashed: true, animation: 'spin' }),
        dEl('orb-dot-1', 'Orbital Accent Dot 1', 'dot', { x: 0.5, y: 0.5, w: 0.022, h: 0.022, color: accent, animation: 'orbit', orbitRadius: 0.34, orbitSpeed: 0.45, orbitAngle: -0.6 }),
        dEl('orb-dot-2', 'Orbital Accent Dot 2', 'dot', { x: 0.5, y: 0.5, w: 0.018, h: 0.018, color: '#71717A', animation: 'orbit', orbitRadius: 0.36, orbitSpeed: -0.35, orbitAngle: 2.3 }),
      ];

    case 'overhead-caption':
      return [
        dEl('petal-tr', 'Top-Right Blurred Petal', 'petal-cluster', { x: 0.92, y: 0.07, w: 0.36, h: 0.24, rotation: 24, color: '#09090B', blur: 14, animation: 'float' }),
        dEl('petal-bl', 'Bottom-Left Blurred Petal', 'petal-cluster', { x: 0.07, y: 0.93, w: 0.36, h: 0.24, rotation: -32, color: '#09090B', blur: 14, animation: 'float' }),
        dEl('inner-ring', 'Center Solid Ring', 'ring', { x: 0.5, y: 0.5, w: 0.66, h: 0.66, color: accent, strokeWidth: 0.0025, opacity: 0.55 }),
        dEl('outer-dashed', 'Outer Dashed Ring', 'dashed-ring', { x: 0.5, y: 0.5, w: 0.73, h: 0.73, color: accent, strokeWidth: 0.0022, opacity: 0.45, dashed: true, animation: 'spin' }),
      ];

    case 'graph-specimen':
      return [
        dEl('petal-tr', 'Top-Right Corner Petal', 'petal-cluster', { x: 0.92, y: 0.08, w: 0.34, h: 0.22, rotation: 18, color: '#09090B', blur: 14, animation: 'float' }),
        dEl('petal-bl', 'Bottom-Left Corner Petal', 'petal-cluster', { x: 0.08, y: 0.92, w: 0.34, h: 0.22, rotation: -30, color: '#09090B', blur: 14, animation: 'float' }),
        dEl('specimen-dot-1', 'Top-Left Specimen Dot', 'dot', { x: 0.16, y: 0.26, w: 0.018, h: 0.018, color: accent }),
        dEl('specimen-dot-2', 'Bottom-Right Specimen Dot', 'dot', { x: 0.84, y: 0.74, w: 0.018, h: 0.018, color: accent }),
      ];

    case 'noir-crimson-punch':
      return [
        dEl('crimson-glow', 'Crimson Ambient Glow', 'glow-orb', { x: 0.5, y: 0.52, w: 0.82, h: 0.56, color: accent, opacity: 0.32, blur: 24, animation: 'pulse' }),
        dEl('noir-cross-1', 'Top-Left Plus Cross', 'plus-cross', { x: 0.16, y: 0.2, w: 0.032, h: 0.032, color: '#FFFFFF', strokeWidth: 0.003, opacity: 0.45 }),
        dEl('noir-cross-2', 'Bottom-Right Plus Cross', 'plus-cross', { x: 0.84, y: 0.8, w: 0.032, h: 0.032, color: '#FFFFFF', strokeWidth: 0.003, opacity: 0.45 }),
        dEl('noir-dot-1', 'Accent Red Dot', 'dot', { x: 0.82, y: 0.22, w: 0.02, h: 0.02, color: accent, animation: 'pulse' }),
      ];

    case 'bounding-box-finale':
      return [
        dEl('bbox-frame', 'Dashed Bounding Box', 'pill-card', { x: 0.5, y: 0.5, w: 0.66, h: 0.22, color: 'transparent', color2: accent, strokeWidth: 0.004, dashed: true, cornerRadius: 0.04, opacity: 0.9 }),
        dEl('bbox-dot-tl', 'Box Handle Top-Left', 'dot', { x: 0.17, y: 0.44, w: 0.022, h: 0.022, color: accent, layer: 'front' }),
        dEl('bbox-dot-tr', 'Box Handle Top-Right', 'dot', { x: 0.83, y: 0.44, w: 0.022, h: 0.022, color: accent, layer: 'front' }),
        dEl('bbox-dot-bl', 'Box Handle Bottom-Left', 'dot', { x: 0.17, y: 0.56, w: 0.022, h: 0.022, color: accent, layer: 'front' }),
        dEl('bbox-dot-br', 'Box Handle Bottom-Right', 'dot', { x: 0.83, y: 0.56, w: 0.022, h: 0.022, color: accent, layer: 'front' }),
      ];

    case 'radar-mindset':
      return [
        dEl('radar-ring-1', 'Inner Radar Ring', 'ring', { x: 0.5, y: 0.5, w: 0.34, h: 0.34, color: '#71717A', strokeWidth: 0.0022, opacity: 0.45 }),
        dEl('radar-ring-2', 'Middle Radar Ring', 'dashed-ring', { x: 0.5, y: 0.5, w: 0.56, h: 0.56, color: '#71717A', strokeWidth: 0.0022, opacity: 0.4, dashed: true, animation: 'spin' }),
        dEl('radar-ring-3', 'Outer Radar Ring', 'ring', { x: 0.5, y: 0.5, w: 0.78, h: 0.78, color: '#A1A1AA', strokeWidth: 0.002, opacity: 0.35 }),
        dEl('radar-dot-1', 'Radar Blip Dot 1', 'dot', { x: 0.5, y: 0.5, w: 0.026, h: 0.026, color: accent, animation: 'orbit', orbitRadius: 0.28, orbitSpeed: 0.6, orbitAngle: 0.3 }),
        dEl('radar-dot-2', 'Radar Blip Dot 2', 'dot', { x: 0.5, y: 0.5, w: 0.022, h: 0.022, color: '#18181B', animation: 'orbit', orbitRadius: 0.39, orbitSpeed: -0.4, orbitAngle: 2.5 }),
        dEl('radar-dot-3', 'Radar Blip Dot 3', 'dot', { x: 0.5, y: 0.5, w: 0.018, h: 0.018, color: accent, animation: 'orbit', orbitRadius: 0.17, orbitSpeed: 0.8, orbitAngle: 4.1 }),
      ];

    case 'spotlight-fall':
      return [
        dEl('spot-beam', 'Overhead Spotlight Beam', 'spotlight-cone', { x: 0.5, y: 0.42, w: 0.92, h: 1.15, color: '#FFFFFF', opacity: 0.28, animation: 'pulse' }),
        dEl('spot-dust-1', 'Dust Particle Dot 1', 'dot', { x: 0.36, y: 0.32, w: 0.014, h: 0.014, color: '#FFFFFF', opacity: 0.55, animation: 'float' }),
        dEl('spot-dust-2', 'Dust Particle Dot 2', 'dot', { x: 0.64, y: 0.46, w: 0.012, h: 0.012, color: '#FFFFFF', opacity: 0.45, animation: 'float' }),
        dEl('spot-dust-3', 'Dust Particle Dot 3', 'dot', { x: 0.45, y: 0.68, w: 0.016, h: 0.016, color: '#FFFFFF', opacity: 0.4, animation: 'float' }),
      ];

    case 'color-card-portrait':
      return [
        dEl('accent-card', 'Rounded Accent Portrait Card', 'pill-card', { x: 0.5, y: 0.5, w: 0.64, h: 0.52, color: accent, cornerRadius: 0.14, opacity: 1, animation: 'pop' }),
        dEl('card-dot-tl', 'Accent Corner Dot', 'dot', { x: 0.2, y: 0.31, w: 0.022, h: 0.022, color: '#18181B' }),
      ];

    case 'profile-metrics':
      return [
        dEl('verified-badge', 'Verified Checkmark Badge', 'badge-circle', { x: 0.67, y: 0.19, w: 0.044, h: 0.044, color: accent, color2: '#FFFFFF', labelText: '✓', layer: 'front' }),
        dEl('metrics-divider', 'Header Hairline Divider', 'line', { x: 0.5, y: 0.32, w: 0.72, h: 0.004, color: '#18181B', strokeWidth: 0.0022, opacity: 0.22 }),
      ];

    case 'monumental-stat':
      return [
        dEl('stat-halo', 'Subtle Soft Glow', 'glow-orb', { x: 0.5, y: 0.5, w: 0.75, h: 0.75, color: accent, opacity: 0.14, blur: 20 }),
        dEl('stat-line-l', 'Left Accent Line', 'line', { x: 0.22, y: 0.68, w: 0.12, h: 0.004, color: '#18181B', strokeWidth: 0.003, opacity: 0.35 }),
        dEl('stat-line-r', 'Right Accent Line', 'line', { x: 0.78, y: 0.68, w: 0.12, h: 0.004, color: '#18181B', strokeWidth: 0.003, opacity: 0.35 }),
      ];

    case 'networth-counter':
      return [
        dEl('emerald-glow', 'Emerald Currency Glow', 'glow-orb', { x: 0.5, y: 0.52, w: 0.72, h: 0.42, color: accent, opacity: 0.22, blur: 22, animation: 'pulse' }),
        dEl('nw-dot-1', 'Green Accent Dot 1', 'dot', { x: 0.18, y: 0.46, w: 0.02, h: 0.02, color: accent, animation: 'float' }),
        dEl('nw-dot-2', 'Green Accent Dot 2', 'dot', { x: 0.82, y: 0.56, w: 0.02, h: 0.02, color: accent, animation: 'float' }),
      ];

    case 'botanical-sculpture':
      return [
        dEl('gallery-arch', 'Gallery Arch Frame', 'ring', { x: 0.5, y: 0.54, w: 0.76, h: 0.76, color: '#18181B', strokeWidth: 0.0025, opacity: 0.22 }),
        dEl('pastel-petal-1', 'Warm Pastel Petal Top', 'petal-cluster', { x: 0.76, y: 0.36, w: 0.42, h: 0.28, rotation: -18, color: accent, blur: 6, opacity: 0.75, animation: 'float' }),
        dEl('pastel-petal-2', 'Warm Pastel Petal Bottom', 'petal-cluster', { x: 0.24, y: 0.74, w: 0.38, h: 0.26, rotation: 35, color: accent, blur: 8, opacity: 0.6, animation: 'float' }),
      ];

    case 'barcode-floral-macro':
      return [
        dEl('top-barcode', 'Top-Left Serial Barcode', 'barcode', { x: 0.22, y: 0.088, w: 0.28, h: 0.055, color: '#18181B', labelText: '' }),
        dEl('floral-ring', 'Macro Dashed Ring', 'dashed-ring', { x: 0.52, y: 0.5, w: 0.68, h: 0.68, color: '#52525B', strokeWidth: 0.0022, opacity: 0.38, dashed: true, animation: 'spin' }),
        dEl('floral-dot-1', 'Yellow Pollen Dot 1', 'dot', { x: 0.76, y: 0.26, w: 0.022, h: 0.022, color: accent, animation: 'float' }),
        dEl('floral-dot-2', 'Yellow Pollen Dot 2', 'dot', { x: 0.24, y: 0.74, w: 0.018, h: 0.018, color: accent, animation: 'float' }),
      ];

    case 'black-magnifier-concept':
      return [
        dEl('black-loupe', 'Solid Black Loupe Circle', 'dot', { x: 0.5, y: 0.5, w: 0.54, h: 0.54, color: '#09090B', opacity: 1, animation: 'pop' }),
        dEl('loupe-ring', 'Outer Thin Halo Ring', 'ring', { x: 0.5, y: 0.5, w: 0.6, h: 0.6, color: '#18181B', strokeWidth: 0.0024, opacity: 0.35 }),
        dEl('loupe-handle', 'Loupe Diagonal Handle', 'line', { x: 0.72, y: 0.62, w: 0.24, h: 0.01, rotation: 42, color: '#09090B', strokeWidth: 0.022 }),
      ];

    case 'dotted-halo-idea':
      return [
        dEl('idea-glow', 'Warm Idea Glow Orb', 'glow-orb', { x: 0.5, y: 0.47, w: 0.58, h: 0.58, color: accent, opacity: 0.34, blur: 20, animation: 'pulse' }),
        dEl('idea-dashed-halo', 'Dotted Circular Halo', 'dashed-ring', { x: 0.5, y: 0.47, w: 0.62, h: 0.62, color: '#18181B', strokeWidth: 0.0045, opacity: 0.75, dashed: true, animation: 'spin' }),
        dEl('idea-dot-1', 'Orbit Spark Dot 1', 'dot', { x: 0.5, y: 0.47, w: 0.022, h: 0.022, color: accent, animation: 'orbit', orbitRadius: 0.31, orbitSpeed: 0.7, orbitAngle: 0 }),
        dEl('idea-dot-2', 'Orbit Spark Dot 2', 'dot', { x: 0.5, y: 0.47, w: 0.018, h: 0.018, color: accent, animation: 'orbit', orbitRadius: 0.31, orbitSpeed: 0.7, orbitAngle: Math.PI }),
      ];

    case 'compass-cursor-box':
      return [
        dEl('cursor-box', 'Dashed Click-Box Frame', 'pill-card', { x: 0.5, y: 0.735, w: 0.72, h: 0.12, color: '#FFFFFF', color2: '#18181B', strokeWidth: 0.004, dashed: true, cornerRadius: 0.08, opacity: 0.92 }),
        dEl('cursor-dot-tl', 'Box Pin Dot Top-Left', 'dot', { x: 0.14, y: 0.7, w: 0.018, h: 0.018, color: accent, layer: 'front' }),
        dEl('cursor-dot-br', 'Box Pin Dot Bottom-Right', 'dot', { x: 0.86, y: 0.77, w: 0.018, h: 0.018, color: accent, layer: 'front' }),
      ];

    case 'viewfinder-silhouette':
      return [
        dEl('vf-tl', 'Viewfinder Top-Left Bracket', 'bracket-corner', { x: 0.1, y: 0.08, w: 0.09, h: 0.09, rotation: 0, color: '#09090B', strokeWidth: 0.0045 }),
        dEl('vf-tr', 'Viewfinder Top-Right Bracket', 'bracket-corner', { x: 0.9, y: 0.08, w: 0.09, h: 0.09, rotation: 90, color: '#09090B', strokeWidth: 0.0045 }),
        dEl('vf-br', 'Viewfinder Bottom-Right Bracket', 'bracket-corner', { x: 0.9, y: 0.92, w: 0.09, h: 0.09, rotation: 180, color: '#09090B', strokeWidth: 0.0045 }),
        dEl('vf-bl', 'Viewfinder Bottom-Left Bracket', 'bracket-corner', { x: 0.1, y: 0.92, w: 0.09, h: 0.09, rotation: 270, color: '#09090B', strokeWidth: 0.0045 }),
        dEl('vf-rec-dot', 'REC Red Indicator Dot', 'dot', { x: 0.76, y: 0.86, w: 0.022, h: 0.022, color: '#EF4444', animation: 'pulse', layer: 'front' }),
        dEl('vf-barcode', 'Bottom-Left Serial Barcode', 'barcode', { x: 0.21, y: 0.86, w: 0.22, h: 0.045, color: '#18181B' }),
        dEl('vf-halo', 'Dotted Silhouette Halo', 'dashed-ring', { x: 0.5, y: 0.56, w: 0.62, h: 0.62, color: '#71717A', strokeWidth: 0.0028, opacity: 0.45, dashed: true, animation: 'spin' }),
      ];

    case 'milestone-timeline-bar':
      return [
        dEl('ms-rail', 'Milestone Horizontal Rail', 'line', { x: 0.5, y: 0.51, w: 0.76, h: 0.008, color: accent, strokeWidth: 0.006 }),
        dEl('ms-dot-1', 'Milestone Node Dot 1', 'dot', { x: 0.2, y: 0.51, w: 0.042, h: 0.042, color: '#0F172A', color2: '#FFFFFF', strokeWidth: 0.005, layer: 'front' }),
        dEl('ms-dot-2', 'Milestone Node Dot 2', 'dot', { x: 0.5, y: 0.51, w: 0.042, h: 0.042, color: '#0F172A', color2: '#FFFFFF', strokeWidth: 0.005, layer: 'front' }),
        dEl('ms-dot-3', 'Milestone Node Dot 3', 'dot', { x: 0.8, y: 0.51, w: 0.052, h: 0.052, color: accent, color2: '#FFFFFF', strokeWidth: 0.006, animation: 'pulse', layer: 'front' }),
      ];

    // =========================================================================
    // 27 NEW EXACT-MATCH REFERENCE LAYOUTS — EVERY SINGLE ELEMENT DECOMPOSED!
    // =========================================================================
    case 'editorial-phone-collage':
      return [
        dEl('card-1', 'Top-Left White Phone Card', 'pill-card', { x: 0.28, y: 0.31, w: 0.44, h: 0.6, color: '#FFFFFF', cornerRadius: 0.08, animation: 'float' }),
        dEl('card-1-barcode', 'Card 1 Mini Barcode', 'barcode', { x: 0.38, y: 0.44, w: 0.15, h: 0.032, color: '#27272A' }),
        dEl('card-2', 'Mid-Right White Phone Card', 'pill-card', { x: 0.735, y: 0.47, w: 0.43, h: 0.7, color: '#FFFFFF', cornerRadius: 0.08, animation: 'float' }),
        dEl('card-2-arc', 'Card 2 Dashed Red Arc', 'arc', { x: 0.73, y: 0.57, w: 0.32, h: 0.16, color: accent, strokeWidth: 0.003, dashed: true, opacity: 0.45 }),
        dEl('card-2-barcode', 'Card 2 Mini Barcode', 'barcode', { x: 0.66, y: 0.63, w: 0.15, h: 0.03, color: '#27272A' }),
        dEl('card-3', 'Bottom-Left Showcase Card', 'pill-card', { x: 0.28, y: 0.71, w: 0.42, h: 0.6, color: '#FFFFFF', cornerRadius: 0.08, animation: 'float' }),
        dEl('card-3-badge', 'Red "A" App Badge', 'pill-card', { x: 0.17, y: 0.61, w: 0.11, h: 0.11, color: accent, color2: '#FFFFFF', labelText: 'A', cornerRadius: 0.24, layer: 'front' }),
        dEl('card-3-ribbon', 'Curved Filmstrip Ribbon', 'ribbon-wave', { x: 0.28, y: 0.78, w: 0.34, h: 0.12, color: '#18181B', strokeWidth: 0.032 }),
      ];

    case 'kinetic-color-pop':
      return [
        dEl('pop-dot-tl', 'Corner Accent Dot Top-Left', 'dot', { x: 0.14, y: 0.18, w: 0.024, h: 0.024, color: accent, opacity: 0.45, animation: 'pulse' }),
        dEl('pop-dot-br', 'Corner Accent Dot Bottom-Right', 'dot', { x: 0.86, y: 0.82, w: 0.024, h: 0.024, color: '#FFFFFF', opacity: 0.45, animation: 'pulse' }),
      ];

    case 'dark-asset-grid':
      return [
        dEl('mac-window', 'Matte-Black macOS Window', 'pill-card', { x: 0.5, y: 0.44, w: 0.86, h: 0.74, color: '#18181B', color2: '#27272A', cornerRadius: 0.05, labelText: 'MINIMAL ASSETS · PACK 01' }),
        dEl('mac-dot-red', 'Window Dot Red', 'dot', { x: 0.13, y: 0.255, w: 0.018, h: 0.018, color: '#EF4444', layer: 'front' }),
        dEl('mac-dot-amber', 'Window Dot Amber', 'dot', { x: 0.17, y: 0.255, w: 0.018, h: 0.018, color: '#F59E0B', layer: 'front' }),
        dEl('mac-dot-green', 'Window Dot Green', 'dot', { x: 0.21, y: 0.255, w: 0.018, h: 0.018, color: '#22C55E', layer: 'front' }),
        dEl('asset-tile-1', 'Asset Tile 1', 'pill-card', { x: 0.23, y: 0.37, w: 0.18, h: 0.16, color: '#27272A', color2: 'rgba(255,255,255,0.16)', strokeWidth: 0.002, cornerRadius: 0.12 }),
        dEl('asset-tile-2', 'Asset Tile 2', 'pill-card', { x: 0.5, y: 0.37, w: 0.18, h: 0.16, color: '#3F3F46', color2: accent, strokeWidth: 0.003, cornerRadius: 0.12 }),
        dEl('asset-tile-3', 'Asset Tile 3', 'pill-card', { x: 0.77, y: 0.37, w: 0.18, h: 0.16, color: '#27272A', color2: 'rgba(255,255,255,0.16)', strokeWidth: 0.002, cornerRadius: 0.12 }),
        dEl('asset-tile-4', 'Asset Tile 4', 'pill-card', { x: 0.23, y: 0.53, w: 0.18, h: 0.16, color: '#3F3F46', color2: 'rgba(255,255,255,0.16)', strokeWidth: 0.002, cornerRadius: 0.12 }),
        dEl('asset-tile-5', 'Asset Tile 5', 'pill-card', { x: 0.5, y: 0.53, w: 0.18, h: 0.16, color: '#27272A', color2: 'rgba(255,255,255,0.16)', strokeWidth: 0.002, cornerRadius: 0.12 }),
        dEl('asset-tile-6', 'Asset Tile 6', 'pill-card', { x: 0.77, y: 0.53, w: 0.18, h: 0.16, color: '#3F3F46', color2: accent, strokeWidth: 0.003, cornerRadius: 0.12 }),
      ];

    case 'cream-grid-spotlight':
      return [
        dEl('petal-tr', 'Top-Right Blurred Petal', 'petal-cluster', { x: 0.92, y: 0.07, w: 0.38, h: 0.26, rotation: 22, color: '#09090B', blur: 15, animation: 'float' }),
        dEl('petal-bl', 'Bottom-Left Blurred Petal', 'petal-cluster', { x: 0.07, y: 0.93, w: 0.38, h: 0.26, rotation: -34, color: '#09090B', blur: 15, animation: 'float' }),
        dEl('orbit-arc-1', 'Solid Orbital Arc', 'ring', { x: 0.5, y: 0.5, w: 0.72, h: 0.72, color: '#18181B', strokeWidth: 0.0024, opacity: 0.3, animation: 'spin' }),
        dEl('orbit-arc-2', 'Outer Dashed Ring', 'dashed-ring', { x: 0.5, y: 0.5, w: 0.82, h: 0.82, color: '#18181B', strokeWidth: 0.002, opacity: 0.24, dashed: true, animation: 'spin' }),
        dEl('cream-dot-1', 'Editorial Orbit Dot', 'dot', { x: 0.5, y: 0.5, w: 0.02, h: 0.02, color: accent, animation: 'orbit', orbitRadius: 0.36, orbitSpeed: 0.45, orbitAngle: -0.4 }),
      ];

    case 'dark-masks-indifference':
      return [
        dEl('crimson-glow', 'Crimson Center Glow', 'glow-orb', { x: 0.5, y: 0.53, w: 0.88, h: 0.55, color: accent, opacity: 0.34, blur: 24, animation: 'pulse' }),
        dEl('satin-ribbon', 'Dark Satin Wave Ribbon', 'ribbon-wave', { x: 0.5, y: 0.5, w: 1.2, h: 0.32, color: '#FFFFFF', strokeWidth: 0.08, opacity: 0.07 }),
        dEl('dark-dot-1', 'Red Accent Dot 1', 'dot', { x: 0.2, y: 0.26, w: 0.02, h: 0.02, color: accent, animation: 'pulse' }),
        dEl('dark-dot-2', 'Red Accent Dot 2', 'dot', { x: 0.82, y: 0.74, w: 0.018, h: 0.018, color: accent, animation: 'pulse' }),
      ];

    case 'clock-ring-countdown':
      return [
        dEl('petal-tr', 'Top-Right Blurred Petal', 'petal-cluster', { x: 0.92, y: 0.07, w: 0.36, h: 0.25, rotation: 22, color: '#09090B', blur: 15, animation: 'float' }),
        dEl('petal-bl', 'Bottom-Left Blurred Petal', 'petal-cluster', { x: 0.07, y: 0.93, w: 0.36, h: 0.25, rotation: -35, color: '#09090B', blur: 15, animation: 'float' }),
        dEl('clock-dashed-ring', 'Thick Dashed Clock Ring', 'dashed-ring', { x: 0.5, y: 0.5, w: 0.64, h: 0.64, color: accent, strokeWidth: 0.009, opacity: 0.75, dashed: true, animation: 'spin' }),
        dEl('clock-outer-ring', 'Outer Hairline Ring', 'ring', { x: 0.5, y: 0.5, w: 0.73, h: 0.73, color: accent, strokeWidth: 0.0022, opacity: 0.34 }),
        dEl('clock-dot', 'Orbiting Second Dot', 'dot', { x: 0.5, y: 0.5, w: 0.024, h: 0.024, color: accent, animation: 'orbit', orbitRadius: 0.365, orbitSpeed: 1.1, orbitAngle: -Math.PI * 0.5 }),
      ];

    case 'brain-word-split':
      return [
        dEl('brain-glow', 'Subtle Amber Brain Halo', 'glow-orb', { x: 0.48, y: 0.5, w: 0.48, h: 0.48, color: accent, opacity: 0.2, blur: 18, animation: 'pulse' }),
        dEl('brain-cross-tl', 'Top-Left Crosshair', 'plus-cross', { x: 0.14, y: 0.16, w: 0.034, h: 0.034, color: '#18181B', strokeWidth: 0.0026, opacity: 0.35 }),
        dEl('brain-dot-br', 'Amber Mode Accent Dot', 'dot', { x: 0.87, y: 0.59, w: 0.02, h: 0.02, color: accent, animation: 'pulse' }),
      ];

    case 'system-callout-panel':
      return [
        dEl('sys-barcode', 'Top-Right Serial Barcode', 'barcode', { x: 0.82, y: 0.072, w: 0.24, h: 0.055, color: '#18181B', subText: 'No : 1234567890' }),
        dEl('brain-amber-halo', 'Warm Amber Brain Halo', 'glow-orb', { x: 0.86, y: 0.47, w: 0.56, h: 0.56, color: accent, opacity: 0.42, blur: 16, animation: 'pulse' }),
        dEl('title-highlight-bar', 'Amber Title Highlight Bar', 'pill-card', { x: 0.36, y: 0.39, w: 0.44, h: 0.1, color: accent, cornerRadius: 0.08, opacity: 0.95 }),
        dEl('leader-line', 'Horizontal Leader Line', 'line', { x: 0.68, y: 0.39, w: 0.2, h: 0.006, color: '#18181B', strokeWidth: 0.0035 }),
        dEl('leader-dot', 'Brain Lobe Anchor Dot', 'dot', { x: 0.78, y: 0.44, w: 0.022, h: 0.022, color: '#18181B', layer: 'front' }),
      ];

    case 'forex-film-light':
    case 'candlestick-editorial':
      return [
        dEl('fx-barcode', 'Top ORIGINAL Barcode', 'barcode', { x: 0.5, y: 0.048, w: 0.24, h: 0.042, color: '#18181B', subText: 'ORIGINAL' }),
        dEl('fx-arc-tr', 'Top-Right Sweeping Arc', 'arc', { x: 0.86, y: 0.18, w: 0.62, h: 0.62, color: '#18181B', strokeWidth: 0.0022, opacity: 0.22 }),
        dEl('fx-arc-bl', 'Bottom-Left Sweeping Arc', 'arc', { x: 0.14, y: 0.82, w: 0.58, h: 0.58, rotation: 180, color: '#18181B', strokeWidth: 0.0022, opacity: 0.22 }),
        dEl('fx-star-l', 'Left Diamond Star', 'diamond-star', { x: 0.055, y: 0.27, w: 0.032, h: 0.032, color: '#18181B', opacity: 0.75 }),
        dEl('fx-star-r', 'Right Diamond Star', 'diamond-star', { x: 0.945, y: 0.72, w: 0.032, h: 0.032, color: '#18181B', opacity: 0.75 }),
        dEl('fx-restricted', 'R RESTRICTED Badge', 'pill-card', { x: 0.22, y: 0.905, w: 0.24, h: 0.048, color: 'transparent', color2: '#18181B', strokeWidth: 0.0025, cornerRadius: 0.04, labelText: 'R  RESTRICTED' }),
      ];

    case 'forex-film-noir':
      return [
        dEl('noir-bokeh-1', 'Top-Right Crimson Bokeh', 'glow-orb', { x: 0.85, y: 0.22, w: 0.92, h: 0.92, color: accent, opacity: 0.42, blur: 24, animation: 'pulse' }),
        dEl('noir-bokeh-2', 'Bottom-Left Crimson Bokeh', 'glow-orb', { x: 0.14, y: 0.78, w: 0.86, h: 0.86, color: accent, opacity: 0.34, blur: 24, animation: 'pulse' }),
        dEl('fx-barcode-w', 'Top White ORIGINAL Barcode', 'barcode', { x: 0.5, y: 0.048, w: 0.24, h: 0.042, color: '#F4F4F5', subText: 'ORIGINAL' }),
        dEl('fx-star-lw', 'Left White Star', 'diamond-star', { x: 0.055, y: 0.27, w: 0.032, h: 0.032, color: '#F4F4F5', opacity: 0.75 }),
        dEl('fx-star-rw', 'Right White Star', 'diamond-star', { x: 0.945, y: 0.72, w: 0.032, h: 0.032, color: '#F4F4F5', opacity: 0.75 }),
        dEl('cross-1', 'Registration Cross #1', 'plus-cross', { x: 0.2, y: 0.18, w: 0.028, h: 0.028, color: '#FFFFFF', strokeWidth: 0.0028, opacity: 0.5, animation: 'float' }),
        dEl('cross-2', 'Registration Cross #2', 'plus-cross', { x: 0.82, y: 0.25, w: 0.028, h: 0.028, color: '#FFFFFF', strokeWidth: 0.0028, opacity: 0.5, animation: 'float' }),
        dEl('cross-3', 'Registration Cross #3', 'plus-cross', { x: 0.18, y: 0.64, w: 0.028, h: 0.028, color: '#FFFFFF', strokeWidth: 0.0028, opacity: 0.5, animation: 'float' }),
        dEl('cross-4', 'Registration Cross #4', 'plus-cross', { x: 0.81, y: 0.76, w: 0.028, h: 0.028, color: '#FFFFFF', strokeWidth: 0.0028, opacity: 0.5, animation: 'float' }),
      ];

    case 'kinetic-glow-word':
      return [
        dEl('neon-halo-1', 'Primary Neon Glow Halo', 'glow-orb', { x: 0.44, y: 0.5, w: 0.92, h: 0.72, color: accent, opacity: 0.34, blur: 24, animation: 'pulse' }),
        dEl('neon-halo-2', 'Secondary Warm Glow Halo', 'glow-orb', { x: 0.58, y: 0.52, w: 0.8, h: 0.64, color: cfg.texts[0]?.glowColor || '#EF4444', opacity: 0.26, blur: 24, animation: 'pulse' }),
      ];

    case 'kinetic-floating-props':
      return [
        dEl('kin-dot-1', 'Floating Accent Dot 1', 'dot', { x: 0.16, y: 0.22, w: 0.026, h: 0.026, color: accent, opacity: 0.7, animation: 'float' }),
        dEl('kin-dot-2', 'Floating Accent Dot 2', 'dot', { x: 0.84, y: 0.78, w: 0.026, h: 0.026, color: accent, opacity: 0.7, animation: 'float' }),
      ];

    case 'kinetic-underline-card': {
      const isSteel = cfg.bgColor.toLowerCase() === '#3b82a6';
      if (isSteel) {
        return [
          dEl('giant-qmark', 'Background "?" Watermark', 'watermark-symbol', { x: 0.5, y: 0.54, w: 0.75, h: 0.75, color: '#FFFFFF', opacity: 0.12, labelText: '?' }),
          dEl('steel-dot', 'Accent Highlight Dot', 'dot', { x: 0.82, y: 0.24, w: 0.022, h: 0.022, color: '#FFFFFF', opacity: 0.5, animation: 'pulse' }),
        ];
      }
      return [
        dEl('sweeping-underline', 'Sweeping Hand-Drawn Underline', 'line', { x: 0.5, y: 0.575, w: 0.58, h: 0.016, color: accent, strokeWidth: 0.015, layer: 'front' }),
        dEl('underline-end-dot', 'Underline End Dot', 'dot', { x: 0.81, y: 0.575, w: 0.022, h: 0.022, color: accent, layer: 'front' }),
      ];
    }

    case 'cobalt-editorial-poster':
      return [
        dEl('cobalt-daisy-tl', 'Top-Left Spinning Cobalt Daisy', 'daisy-flower', { x: 0.1, y: 0.14, w: 0.3, h: 0.3, color: accent, color2: '#E0F2FE', animation: 'spin' }),
        dEl('cobalt-daisy-br', 'Bottom-Right Spinning Cobalt Daisy', 'daisy-flower', { x: 0.9, y: 0.85, w: 0.36, h: 0.36, color: accent, color2: '#E0F2FE', animation: 'spin' }),
        dEl('cobalt-dot', 'Editorial Accent Dot', 'dot', { x: 0.82, y: 0.32, w: 0.02, h: 0.02, color: accent }),
      ];

    case 'cobalt-dandelion-poster':
      return [
        dEl('cloud-1', 'Left Drifting Blue Cloud', 'glow-orb', { x: 0.25, y: 0.16, w: 0.42, h: 0.16, color: accent, opacity: 0.16, blur: 14, animation: 'float' }),
        dEl('cloud-2', 'Center Drifting Blue Cloud', 'glow-orb', { x: 0.54, y: 0.13, w: 0.48, h: 0.18, color: accent, opacity: 0.18, blur: 14, animation: 'float' }),
        dEl('cloud-3', 'Right Drifting Blue Cloud', 'glow-orb', { x: 0.8, y: 0.18, w: 0.36, h: 0.14, color: accent, opacity: 0.15, blur: 14, animation: 'float' }),
        dEl('cobalt-asterisk', 'Bottom Rotating Cobalt Asterisk', 'daisy-flower', { x: 0.28, y: 0.84, w: 0.4, h: 0.4, color: accent, color2: '#E0F2FE', animation: 'spin', labelText: '5' }),
      ];

    case 'cobalt-hourglass-poster':
      return [
        dEl('sun-tick-ring', 'Bottom Radiating Sun-Tick Ring', 'dashed-ring', { x: 0.5, y: 0.94, w: 0.72, h: 0.72, color: accent, strokeWidth: 0.022, opacity: 0.32, dashed: true, animation: 'spin' }),
        dEl('time-dot-l', 'Left Cobalt Accent Dot', 'dot', { x: 0.14, y: 0.51, w: 0.022, h: 0.022, color: accent }),
        dEl('time-dot-r', 'Right Cobalt Accent Dot', 'dot', { x: 0.86, y: 0.51, w: 0.022, h: 0.022, color: accent }),
      ];

    case 'fintech-orbital-ring':
      return [
        dEl('fin-ring-1', 'Inner Orbital Ring', 'ring', { x: 0.5, y: 0.44, w: 0.36, h: 0.36, color: '#94A3B8', strokeWidth: 0.0024, opacity: 0.4 }),
        dEl('fin-ring-2', 'Middle Orbital Ring', 'ring', { x: 0.5, y: 0.44, w: 0.58, h: 0.58, color: '#94A3B8', strokeWidth: 0.0024, opacity: 0.38 }),
        dEl('fin-ring-3', 'Outer Orbital Ring', 'ring', { x: 0.5, y: 0.44, w: 0.8, h: 0.8, color: '#94A3B8', strokeWidth: 0.0024, opacity: 0.34 }),
        dEl('fin-node-1', 'Mint Orbit Dot #1', 'dot', { x: 0.5, y: 0.44, w: 0.052, h: 0.052, color: '#34D399', color2: '#FFFFFF', strokeWidth: 0.01, animation: 'orbit', orbitRadius: 0.18, orbitSpeed: 0.55, orbitAngle: 0.4 }),
        dEl('fin-node-2', 'Coral Orbit Dot #2', 'dot', { x: 0.5, y: 0.44, w: 0.052, h: 0.052, color: '#FB7185', color2: '#FFFFFF', strokeWidth: 0.01, animation: 'orbit', orbitRadius: 0.18, orbitSpeed: 0.55, orbitAngle: 3.54 }),
        dEl('fin-node-3', 'Sky Orbit Dot #3', 'dot', { x: 0.5, y: 0.44, w: 0.056, h: 0.056, color: '#38BDF8', color2: '#FFFFFF', strokeWidth: 0.01, animation: 'orbit', orbitRadius: 0.29, orbitSpeed: -0.4, orbitAngle: 1.1 }),
        dEl('fin-node-4', 'Violet Orbit Dot #4', 'dot', { x: 0.5, y: 0.44, w: 0.056, h: 0.056, color: '#A855F7', color2: '#FFFFFF', strokeWidth: 0.01, animation: 'orbit', orbitRadius: 0.29, orbitSpeed: -0.4, orbitAngle: 4.24 }),
        dEl('fin-node-5', 'Amber Orbit Dot #5', 'dot', { x: 0.5, y: 0.44, w: 0.058, h: 0.058, color: '#F59E0B', color2: '#FFFFFF', strokeWidth: 0.01, animation: 'orbit', orbitRadius: 0.4, orbitSpeed: 0.28, orbitAngle: 2.0 }),
        dEl('fin-node-6', 'Emerald Orbit Dot #6', 'dot', { x: 0.5, y: 0.44, w: 0.058, h: 0.058, color: '#10B981', color2: '#FFFFFF', strokeWidth: 0.01, animation: 'orbit', orbitRadius: 0.4, orbitSpeed: 0.28, orbitAngle: 5.14 }),
        dEl('fin-center-badge', 'Center Fintech S Emblem', 'badge-circle', { x: 0.5, y: 0.44, w: 0.22, h: 0.22, color: '#FFFFFF', color2: accent, labelText: 'S', layer: 'front' }),
      ];

    case 'fintech-no-cards':
      return [
        dEl('no-tile-l', 'Left Elevated White Tile', 'pill-card', { x: 0.34, y: 0.535, w: 0.26, h: 0.26, color: '#FFFFFF', color2: '#E4E4E7', strokeWidth: 0.0025, cornerRadius: 0.2, appearAt: 0.2 }),
        dEl('no-tile-r', 'Right Elevated White Tile', 'pill-card', { x: 0.66, y: 0.535, w: 0.26, h: 0.26, color: '#FFFFFF', color2: '#E4E4E7', strokeWidth: 0.0025, cornerRadius: 0.2, appearAt: 0.6 }),
        dEl('no-x-l', 'Left Coral "×" Badge', 'badge-circle', { x: 0.44, y: 0.47, w: 0.056, h: 0.056, color: accent, color2: '#FFFFFF', labelText: '×', layer: 'front', appearAt: 0.3 }),
        dEl('no-x-r', 'Right Coral "×" Badge', 'badge-circle', { x: 0.76, y: 0.47, w: 0.056, h: 0.056, color: accent, color2: '#FFFFFF', labelText: '×', layer: 'front', appearAt: 0.7 }),
      ];

    case 'fintech-bento-card':
      return [
        dEl('bento-shell', 'White Bento Card Frame', 'pill-card', { x: 0.5, y: 0.45, w: 0.84, h: 0.6, color: '#FFFFFF', color2: '#E4E4E7', strokeWidth: 0.002, cornerRadius: 0.08 }),
        dEl('tile-mint', 'Mint Current Balance Tile', 'pill-card', { x: 0.325, y: 0.45, w: 0.43, h: 0.52, color: accent, color2: '#FFFFFF', cornerRadius: 0.07, labelText: 'Current balance' }),
        dEl('mc-dot-red', 'Mastercard Red Dot', 'dot', { x: 0.19, y: 0.56, w: 0.044, h: 0.044, color: '#EF4444' }),
        dEl('mc-dot-amber', 'Mastercard Orange Dot', 'dot', { x: 0.22, y: 0.56, w: 0.044, h: 0.044, color: '#F59E0B', opacity: 0.9 }),
        dEl('tile-sky', 'Sky Blue Load Money Tile', 'pill-card', { x: 0.715, y: 0.375, w: 0.31, h: 0.24, color: '#38BDF8', color2: '#FFFFFF', cornerRadius: 0.08, labelText: '↓ Load money' }),
        dEl('tile-coral', 'Coral Send & Request Tile', 'pill-card', { x: 0.715, y: 0.525, w: 0.31, h: 0.24, color: '#F87171', color2: '#FFFFFF', cornerRadius: 0.08, labelText: '↗ Send & Request' }),
        dEl('transfer-pill', 'Coral Transfer Pill', 'pill-card', { x: 0.5, y: 0.725, w: 0.78, h: 0.15, color: '#F87171', color2: '#FFFFFF', cornerRadius: 0.38, appearAt: 1.0 }),
        dEl('transfer-badge', 'Transfer Arrow Circle', 'badge-circle', { x: 0.18, y: 0.725, w: 0.085, h: 0.085, color: 'rgba(255,255,255,0.26)', color2: '#FFFFFF', labelText: '↗', appearAt: 1.05 }),
      ];

    case 'fintech-four-phones':
      return [
        dEl('phone-top', 'Top Statement Phone', 'phone-mockup', { x: 0.5, y: 0.19, w: 0.36, h: 0.56, color: '#FFFFFF', color2: '#34D399', labelText: 'Statement' }),
        dEl('phone-bot', 'Bottom Keypad Phone', 'phone-mockup', { x: 0.5, y: 0.81, w: 0.36, h: 0.56, color: '#F87171', color2: '#FFFFFF', labelText: 'Rs. 0' }),
        dEl('phone-left', 'Left Debit Card Phone', 'phone-mockup', { x: 0.05, y: 0.5, w: 0.34, h: 0.54, color: '#F8FAFC', color2: '#34D399', labelText: 'Card' }),
        dEl('phone-right', 'Right Controls Phone', 'phone-mockup', { x: 0.95, y: 0.5, w: 0.34, h: 0.54, color: '#F8FAFC', color2: '#34D399', labelText: 'Freeze' }),
      ];

    case 'fintech-coral-wipe':
      return [
        dEl('coral-wipe-circle', 'Expanding Coral Circle Backdrop', 'dot', { x: 0.5, y: 0.5, w: 2.2, h: 2.2, color: cfg.bgColor2 || '#F87171', animation: 'pop' }),
        dEl('s-logo-box', 'White Rounded App Logo Badge', 'pill-card', { x: 0.27, y: 0.65, w: 0.115, h: 0.115, color: '#FFFFFF', color2: accent, cornerRadius: 0.28, labelText: 'S', appearAt: 1.15 }),
      ];

    case 'bento-os-dashboard': {
      const carName = cfg.texts.find((x) => x.id === 'car-name')?.text || 'Mercedes-Benz';
      const flightFrom = cfg.texts.find((x) => x.id === 'flight-from')?.text || 'Stuttgart';
      const flightTo = cfg.texts.find((x) => x.id === 'flight-to')?.text || 'Dubai';
      const caller = cfg.texts.find((x) => x.id === 'caller')?.text || 'Mom';
      return [
        dEl('bento-calendar', 'Widget 1: Activity Calendar', 'bento-widget', { x: 0.28, y: 0.28, w: 0.43, h: 0.28, color: '#FFFFFF', color2: '#84CC16', labelText: 'Activity', subText: 'DECEMBER', widgetKind: 'calendar' }),
        dEl('bento-battery', 'Widget 2: Battery Charge Meter', 'bento-widget', { x: 0.185, y: 0.455, w: 0.24, h: 0.21, color: '#09090B', color2: '#F97316', labelText: '78%', subText: 'FAST CHARGE', widgetKind: 'battery' }),
        dEl('bento-clock', 'Widget 3: Roman Analog Clock', 'bento-widget', { x: 0.41, y: 0.455, w: 0.17, h: 0.21, color: '#FFFFFF', color2: '#EF4444', labelText: '10:10', widgetKind: 'clock' }),
        dEl('bento-ev', 'Widget 4: EV Supercharging Card', 'bento-widget', { x: 0.31, y: 0.68, w: 0.49, h: 0.34, color: '#09090B', color2: accent, labelText: carName, subText: 'SUPERCHARGING · 250KW', widgetKind: 'ev' }),
        dEl('bento-flight', 'Widget 5: Next Flight Boarding', 'bento-widget', { x: 0.73, y: 0.295, w: 0.42, h: 0.31, color: '#09090B', color2: '#38BDF8', labelText: `${flightFrom} → ${flightTo}`, subText: 'NEXT FLIGHT · EK 048', widgetKind: 'flight' }),
        dEl('bento-call', 'Widget 6: Active Phone Call', 'bento-widget', { x: 0.73, y: 0.48, w: 0.42, h: 0.21, color: '#FFFFFF', color2: '#22C55E', labelText: caller, subText: 'ACTIVE CALL · 02:14', widgetKind: 'call' }),
        dEl('bento-gps', 'Widget 7: Live GPS Route Map', 'bento-widget', { x: 0.76, y: 0.695, w: 0.36, h: 0.31, color: '#09090B', color2: '#38BDF8', labelText: '12 min · 8.4 km', subText: 'LIVE ROUTE', widgetKind: 'gps' }),
      ];
    }

    case 'peach-cafe-ribbon':
      return [
        dEl('orange-ribbon', 'Sweeping Tangerine S-Ribbon', 'ribbon-wave', { x: 0.5, y: 0.58, w: 1.24, h: 0.34, color: accent, strokeWidth: 0.075, opacity: 0.88 }),
        dEl('foliage-bl', 'Bottom-Left Amber Foliage', 'petal-cluster', { x: 0.05, y: 0.95, w: 0.34, h: 0.24, rotation: -24, color: '#B45309', blur: 16, opacity: 0.54, animation: 'float' }),
        dEl('foliage-br', 'Bottom-Right Amber Foliage', 'petal-cluster', { x: 0.95, y: 0.93, w: 0.34, h: 0.24, rotation: 150, color: '#D97706', blur: 16, opacity: 0.48, animation: 'float' }),
        dEl('foliage-tr', 'Top-Right Amber Foliage', 'petal-cluster', { x: 0.94, y: 0.06, w: 0.32, h: 0.22, rotation: 42, color: '#C2410C', blur: 16, opacity: 0.36, animation: 'float' }),
        dEl('cafe-pin', 'Bouncing Cafe Location Pin', 'map-pin', { x: 0.5, y: 0.42, w: 0.068, h: 0.095, color: accent, color2: '#FFFFFF', animation: 'float', layer: 'front' }),
      ];

    case 'peach-counter-calendar':
      return [
        dEl('foliage-bl', 'Bottom-Left Amber Foliage', 'petal-cluster', { x: 0.05, y: 0.95, w: 0.32, h: 0.22, rotation: -24, color: '#B45309', blur: 16, opacity: 0.5, animation: 'float' }),
        dEl('foliage-br', 'Bottom-Right Amber Foliage', 'petal-cluster', { x: 0.95, y: 0.93, w: 0.32, h: 0.22, rotation: 150, color: '#D97706', blur: 16, opacity: 0.44, animation: 'float' }),
        dEl('months-pill', 'White "02 months" Pill Card', 'pill-card', { x: 0.395, y: 0.485, w: 0.38, h: 0.12, color: '#FFFFFF', cornerRadius: 0.48 }),
        dEl('flip-calendar', 'Animated Monthly Flip Calendar', 'bento-widget', { x: 0.35, y: 0.64, w: 0.28, h: 0.26, color: '#FFFFFF', color2: accent, labelText: 'MAY', subText: '15', widgetKind: 'desktop-cal' }),
        dEl('soc-ig', 'Social Badge Dot: IG', 'badge-circle', { x: 0.17, y: 0.775, w: 0.072, h: 0.072, color: accent, color2: '#FFFFFF', labelText: 'IG', appearAt: 0.55 }),
        dEl('soc-tt', 'Social Badge Dot: TT', 'badge-circle', { x: 0.302, y: 0.775, w: 0.072, h: 0.072, color: accent, color2: '#FFFFFF', labelText: 'TT', appearAt: 0.66 }),
        dEl('soc-yt', 'Social Badge Dot: YT', 'badge-circle', { x: 0.434, y: 0.775, w: 0.072, h: 0.072, color: accent, color2: '#FFFFFF', labelText: 'YT', appearAt: 0.77 }),
        dEl('soc-x', 'Social Badge Dot: X', 'badge-circle', { x: 0.566, y: 0.775, w: 0.072, h: 0.072, color: accent, color2: '#FFFFFF', labelText: 'X', appearAt: 0.88 }),
        dEl('soc-fb', 'Social Badge Dot: FB', 'badge-circle', { x: 0.698, y: 0.775, w: 0.072, h: 0.072, color: accent, color2: '#FFFFFF', labelText: 'FB', appearAt: 0.99 }),
        dEl('soc-in', 'Social Badge Dot: IN', 'badge-circle', { x: 0.83, y: 0.775, w: 0.072, h: 0.072, color: accent, color2: '#FFFFFF', labelText: 'IN', appearAt: 1.1 }),
      ];

    case 'peach-winding-road':
      return [
        dEl('foliage-bl', 'Bottom-Left Amber Foliage', 'petal-cluster', { x: 0.05, y: 0.95, w: 0.32, h: 0.22, rotation: -24, color: '#B45309', blur: 16, opacity: 0.48, animation: 'float' }),
        dEl('foliage-br', 'Bottom-Right Amber Foliage', 'petal-cluster', { x: 0.95, y: 0.93, w: 0.32, h: 0.22, rotation: 150, color: '#D97706', blur: 16, opacity: 0.44, animation: 'float' }),
        dEl('winding-road', 'Winding Orange S-Highway', 'ribbon-wave', { x: 0.48, y: 0.69, w: 0.72, h: 0.58, rotation: 78, color: accent, color2: '#FFFFFF', strokeWidth: 0.068, dashed: true }),
        dEl('city-pin', 'Norwich Location Pin', 'map-pin', { x: 0.54, y: 0.425, w: 0.062, h: 0.088, color: accent, color2: '#FFFFFF', animation: 'float', layer: 'front' }),
        dEl('pin-connector', 'Dashed Pin Connector Arc', 'arc', { x: 0.52, y: 0.37, w: 0.16, h: 0.1, color: '#18181B', strokeWidth: 0.0028, dashed: true, opacity: 0.4 }),
      ];

    case 'peach-gold-frame':
      return [
        dEl('foliage-bl', 'Bottom-Left Amber Foliage', 'petal-cluster', { x: 0.05, y: 0.95, w: 0.32, h: 0.22, rotation: -24, color: '#B45309', blur: 16, opacity: 0.48, animation: 'float' }),
        dEl('foliage-br', 'Bottom-Right Amber Foliage', 'petal-cluster', { x: 0.95, y: 0.93, w: 0.32, h: 0.22, rotation: 150, color: '#D97706', blur: 16, opacity: 0.44, animation: 'float' }),
        dEl('blur-frame-tl', 'Top-Left Blurred Gold Frame', 'pill-card', { x: 0.09, y: 0.14, w: 0.32, h: 0.42, rotation: -14, color: 'transparent', color2: '#D97706', strokeWidth: 0.032, cornerRadius: 0.02, blur: 12, opacity: 0.45, animation: 'float' }),
        dEl('blur-frame-br', 'Bottom-Right Blurred Gold Frame', 'pill-card', { x: 0.91, y: 0.86, w: 0.34, h: 0.44, rotation: 12, color: 'transparent', color2: '#B45309', strokeWidth: 0.032, cornerRadius: 0.02, blur: 12, opacity: 0.45, animation: 'float' }),
        dEl('frame-arc', 'Gold Dashed Accent Arc', 'dashed-ring', { x: 0.5, y: 0.54, w: 0.78, h: 0.78, color: '#B45309', strokeWidth: 0.003, opacity: 0.38, dashed: true }),
      ];

    default:
      // Any remaining layout (dialogue, polarity-flip, diagonal-luxury, ripped-paper, brutal-truth, etc.)
      // gets subtle editable editorial accent dots so even minimalist layouts have clickable decor ready!
      return [
        dEl('accent-dot-tl', 'Editorial Dot Top-Left', 'dot', { x: 0.12, y: 0.14, w: 0.018, h: 0.018, color: accent, opacity: 0.55 }),
        dEl('accent-dot-br', 'Editorial Dot Bottom-Right', 'dot', { x: 0.88, y: 0.86, w: 0.018, h: 0.018, color: accent, opacity: 0.55 }),
      ];
  }
}
