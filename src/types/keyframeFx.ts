export type KeyframeFxPresetId =
  | 'smooth-zoom'
  | 'fade-in-out'
  | 'seamless-transition'
  | 'mask-transition'
  | 'ghost-transition';

export type KeyframeEasing = 'smooth' | 'linear' | 'ease-in' | 'ease-out';
export type KeyframeAspect = '16:9' | '9:16';
export type KeyframeBgMode = 'black' | 'transparent' | 'white' | 'custom';

export interface KeyframePoint {
  id: string;
  time: number; // seconds from 0..duration
  zoom: number; // 1.0 = 100%, 1.5 = 150%
  opacity: number; // 0..1 (applies to clip A in single-clip modes, clip B in 2-clip transition modes)
  maskPos: number; // 0..1 linear mask sweep position (0 = corner start, 1 = opposite corner full reveal)
}

export interface KeyframeFxConfig {
  presetId: KeyframeFxPresetId;
  aspect: KeyframeAspect;
  duration: number; // total clip duration in seconds (default 6s)
  easing: KeyframeEasing;
  bgMode: KeyframeBgMode;
  bgColor: string;
  // Smooth Zoom parameters
  zoomPeak: number; // 1.1..2.4
  zoomFocusX: number; // 0.15..0.85
  zoomFocusY: number; // 0.15..0.85
  // Fade In / Out parameters
  fadeInSec: number;
  fadeOutSec: number;
  // Overlay Clip B parameters (Seamless, Mask, Ghost)
  overlayStartTime: number; // when Clip B starts on timeline (e.g. 1.5s)
  overlayTrimStart: number; // crop Clip B from start in seconds (default 1.5s for Mask Transition!)
  // Linear Mask parameters
  maskAngle: number; // degrees, e.g. -45 (top-left corner to bottom-right corner)
  maskFeather: number; // 0..1 softness
  showMaskGuide: boolean;
  // Ghost Transition parameters
  ghostPulses: number; // number of flicker cycles (3..10)
  ghostDrift: number; // subtle double-exposure zoom shift (0..0.15)
  // Editable Keyframe List (sorted by time)
  keyframes: KeyframePoint[];
}

export interface KeyframeFxPresetMeta {
  id: KeyframeFxPresetId;
  number: string;
  titleEn: string;
  titleSub: string;
  usesTwoClips: boolean;
  accent: string;
  summary: string;
}

export const KEYFRAME_FX_PRESETS: KeyframeFxPresetMeta[] = [
  {
    id: 'smooth-zoom',
    number: '01',
    titleEn: 'Smooth Zoom In / Out',
    titleSub: 'स्मूथ ज़ूम इन ज़ूम आउट',
    usesTwoClips: false,
    accent: '#3B82F6',
    summary: 'Keyframe at 1s → smooth zoom in → hold → 2 keyframes before end to zoom back out.',
  },
  {
    id: 'fade-in-out',
    number: '02',
    titleEn: 'Fade In / Fade Out',
    titleSub: 'फ़ेड इन फ़ेड आउट',
    usesTwoClips: false,
    accent: '#06B6D4',
    summary: 'Opacity 0% at start → 100% at 1s → holds full → smoothly fades back to 0% at end.',
  },
  {
    id: 'seamless-transition',
    number: '03',
    titleEn: 'Smooth Seamless Transition',
    titleSub: 'स्मूथ सीमलेस ट्रांज़िशन',
    usesTwoClips: true,
    accent: '#10B981',
    summary: 'Overlay Clip 2 over Main Clip 1 with opacity ramping smoothly from 0% to 100%.',
  },
  {
    id: 'mask-transition',
    number: '04',
    titleEn: 'Linear Mask Transition',
    titleSub: 'मास्क ट्रांज़िशन इफ़ेक्ट',
    usesTwoClips: true,
    accent: '#F59E0B',
    summary: 'Crops Overlay Clip 1.5s from start, sweeps a soft feathered Linear Mask corner-to-corner.',
  },
  {
    id: 'ghost-transition',
    number: '05',
    titleEn: 'Ghost Flicker Transition',
    titleSub: 'घोस्ट ट्रांज़िशन इफ़ेक्ट',
    usesTwoClips: true,
    accent: '#A855F7',
    summary: 'Rapid alternating opacity keyframes (100% → 0% → 100%) on the top clip with ghost drift.',
  },
];

let kfCounter = 1;
export function makeKeyframeId(): string {
  kfCounter += 1;
  return `kf_${kfCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export function generatePresetKeyframes(
  presetId: KeyframeFxPresetId,
  duration: number,
  opts?: {
    zoomPeak?: number;
    fadeInSec?: number;
    fadeOutSec?: number;
    overlayStartTime?: number;
    ghostPulses?: number;
  }
): KeyframePoint[] {
  const d = Math.max(2.5, duration);
  const zoomPeak = opts?.zoomPeak ?? 1.48;
  const fadeIn = Math.min(d * 0.4, opts?.fadeInSec ?? 1.0);
  const fadeOut = Math.min(d * 0.4, opts?.fadeOutSec ?? 1.0);
  const ovStart = Math.min(d * 0.65, opts?.overlayStartTime ?? 1.5);
  const ghostPulses = Math.max(2, Math.min(12, Math.round(opts?.ghostPulses ?? 6)));

  if (presetId === 'smooth-zoom') {
    const k1 = Math.min(1.0, d * 0.18);
    const k2 = Math.min(k1 + 1.0, d * 0.38);
    const k3 = Math.max(k2 + 0.4, d - 2.0);
    const k4 = Math.max(k3 + 0.4, d - 0.8);
    return [
      { id: makeKeyframeId(), time: Number(k1.toFixed(2)), zoom: 1.0, opacity: 1, maskPos: 1 },
      { id: makeKeyframeId(), time: Number(k2.toFixed(2)), zoom: zoomPeak, opacity: 1, maskPos: 1 },
      { id: makeKeyframeId(), time: Number(k3.toFixed(2)), zoom: zoomPeak, opacity: 1, maskPos: 1 },
      { id: makeKeyframeId(), time: Number(k4.toFixed(2)), zoom: 1.0, opacity: 1, maskPos: 1 },
    ];
  }

  if (presetId === 'fade-in-out') {
    return [
      { id: makeKeyframeId(), time: 0, zoom: 1.0, opacity: 0, maskPos: 1 },
      { id: makeKeyframeId(), time: Number(fadeIn.toFixed(2)), zoom: 1.0, opacity: 1, maskPos: 1 },
      { id: makeKeyframeId(), time: Number(Math.max(fadeIn + 0.2, d - fadeOut).toFixed(2)), zoom: 1.0, opacity: 1, maskPos: 1 },
      { id: makeKeyframeId(), time: Number(d.toFixed(2)), zoom: 1.0, opacity: 0, maskPos: 1 },
    ];
  }

  if (presetId === 'seamless-transition') {
    return [
      { id: makeKeyframeId(), time: Number(ovStart.toFixed(2)), zoom: 1.0, opacity: 0, maskPos: 1 },
      { id: makeKeyframeId(), time: Number(Math.min(d, ovStart + 2.4).toFixed(2)), zoom: 1.0, opacity: 1, maskPos: 1 },
    ];
  }

  if (presetId === 'mask-transition') {
    return [
      { id: makeKeyframeId(), time: Number(ovStart.toFixed(2)), zoom: 1.0, opacity: 1, maskPos: 0 },
      { id: makeKeyframeId(), time: Number(Math.min(d, ovStart + 2.6).toFixed(2)), zoom: 1.0, opacity: 1, maskPos: 1 },
    ];
  }

  // ghost-transition: rapid alternating 100% / 0% opacity keyframes ending at 100%
  const startT = Math.min(d * 0.35, ovStart);
  const endT = Math.min(d - 0.3, startT + 2.6);
  const totalSteps = ghostPulses * 2;
  const pts: KeyframePoint[] = [];
  for (let i = 0; i <= totalSteps; i++) {
    const t = startT + ((endT - startT) * i) / totalSteps;
    // Start 0 -> 1 -> 0 -> 1 ... ending on 1 (full clip B)
    const op = i === totalSteps ? 1 : i % 2 === 0 ? 0 : 1;
    pts.push({
      id: makeKeyframeId(),
      time: Number(t.toFixed(2)),
      zoom: 1.0,
      opacity: op,
      maskPos: 1,
    });
  }
  return pts;
}

export function createDefaultKeyframeFxConfig(
  presetId: KeyframeFxPresetId = 'smooth-zoom',
  aspect: KeyframeAspect = '16:9'
): KeyframeFxConfig {
  const duration = 6.0;
  const overlayStartTime = presetId === 'mask-transition' ? 1.5 : 1.2;
  const overlayTrimStart = presetId === 'mask-transition' ? 1.5 : 0;

  return {
    presetId,
    aspect,
    duration,
    easing: 'smooth',
    bgMode: 'black',
    bgColor: '#0B1120',
    zoomPeak: 1.48,
    zoomFocusX: 0.5,
    zoomFocusY: 0.5,
    fadeInSec: 1.0,
    fadeOutSec: 1.0,
    overlayStartTime,
    overlayTrimStart,
    maskAngle: -45,
    maskFeather: 0.32,
    showMaskGuide: true,
    ghostPulses: 5,
    ghostDrift: 0.045,
    keyframes: generatePresetKeyframes(presetId, duration, {
      zoomPeak: 1.48,
      fadeInSec: 1.0,
      fadeOutSec: 1.0,
      overlayStartTime,
      ghostPulses: 5,
    }),
  };
}
