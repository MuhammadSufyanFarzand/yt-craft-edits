export type DocAspect = '16:9' | '9:16';

export type DocMarkStyle =
  | 'highlight'
  | 'underline'
  | 'double-underline'
  | 'box'
  | 'circle';

export type DocTravelMode = 'direct-glide' | 'pull-out-dip';

export type DocBackdropStyle =
  | 'dark-desk'
  | 'editorial-slate'
  | 'warm-paper'
  | 'transparent';

export type DocSampleId = 'vintage-gazette' | 'financial-report';

export interface DocHighlightColor {
  id: string;
  nameEn: string;
  nameUr: string;
  hex: string;
}

export const DOC_HIGHLIGHT_COLORS: DocHighlightColor[] = [
  { id: 'yellow', nameEn: 'Marker Yellow', nameUr: 'پیلا ہائی لائٹر', hex: '#FACC15' },
  { id: 'red', nameEn: 'Crimson Red', nameUr: 'سرخ پن', hex: '#EF4444' },
  { id: 'cyan', nameEn: 'Sky Cyan', nameUr: 'آسمانی نیلا', hex: '#38BDF8' },
  { id: 'green', nameEn: 'Mint Green', nameUr: 'سبز مارکر', hex: '#4ADE80' },
  { id: 'orange', nameEn: 'Amber Orange', nameUr: 'نارنجی', hex: '#FB923C' },
  { id: 'pink', nameEn: 'Hot Pink', nameUr: 'گلابی', hex: '#F472B6' },
  { id: 'violet', nameEn: 'Electric Violet', nameUr: 'بنفشی', hex: '#A78BFA' },
];

export interface DocHighlightMark {
  id: string;
  /** Normalized bounding coordinates relative to the document image (0..1) */
  x: number;
  y: number;
  w: number;
  h: number;
  style: DocMarkStyle;
  color: string;
  /** Marker opacity (0.25..0.95) */
  opacity: number;
  /** Stroke thickness multiplier (0.6..2.2) */
  thickness: number;
  /** Optional label for the sequence list */
  label: string;
  /** Optional custom zoom override (null = auto-fit from mark width) */
  customZoom: number | null;
  /** Seconds camera holds on this highlight after drawing finishes */
  holdSec: number;
}

export interface DocHighlightConfig {
  aspect: DocAspect;
  sampleId: DocSampleId;
  backdrop: DocBackdropStyle;
  /** Currently selected drawing defaults for newly drawn marks */
  activeToolStyle: DocMarkStyle;
  activeColor: string;
  /** When true, each newly drawn highlight automatically picks the next distinct color */
  autoCycleColors: boolean;
  /** Camera travel behavior between highlights */
  travelMode: DocTravelMode;
  /** Global zoom scale multiplier (0.7..1.6) */
  zoomIntensity: number;
  /** Seconds for smooth camera glide from one highlight to the next */
  glideSec: number;
  /** Seconds for the highlight / underline sweep animation */
  drawSec: number;
  /** Opening full-page establishing shot duration */
  introHoldSec: number;
  /** Pull back to full page at the end */
  outroPullOut: boolean;
  /** Seconds to show full page at the end when outroPullOut is true */
  outroHoldSec: number;
  /** Dim the surrounding newspaper slightly while zoomed on active highlight (0..0.65) */
  spotlightDim: number;
  /** Keep previously drawn highlights visible on the page as camera moves onward */
  keepPreviousMarks: boolean;
  /** Subtle documentary perspective tilt while gliding between lines */
  subtleTilt: boolean;
  /** Paper texture drop shadow & soft cinematic vignette */
  paperShadow: boolean;
  /** Ordered sequence of highlights/underlines — camera zooms strictly in this order! */
  marks: DocHighlightMark[];
}

export interface DocTimelineSegment {
  index: number;
  markId: string;
  glideStart: number;
  arriveTime: number;
  drawEndTime: number;
  holdEndTime: number;
}

export interface DocTimelinePlan {
  introEnd: number;
  segments: DocTimelineSegment[];
  outroStart: number;
  totalDuration: number;
}

export function computeDocTimeline(config: DocHighlightConfig): DocTimelinePlan {
  const introEnd = Math.max(0, config.introHoldSec);
  const glide = Math.max(0.25, config.glideSec);
  const draw = Math.max(0.15, config.drawSec);
  const segments: DocTimelineSegment[] = [];

  let cursor = introEnd;
  for (let i = 0; i < config.marks.length; i++) {
    const mark = config.marks[i];
    const hold = Math.max(0.3, mark.holdSec);
    const glideStart = cursor;
    const arriveTime = glideStart + glide;
    const drawEndTime = arriveTime + draw;
    const holdEndTime = drawEndTime + hold;
    segments.push({
      index: i,
      markId: mark.id,
      glideStart,
      arriveTime,
      drawEndTime,
      holdEndTime,
    });
    cursor = holdEndTime;
  }

  const outroStart = cursor;
  const outroLen =
    config.marks.length > 0 && config.outroPullOut
      ? glide + Math.max(0.5, config.outroHoldSec)
      : 0.4;
  const totalDuration = Math.max(2.5, Number((outroStart + outroLen).toFixed(2)));

  return { introEnd, segments, outroStart, totalDuration };
}

export function getNextDistinctHighlightColor(existingMarks: DocHighlightMark[]): string {
  const idx = existingMarks.length % DOC_HIGHLIGHT_COLORS.length;
  return DOC_HIGHLIGHT_COLORS[idx].hex;
}

/**
 * Default pre-marked sequence on the built-in newspaper sample:
 * #1 Line 1 (Yellow highlight), #2 Mid paragraph key fact (Crimson underline), #3 Line 10 bottom revelation (Cyan highlight)
 * Demonstrates the exact Line 1 -> Line 10 sequential smooth zoom immediately!
 */
export function createSampleMarks(sampleId: DocSampleId): DocHighlightMark[] {
  if (sampleId === 'financial-report') {
    return [
      {
        id: 'dm-1',
        x: 0.09,
        y: 0.228,
        w: 0.56,
        h: 0.044,
        style: 'highlight',
        color: '#FACC15',
        opacity: 0.52,
        thickness: 1.0,
        label: 'Line 1 · Record Surge',
        customZoom: null,
        holdSec: 1.2,
      },
      {
        id: 'dm-2',
        x: 0.09,
        y: 0.515,
        w: 0.43,
        h: 0.036,
        style: 'underline',
        color: '#EF4444',
        opacity: 0.92,
        thickness: 1.15,
        label: 'Line 6 · Key Metric',
        customZoom: null,
        holdSec: 1.2,
      },
      {
        id: 'dm-3',
        x: 0.09,
        y: 0.768,
        w: 0.58,
        h: 0.042,
        style: 'highlight',
        color: '#38BDF8',
        opacity: 0.5,
        thickness: 1.0,
        label: 'Line 10 · Final Forecast',
        customZoom: null,
        holdSec: 1.4,
      },
    ];
  }

  return [
    {
      id: 'dm-1',
      x: 0.075,
      y: 0.305,
      w: 0.42,
      h: 0.035,
      style: 'highlight',
      color: '#FACC15',
      opacity: 0.54,
      thickness: 1.0,
      label: 'Line 1 · Opening Fact',
      customZoom: null,
      holdSec: 1.2,
    },
    {
      id: 'dm-2',
      x: 0.075,
      y: 0.585,
      w: 0.42,
      h: 0.034,
      style: 'underline',
      color: '#EF4444',
      opacity: 0.94,
      thickness: 1.15,
      label: 'Line 7 · Crucial Detail',
      customZoom: null,
      holdSec: 1.2,
    },
    {
      id: 'dm-3',
      x: 0.535,
      y: 0.715,
      w: 0.39,
      h: 0.036,
      style: 'highlight',
      color: '#38BDF8',
      opacity: 0.52,
      thickness: 1.0,
      label: 'Line 10 · Turning Point',
      customZoom: null,
      holdSec: 1.4,
    },
  ];
}

export function createDefaultDocHighlightConfig(
  aspect: DocAspect = '16:9'
): DocHighlightConfig {
  return {
    aspect,
    sampleId: 'vintage-gazette',
    backdrop: 'dark-desk',
    activeToolStyle: 'highlight',
    activeColor: DOC_HIGHLIGHT_COLORS[3].hex, // Next color after Yellow, Red, Cyan
    autoCycleColors: true,
    travelMode: 'direct-glide',
    zoomIntensity: 1.0,
    glideSec: 1.05,
    drawSec: 0.6,
    introHoldSec: 0.65,
    outroPullOut: true,
    outroHoldSec: 1.1,
    spotlightDim: 0.24,
    keepPreviousMarks: true,
    subtleTilt: true,
    paperShadow: true,
    marks: createSampleMarks('vintage-gazette'),
  };
}
