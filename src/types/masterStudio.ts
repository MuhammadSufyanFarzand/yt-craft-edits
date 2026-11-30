import { BRollItem, BRollProjectConfig } from './broll';
import { BuildingStudioConfig } from './buildingStudio';
import { CalendarConfig } from './calendar';
import { ChartConfig } from './charts';
import { FlowArrowLink, FlowFrameNode, FlowProjectConfig, FlowTextLayer } from './flow';
import { FrameTextLayer, FramesProjectConfig, OverlayFrameItem } from './frames';
import { MapNetworkConfig } from './mapnetwork';
import { MotionIconConfig } from './motionicons';
import { ObjectRevealConfig } from './objectReveal';
import { KeyframeFxConfig } from './keyframeFx';
import { SliceRiseConfig } from './slicerise';
import { Text3DLayer } from './text3d';
import { TextMaskConfig } from './textMask';
import { ReviewCommentsConfig } from './reviewComments';
import { DocHighlightConfig } from './docHighlight';
import { BwConverterConfig } from './bwConverter';
import type { FrameLoadedMedia } from '../lib/framesEngine';
import type { IsolatedSceneLayers } from '../lib/sliceriseEngine';
import type { ObjectRevealMediaElement } from '../lib/objectRevealEngine';
import type { KeyframeMediaSource } from '../lib/keyframeFxEngine';
import type { TextMaskMediaSource } from '../lib/textMaskEngine';
import type { ReviewBgMediaSource } from '../lib/reviewCommentsEngine';
import type { BwMediaSource } from '../lib/bwConverterEngine';

export type MasterAspect = '16:9' | '9:16';

export type MasterBgMode = 'dark' | 'light' | 'solid' | 'gradient' | 'transparent';

export type LinkedToolId =
  | 'bw-converter'
  | 'doc-highlight'
  | 'review-comments'
  | 'audio-ducking'
  | 'text-mask'
  | 'building-studio'
  | 'keyframe-fx'
  | 'object-reveal'
  | 'motion-icons'
  | 'animated-calendar'
  | 'animated-charts'
  | 'map-network'
  | 'text-3d'
  | 'flow-diagram'
  | 'screen-frames'
  | 'slice-rise'
  | 'broll-animator'
  | 'bg-remover';

export type MasterClipToolId = LinkedToolId | 'media-image' | 'media-video' | 'quick-text';

export interface MasterBaseVideo {
  id: string;
  name: string;
  url: string;
  videoEl: HTMLVideoElement;
  naturalDuration: number;
  startTime: number;
  duration: number;
  trimStart: number;
  volume: number; // 0..1.5
  muted: boolean;
  fit: 'cover' | 'contain';
  opacity: number; // 0..1
  playbackRate: number; // 0.5..2
}

export interface MasterAudioClip {
  id: string;
  name: string;
  url: string;
  audioEl: HTMLAudioElement;
  naturalDuration: number;
  startTime: number;
  duration: number;
  trimStart: number;
  volume: number; // 0..1.5
  muted: boolean;
  loop: boolean;
  waveform: number[];
  /** Optional audio role tag for Audio Ducking imports (Original Voice vs Ducked Music vs Combined Mix) */
  role?: 'voice' | 'music' | 'mixed';
}

export type MasterOverlayPayload =
  | {
      kind: 'bw-converter';
      config: BwConverterConfig;
      media?: BwMediaSource;
    }
  | {
      kind: 'doc-highlight';
      config: DocHighlightConfig;
      image?: HTMLImageElement | null;
    }
  | {
      kind: 'review-comments';
      config: ReviewCommentsConfig;
      media?: ReviewBgMediaSource;
    }
  | {
      kind: 'text-mask';
      config: TextMaskConfig;
      media?: TextMaskMediaSource;
    }
  | {
      kind: 'building-studio';
      config: BuildingStudioConfig;
      logoImage?: HTMLImageElement | null;
      bgImage?: HTMLImageElement | null;
    }
  | {
      kind: 'keyframe-fx';
      config: KeyframeFxConfig;
      mainMedia?: KeyframeMediaSource;
      overlayMedia?: KeyframeMediaSource;
    }
  | {
      kind: 'object-reveal';
      config: ObjectRevealConfig;
      primaryMedia?: ObjectRevealMediaElement;
      secondaryMedia?: ObjectRevealMediaElement;
      bgImage?: HTMLImageElement | null;
    }
  | {
      kind: 'motion-icons';
      config: MotionIconConfig;
      bgImage?: HTMLImageElement | null;
    }
  | {
      kind: 'animated-calendar';
      config: CalendarConfig;
      bgImage?: HTMLImageElement | null;
    }
  | {
      kind: 'animated-charts';
      config: ChartConfig;
      seriesImages: Map<string, HTMLImageElement>;
      bgImage?: HTMLImageElement | null;
    }
  | {
      kind: 'map-network';
      config: MapNetworkConfig;
      customMapImage?: HTMLImageElement | null;
      markerImages: Map<string, HTMLImageElement>;
    }
  | {
      kind: 'text-3d';
      layers: Text3DLayer[];
      duration: number;
      media?: HTMLImageElement | HTMLVideoElement | null;
    }
  | {
      kind: 'flow-diagram';
      frames: FlowFrameNode[];
      arrows: FlowArrowLink[];
      texts: FlowTextLayer[];
      config: FlowProjectConfig;
      imageCache: Map<string, HTMLImageElement>;
    }
  | {
      kind: 'screen-frames';
      frames: OverlayFrameItem[];
      texts: FrameTextLayer[];
      config: FramesProjectConfig;
      mediaMap: Map<string, FrameLoadedMedia>;
    }
  | {
      kind: 'slice-rise';
      config: SliceRiseConfig;
      sourceImg: HTMLImageElement | HTMLCanvasElement;
      bgImage?: HTMLImageElement | null;
      isolatedLayers?: IsolatedSceneLayers | null;
    }
  | {
      kind: 'broll-animator';
      img: HTMLImageElement;
      items: BRollItem[];
      config: BRollProjectConfig;
      regionImages?: Map<string, HTMLImageElement>;
    }
  | {
      kind: 'image';
      img: HTMLImageElement;
      url: string;
      fromBgRemover?: boolean;
    }
  | {
      kind: 'video';
      videoEl: HTMLVideoElement;
      url: string;
      trimStart: number;
      naturalDuration: number;
      muted: boolean;
      volume: number;
    }
  | {
      kind: 'quick-text';
      text: string;
      color: string;
      bgColor: string;
      showBg: boolean;
      fontSize: number;
      bold: boolean;
    };

export interface MasterOverlayClip {
  id: string;
  name: string;
  toolId: MasterClipToolId;
  trackIndex: number; // 0 = lowest overlay track, higher = above
  startTime: number;
  duration: number;
  x: number; // 0..1 normalized center X
  y: number; // 0..1 normalized center Y
  scale: number; // 0.15..1.8
  rotation: number; // -180..180 deg
  opacity: number; // 0..1
  transparentBg: boolean;
  fadeIn: number; // 0..2s
  fadeOut: number; // 0..2s
  roundedCorners: number; // 0..48px
  visible: boolean;
  payload: MasterOverlayPayload;
}

export interface MasterClipDraft {
  name: string;
  toolId: MasterClipToolId;
  duration: number;
  defaultTransparentBg?: boolean;
  defaultScale?: number;
  defaultX?: number;
  defaultY?: number;
  payload: MasterOverlayPayload;
}

export interface MasterProjectState {
  aspect: MasterAspect;
  duration: number;
  bgMode: MasterBgMode;
  bgColor: string;
  baseVideos: MasterBaseVideo[];
  audioClips: MasterAudioClip[];
  overlayClips: MasterOverlayClip[];
}

export interface LinkedToolMeta {
  id: LinkedToolId;
  nameEn: string;
  nameUr: string;
  shortEn: string;
  shortUr: string;
  badgeColor: string;
  supportsTransparentBg: boolean;
}

export const LINKED_TOOLS_META: LinkedToolMeta[] = [
  {
    id: 'bw-converter',
    nameEn: 'Black, White & Gray',
    nameUr: 'بلیک، وائٹ اور گرے',
    shortEn: 'B&W Convert',
    shortUr: 'بلیک اینڈ وائٹ',
    badgeColor: '#52525B',
    supportsTransparentBg: false,
  },
  {
    id: 'doc-highlight',
    nameEn: 'Highlight & Zoom Sequence',
    nameUr: 'ہائی لائٹ و زوم سیکوینس',
    shortEn: 'Highlight Zoom',
    shortUr: 'ہائی لائٹ زوم',
    badgeColor: '#EAB308',
    supportsTransparentBg: true,
  },
  {
    id: 'review-comments',
    nameEn: 'Review Comments Feed',
    nameUr: 'ریویو کمنٹس موشن',
    shortEn: 'Reviews Feed',
    shortUr: 'ریویو کمنٹس',
    badgeColor: '#2563EB',
    supportsTransparentBg: true,
  },
  {
    id: 'audio-ducking',
    nameEn: 'Auto Audio Ducking',
    nameUr: 'آٹو آڈیو ڈکنگ',
    shortEn: 'Audio Duck',
    shortUr: 'آڈیو ڈکنگ',
    badgeColor: '#059669',
    supportsTransparentBg: false,
  },
  {
    id: 'text-mask',
    nameEn: 'Text Zoom Reveal',
    nameUr: 'ٹیکسٹ زوم ریویل',
    shortEn: 'Text Zoom',
    shortUr: 'ٹیکسٹ زوم',
    badgeColor: '#3B82F6',
    supportsTransparentBg: true,
  },
  {
    id: 'building-studio',
    nameEn: 'Editable Buildings',
    nameUr: 'ایڈیٹیبل بلڈنگز',
    shortEn: 'Building',
    shortUr: 'بلڈنگ',
    badgeColor: '#F59E0B',
    supportsTransparentBg: true,
  },
  {
    id: 'keyframe-fx',
    nameEn: 'Keyframe Transitions & FX',
    nameUr: 'کی فریم ٹرانزیشنز و FX',
    shortEn: 'Keyframe FX',
    shortUr: 'کی فریم FX',
    badgeColor: '#F59E0B',
    supportsTransparentBg: true,
  },
  {
    id: 'object-reveal',
    nameEn: 'Opening Objects',
    nameUr: 'اوپننگ آبجیکٹس',
    shortEn: 'Open Object',
    shortUr: 'اوپننگ آبجیکٹ',
    badgeColor: '#6366F1',
    supportsTransparentBg: true,
  },
  {
    id: 'motion-icons',
    nameEn: '3D Motion Icons',
    nameUr: '3D موشن آئیکنز',
    shortEn: '3D Icon',
    shortUr: '3D آئیکن',
    badgeColor: '#2563EB',
    supportsTransparentBg: true,
  },
  {
    id: 'animated-calendar',
    nameEn: '120+ Calendars',
    nameUr: '120+ کیلنڈرز',
    shortEn: 'Calendar',
    shortUr: 'کیلنڈر',
    badgeColor: '#0EA5E9',
    supportsTransparentBg: true,
  },
  {
    id: 'animated-charts',
    nameEn: 'Animated Graphs',
    nameUr: 'اینیمیٹڈ گرافز',
    shortEn: 'Graph',
    shortUr: 'گراف',
    badgeColor: '#10B981',
    supportsTransparentBg: true,
  },
  {
    id: 'map-network',
    nameEn: 'Map Network',
    nameUr: 'میپ نیٹ ورک',
    shortEn: 'Map B-Roll',
    shortUr: 'میپ بی رول',
    badgeColor: '#F59E0B',
    supportsTransparentBg: false,
  },
  {
    id: 'text-3d',
    nameEn: '3D Road Text',
    nameUr: '3D روڈ ٹیکسٹ',
    shortEn: '3D Text',
    shortUr: '3D ٹیکسٹ',
    badgeColor: '#8B5CF6',
    supportsTransparentBg: true,
  },
  {
    id: 'flow-diagram',
    nameEn: 'Diagram B-Roll',
    nameUr: 'ڈایاگرام بی رول',
    shortEn: 'Diagram',
    shortUr: 'ڈایاگرام',
    badgeColor: '#EC4899',
    supportsTransparentBg: true,
  },
  {
    id: 'screen-frames',
    nameEn: 'Screen Frames',
    nameUr: 'اسکرین فریمز',
    shortEn: 'Frames',
    shortUr: 'فریمز',
    badgeColor: '#06B6D4',
    supportsTransparentBg: true,
  },
  {
    id: 'slice-rise',
    nameEn: 'Building Slice',
    nameUr: 'بلڈنگ سلائس',
    shortEn: 'Slice-Rise',
    shortUr: 'سلائس رائز',
    badgeColor: '#EA580C',
    supportsTransparentBg: true,
  },
  {
    id: 'broll-animator',
    nameEn: 'B-Roll Blotches',
    nameUr: 'دھبے بی رول',
    shortEn: 'Blotch',
    shortUr: 'دھبے بی رول',
    badgeColor: '#E11D48',
    supportsTransparentBg: false,
  },
  {
    id: 'bg-remover',
    nameEn: 'BG Remover Cutout',
    nameUr: 'بیک گراؤنڈ ریمور',
    shortEn: 'Cutout PNG',
    shortUr: 'کَٹ آؤٹ PNG',
    badgeColor: '#14B8A6',
    supportsTransparentBg: true,
  },
];

export function getClipAccentColor(toolId: MasterClipToolId): string {
  const found = LINKED_TOOLS_META.find((t) => t.id === toolId);
  if (found) return found.badgeColor;
  if (toolId === 'media-image') return '#0D9488';
  if (toolId === 'media-video') return '#4F46E5';
  return '#334155';
}

export function clipSupportsTransparentToggle(payload: MasterOverlayPayload): boolean {
  return (
    payload.kind === 'doc-highlight' ||
    payload.kind === 'review-comments' ||
    payload.kind === 'text-mask' ||
    payload.kind === 'building-studio' ||
    payload.kind === 'keyframe-fx' ||
    payload.kind === 'object-reveal' ||
    payload.kind === 'motion-icons' ||
    payload.kind === 'animated-calendar' ||
    payload.kind === 'animated-charts' ||
    payload.kind === 'text-3d' ||
    payload.kind === 'flow-diagram' ||
    payload.kind === 'screen-frames' ||
    payload.kind === 'slice-rise'
  );
}

export function createInitialMasterProject(): MasterProjectState {
  return {
    aspect: '16:9',
    duration: 15,
    bgMode: 'dark',
    bgColor: '#0B1120',
    baseVideos: [],
    audioClips: [],
    overlayClips: [],
  };
}
