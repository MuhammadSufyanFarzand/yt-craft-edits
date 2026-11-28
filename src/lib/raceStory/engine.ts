import {
  ActiveEventState,
  createDefaultEntityConfig,
  EntityFrameState,
  makeRowId,
  RaceEntityConfig,
  RaceFontChoice,
  RaceParticle,
  RaceRankArrow,
  RaceReaction,
  RaceRenderState,
  RaceStoryRow,
  RaceStorySettings,
  RaceTemplateId,
  RaceValidationError,
  StickmanPose,
} from '../../types/raceStory';
import { drawCrown, drawHostCorner, drawStickman } from './stickman';
import { getThemePalette, RACE_TEMPLATE_REGISTRY } from './templates';

export interface TimelineEventStop {
  year: number;
  entityName: string;
  title: string;
  note: string;
  reaction: RaceReaction;
  startTime: number;
  endTime: number;
}

export interface CompiledRaceTimeline {
  years: number[];
  entityNames: string[];
  valuesByYear: Record<number, Record<string, number>>; // holds previous value for missing years
  presentByYear: Record<number, Record<string, boolean>>; // true once debuted
  eliminatedAtYear: Record<string, number | null>;
  reactionsByYear: Record<number, Record<string, RaceReaction>>;
  events: TimelineEventStop[];
  introDuration: number;
  raceDuration: number;
  outroDuration: number;
  totalDuration: number;
  /** Maps any video timestamp `t` (in seconds) to fractional year index & active event */
  yearSegments: {
    startTime: number;
    endTime: number;
    fromYearIdx: number;
    toYearIdx: number;
    type: 'move' | 'event';
    eventStop?: TimelineEventStop;
  }[];
}

export function getFontPair(font: RaceFontChoice): { body: string; display: string } {
  switch (font) {
    case 'oswald':
      return {
        body: '"Plus Jakarta Sans", sans-serif',
        display: '"Oswald", "Plus Jakarta Sans", sans-serif',
      };
    case 'playfair':
      return {
        body: '"Plus Jakarta Sans", sans-serif',
        display: '"Playfair Display", Georgia, serif',
      };
    case 'mono':
      return {
        body: '"JetBrains Mono", monospace',
        display: '"JetBrains Mono", monospace',
      };
    case 'jakarta':
    default:
      return {
        body: '"Plus Jakarta Sans", sans-serif',
        display: '"Plus Jakarta Sans", sans-serif',
      };
  }
}

export function validateRaceRows(rows: RaceStoryRow[]): RaceValidationError[] {
  const errors: RaceValidationError[] = [];
  if (rows.length === 0) {
    errors.push({
      rowIndex: 0,
      field: 'global',
      message: 'Add at least 2 rows across 2 years to run the animation.',
    });
    return errors;
  }

  const uniqueYears = new Set<number>();
  const uniqueEntities = new Set<string>();

  rows.forEach((row, idx) => {
    const rNum = idx + 1;
    const yr = Number(row.year.trim());
    if (!row.year.trim() || Number.isNaN(yr)) {
      errors.push({ rowIndex: rNum, field: 'year', message: `Row ${rNum}: Missing or invalid year.` });
    } else {
      uniqueYears.add(yr);
    }

    const ent = row.entity.trim();
    if (!ent) {
      errors.push({ rowIndex: rNum, field: 'entity', message: `Row ${rNum}: Entity name is empty.` });
    } else {
      uniqueEntities.add(ent);
    }

    const val = Number(row.value.trim());
    if (!row.value.trim() || Number.isNaN(val)) {
      errors.push({ rowIndex: rNum, field: 'value', message: `Row ${rNum}: Value must be a number.` });
    }

    if (row.eventNote.trim()) {
      const words = row.eventNote.trim().split(/\s+/);
      if (words.length > 6) {
        errors.push({
          rowIndex: rNum,
          field: 'eventNote',
          message: `Row ${rNum}: Event Note should be max 6 words (${words.length} used).`,
        });
      }
    }
  });

  if (uniqueYears.size < 2) {
    errors.push({
      rowIndex: 0,
      field: 'global',
      message: 'Include at least 2 different years so the timeline can animate.',
    });
  }

  if (uniqueEntities.size > 10) {
    errors.push({
      rowIndex: 0,
      field: 'global',
      message: `Up to 10 entities are supported (${uniqueEntities.size} detected; first 10 will render).`,
    });
  }

  return errors;
}

/**
 * Compiles rows into a clean, edge-case-safe timeline:
 * - Late-entering entities debut smoothly on their first year
 * - Missing years automatically hold the entity's previous value
 * - Zero values or eliminated flags trigger GAME OVER
 * - Event Titles insert 3-5s cinematic freeze-zoom pauses
 */
export function compileRaceTimeline(
  rows: RaceStoryRow[],
  settings: RaceStorySettings
): CompiledRaceTimeline {
  const validRows = rows.filter(
    (r) =>
      r.year.trim() !== '' &&
      !Number.isNaN(Number(r.year)) &&
      r.entity.trim() !== '' &&
      r.value.trim() !== '' &&
      !Number.isNaN(Number(r.value))
  );

  const yearsSet = new Set<number>();
  const entitiesOrder: string[] = [];

  for (const row of validRows) {
    yearsSet.add(Number(row.year));
    const name = row.entity.trim();
    if (!entitiesOrder.includes(name) && entitiesOrder.length < 10) {
      entitiesOrder.push(name);
    }
  }

  const years = Array.from(yearsSet).sort((a, b) => a - b);
  if (years.length === 0) {
    years.push(2000, 2001);
  } else if (years.length === 1) {
    years.push(years[0] + 1);
  }

  const valuesByYear: Record<number, Record<string, number>> = {};
  const presentByYear: Record<number, Record<string, boolean>> = {};
  const reactionsByYear: Record<number, Record<string, RaceReaction>> = {};
  const eliminatedAtYear: Record<string, number | null> = {};
  const rawEventsByYear: Record<
    number,
    { entityName: string; title: string; note: string; reaction: RaceReaction }[]
  > = {};

  entitiesOrder.forEach((n) => {
    eliminatedAtYear[n] = null;
  });

  // Index explicit rows per year
  const explicit: Record<number, Record<string, RaceStoryRow>> = {};
  for (const row of validRows) {
    const y = Number(row.year);
    const n = row.entity.trim();
    if (!entitiesOrder.includes(n)) continue;
    if (!explicit[y]) explicit[y] = {};
    explicit[y][n] = row;

    if (row.eventTitle.trim()) {
      if (!rawEventsByYear[y]) rawEventsByYear[y] = [];
      rawEventsByYear[y].push({
        entityName: n,
        title: row.eventTitle.trim(),
        note: row.eventNote.trim().split(/\s+/).slice(0, 6).join(' '),
        reaction: row.reaction || 'shocked',
      });
    }
  }

  // Forward-fill missing years (hold previous value) & track debut / elimination
  const lastVal: Record<string, number> = {};
  const hasDebuted: Record<string, boolean> = {};

  for (const y of years) {
    valuesByYear[y] = {};
    presentByYear[y] = {};
    reactionsByYear[y] = {};

    for (const n of entitiesOrder) {
      const cell = explicit[y]?.[n];
      if (cell) {
        const num = Number(cell.value);
        hasDebuted[n] = true;
        lastVal[n] = Math.max(0, num);
        valuesByYear[y][n] = lastVal[n];
        presentByYear[y][n] = true;
        reactionsByYear[y][n] = cell.reaction;
        if ((cell.eliminated || num <= 0) && eliminatedAtYear[n] === null) {
          eliminatedAtYear[n] = y;
        }
      } else if (hasDebuted[n]) {
        // Hold previous value on missing year
        valuesByYear[y][n] = lastVal[n];
        presentByYear[y][n] = true;
        reactionsByYear[y][n] = '';
      } else {
        valuesByYear[y][n] = 0;
        presentByYear[y][n] = false;
        reactionsByYear[y][n] = '';
      }
    }
  }

  // Build exact playback timeline segments (Intro -> Year moves + Event pauses -> Outro)
  const introDuration = 2.2;
  const outroDuration = 4.0;
  const secPerStep = Math.max(0.5, settings.secondsPerYear);
  const pauseSec = Math.max(2.5, Math.min(5.0, settings.eventPauseSec));

  const yearSegments: CompiledRaceTimeline['yearSegments'] = [];
  const events: TimelineEventStop[] = [];
  let cursor = introDuration;

  for (let i = 0; i < years.length; i++) {
    const y = years[i];

    // If year i has events (and event cards enabled), pause right when landing on year i
    if (settings.showEventCards && rawEventsByYear[y]?.length) {
      for (const ev of rawEventsByYear[y]) {
        const stop: TimelineEventStop = {
          year: y,
          entityName: ev.entityName,
          title: ev.title,
          note: ev.note,
          reaction: ev.reaction,
          startTime: cursor,
          endTime: cursor + pauseSec,
        };
        events.push(stop);
        yearSegments.push({
          startTime: cursor,
          endTime: cursor + pauseSec,
          fromYearIdx: i,
          toYearIdx: i,
          type: 'event',
          eventStop: stop,
        });
        cursor += pauseSec;
      }
    }

    if (i < years.length - 1) {
      yearSegments.push({
        startTime: cursor,
        endTime: cursor + secPerStep,
        fromYearIdx: i,
        toYearIdx: i + 1,
        type: 'move',
      });
      cursor += secPerStep;
    }
  }

  // Short settle hold at final year before Outro
  yearSegments.push({
    startTime: cursor,
    endTime: cursor + 0.9,
    fromYearIdx: years.length - 1,
    toYearIdx: years.length - 1,
    type: 'move',
  });
  cursor += 0.9;

  const raceDuration = cursor - introDuration;
  const totalDuration = cursor + outroDuration;

  return {
    years,
    entityNames: entitiesOrder,
    valuesByYear,
    presentByYear,
    eliminatedAtYear,
    reactionsByYear,
    events,
    introDuration,
    raceDuration,
    outroDuration,
    totalDuration,
    yearSegments,
  };
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export interface RaceEngineRuntime {
  smoothRanks: Record<string, number>;
  prevRanks: Record<string, number>;
  overtakeFlash: Record<string, number>;
  particles: RaceParticle[];
  rankArrows: RaceRankArrow[];
  lastEventKey: string | null;
  eliminatedTriggered: Set<string>;
  cheerTriggered: boolean;
  hostMessage: string;
  hostMood: StickmanPose;
  lastTime: number;
}

export function createRuntimeState(): RaceEngineRuntime {
  return {
    smoothRanks: {},
    prevRanks: {},
    overtakeFlash: {},
    particles: [],
    rankArrows: [],
    lastEventKey: null,
    eliminatedTriggered: new Set<string>(),
    cheerTriggered: false,
    hostMessage: 'Ready to race!',
    hostMood: 'idle',
    lastTime: 0,
  };
}

export interface SoundCallbacks {
  onOvertake?: () => void;
  onEventStart?: () => void;
  onEliminated?: () => void;
  onCheer?: () => void;
  onDuckMusic?: (ducked: boolean) => void;
}

/**
 * Computes the complete RaceRenderState at timestamp `time`, updates particles/FX/audio cues,
 * and composites the active template + camera zoom + Event Card + Intro/Outro + HUD!
 */
export function renderRaceStoryFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  templateId: RaceTemplateId,
  timeline: CompiledRaceTimeline,
  entityConfigs: Record<string, RaceEntityConfig>,
  settings: RaceStorySettings,
  logoImages: Record<string, HTMLImageElement>,
  runtime: RaceEngineRuntime,
  time: number,
  sound?: SoundCallbacks
): RaceRenderState {
  const clampedT = Math.max(0, Math.min(timeline.totalDuration, time));
  const dt = Math.max(0.001, Math.min(0.08, Math.abs(clampedT - runtime.lastTime) || 0.016));
  const jumpedBack = clampedT < runtime.lastTime - 0.15;
  if (jumpedBack) {
    runtime.eliminatedTriggered.clear();
    runtime.lastEventKey = null;
    runtime.cheerTriggered = false;
    runtime.particles = [];
    runtime.rankArrows = [];
  }
  runtime.lastTime = clampedT;

  const isVertical = height > width;
  const fonts = getFontPair(settings.font);

  // Determine phase (intro / race / event / outro)
  let phase: RaceRenderState['phase'] = 'race';
  let phaseProgress = 0;
  let fromIdx = 0;
  let toIdx = 0;
  let interp = 0;
  let activeEvent: ActiveEventState | null = null;

  const outroStart = timeline.introDuration + timeline.raceDuration;

  if (clampedT < timeline.introDuration) {
    phase = 'intro';
    phaseProgress = clampedT / Math.max(0.01, timeline.introDuration);
    fromIdx = 0;
    toIdx = 0;
    interp = 0;
    sound?.onDuckMusic?.(false);
  } else if (clampedT >= outroStart) {
    phase = 'outro';
    phaseProgress = Math.min(1, (clampedT - outroStart) / Math.max(0.01, timeline.outroDuration));
    fromIdx = timeline.years.length - 1;
    toIdx = timeline.years.length - 1;
    interp = 1;
    sound?.onDuckMusic?.(false);
    if (!runtime.cheerTriggered) {
      runtime.cheerTriggered = true;
      runtime.hostMessage = 'What a champion!';
      runtime.hostMood = 'celebrate';
      sound?.onCheer?.();
      spawnConfetti(runtime.particles, width, height, 65);
    }
  } else {
    // Find current segment
    const seg =
      timeline.yearSegments.find((s) => clampedT >= s.startTime && clampedT <= s.endTime) ||
      timeline.yearSegments[timeline.yearSegments.length - 1];

    if (seg) {
      fromIdx = seg.fromYearIdx;
      toIdx = seg.toYearIdx;
      const segP = Math.max(0, Math.min(1, (clampedT - seg.startTime) / Math.max(0.01, seg.endTime - seg.startTime)));

      if (seg.type === 'event' && seg.eventStop) {
        phase = 'event';
        phaseProgress = segP;
        interp = 0;
        const zoomIn = Math.min(1, segP / 0.18);
        const zoomOut = Math.min(1, (1 - segP) / 0.18);
        const zoomFactor = easeInOutCubic(Math.min(zoomIn, zoomOut));
        activeEvent = {
          year: seg.eventStop.year,
          entityName: seg.eventStop.entityName,
          title: seg.eventStop.title,
          note: seg.eventStop.note,
          reaction: seg.eventStop.reaction,
          progress: segP,
          zoomFactor,
        };
        const evKey = `${seg.eventStop.year}_${seg.eventStop.entityName}_${seg.eventStop.title}`;
        if (runtime.lastEventKey !== evKey) {
          runtime.lastEventKey = evKey;
          runtime.hostMessage = `${seg.eventStop.title.split(/\s+/).slice(0, 4).join(' ')}`;
          runtime.hostMood =
            seg.eventStop.reaction === 'sad'
              ? 'sad'
              : seg.eventStop.reaction === 'celebrate'
              ? 'celebrate'
              : 'shocked';
          sound?.onEventStart?.();
        }
        sound?.onDuckMusic?.(true);
      } else {
        phase = 'race';
        phaseProgress = segP;
        interp = easeInOutCubic(segP);
        sound?.onDuckMusic?.(false);
      }
    }
  }

  const yFrom = timeline.years[fromIdx];
  const yTo = timeline.years[toIdx];
  const currentYear = yFrom + (yTo - yFrom) * interp;
  const displayYearLabel = String(Math.round(currentYear));

  // Build entity frame states
  const rawEntities: EntityFrameState[] = timeline.entityNames.map((name, idx) => {
    const cfg = entityConfigs[name] || createDefaultEntityConfig(name, idx);
    const vA = timeline.valuesByYear[yFrom]?.[name] ?? 0;
    const vB = timeline.valuesByYear[yTo]?.[name] ?? vA;
    const pA = timeline.presentByYear[yFrom]?.[name] ?? false;
    const pB = timeline.presentByYear[yTo]?.[name] ?? false;

    const visible = pA || (pB && interp > 0.04);
    const debutProgress = !pA && pB ? Math.min(1, interp * 2.5) : visible ? 1 : 0;
    const value = !pA && pB ? vB * interp : vA + (vB - vA) * interp;

    const elimYear = timeline.eliminatedAtYear[name];
    const isEliminated = elimYear !== null && currentYear >= elimYear - 0.02 && visible;
    const eliminatedAge = isEliminated
      ? Math.max(0.05, (currentYear - (elimYear ?? currentYear)) * settings.secondsPerYear + 0.15)
      : -1;

    if (isEliminated && !runtime.eliminatedTriggered.has(name) && phase !== 'intro') {
      runtime.eliminatedTriggered.add(name);
      runtime.hostMessage = `${cfg.displayName} is out!`;
      runtime.hostMood = 'shocked';
      sound?.onEliminated?.();
    }

    const rawVel = vB - vA;
    const velocity = rawVel / Math.max(1, Math.max(vA, vB, 10));
    const reaction =
      activeEvent?.entityName === name
        ? activeEvent.reaction
        : timeline.reactionsByYear[yTo]?.[name] || timeline.reactionsByYear[yFrom]?.[name] || '';

    return {
      name,
      config: cfg,
      value: Math.max(0, value),
      prevValue: vA,
      velocity,
      rank: idx + 1,
      prevRank: runtime.prevRanks[name] ?? idx + 1,
      smoothRank: runtime.smoothRanks[name] ?? idx + 1,
      normalized: 0,
      isLeader: false,
      isTied: false,
      isEliminated,
      eliminatedAge,
      visible,
      debutProgress,
      pose: 'idle',
      reaction,
      justOvertook: Math.max(0, (runtime.overtakeFlash[name] ?? 0) - dt * 1.4),
      screenX: width * 0.5,
      screenY: height * 0.5,
    };
  });

  // Compute maxValue, rankings, ties, overtakes & automatic stickman poses
  const activeVals = rawEntities.filter((e) => e.visible).map((e) => e.value);
  const maxValue = Math.max(1, ...activeVals);

  const sorted = [...rawEntities]
    .filter((e) => e.visible)
    .sort((a, b) => {
      if (a.isEliminated !== b.isEliminated) return a.isEliminated ? 1 : -1;
      return b.value - a.value;
    });

  sorted.forEach((ent, sIdx) => {
    ent.rank = sIdx + 1;
    ent.normalized = Math.max(0, Math.min(1, ent.value / maxValue));
    ent.isLeader = sIdx === 0 && !ent.isEliminated && ent.value > 0;

    // Tie check with neighbor
    const prevE = sorted[sIdx - 1];
    const nextE = sorted[sIdx + 1];
    if (
      !ent.isEliminated &&
      ((prevE && Math.abs(prevE.value - ent.value) < maxValue * 0.008) ||
        (nextE && Math.abs(nextE.value - ent.value) < maxValue * 0.008))
    ) {
      ent.isTied = true;
    }

    // Smoothly interpolate visual rank for sliding scoreboards
    const targetRank = ent.rank;
    const prevSmooth = runtime.smoothRanks[ent.name] ?? targetRank;
    const nextSmooth = prevSmooth + (targetRank - prevSmooth) * Math.min(1, dt * 8.5);
    ent.smoothRank = nextSmooth;
    runtime.smoothRanks[ent.name] = nextSmooth;

    // Detect Overtakes!
    const oldRank = runtime.prevRanks[ent.name];
    if (oldRank !== undefined && ent.rank < oldRank && phase === 'race') {
      ent.justOvertook = 1;
      runtime.rankArrows = runtime.rankArrows.filter((a) => a.entityName !== ent.name);
      runtime.rankArrows.push({ entityName: ent.name, delta: oldRank - ent.rank, bornAt: clampedT });
      if (ent.isLeader) {
        runtime.hostMessage = `${ent.config.displayName} takes #1!`;
        runtime.hostMood = 'celebrate';
      } else {
        runtime.hostMessage = `${ent.config.displayName} moves up!`;
        runtime.hostMood = 'happy' as StickmanPose;
      }
      sound?.onOvertake?.();
      spawnOvertakeBurst(runtime.particles, width * 0.5, height * 0.5, ent.config.color);
    } else if (oldRank !== undefined && ent.rank > oldRank && phase === 'race') {
      runtime.rankArrows = runtime.rankArrows.filter((a) => a.entityName !== ent.name);
      runtime.rankArrows.push({ entityName: ent.name, delta: oldRank - ent.rank, bornAt: clampedT });
    }
    runtime.prevRanks[ent.name] = ent.rank;
    runtime.overtakeFlash[ent.name] = ent.justOvertook;

    // Automatic Pose Assignment (explicit reaction overrides, else rank/value delta)
    if (ent.isEliminated) {
      ent.pose = 'eliminated';
    } else if (ent.reaction === 'celebrate') {
      ent.pose = 'celebrate';
    } else if (ent.reaction === 'sad') {
      ent.pose = 'sad';
    } else if (ent.reaction === 'shocked' || ent.reaction === 'angry') {
      ent.pose = 'shocked';
    } else if (ent.reaction === 'happy') {
      ent.pose = 'celebrate';
    } else if (ent.isTied && ent.value > 0) {
      ent.pose = 'shocked';
    } else if (ent.velocity < -0.18) {
      ent.pose = 'fall';
    } else if (ent.velocity < -0.04) {
      ent.pose = 'sad';
    } else if (ent.justOvertook > 0.25 || ent.velocity > 0.16) {
      ent.pose = 'celebrate';
    } else if (ent.isLeader) {
      ent.pose = 'crown';
    } else if (ent.velocity > 0.02) {
      ent.pose = 'run';
    } else {
      ent.pose = 'walk';
    }
  });

  // Update ticker summary text
  const top3 = sorted
    .slice(0, 3)
    .map((e, idx) => `#${idx + 1} ${e.config.displayName} (${e.value.toFixed(1)}${settings.valueSuffix})`)
    .join('   •   ');
  const tickerText = activeEvent
    ? `EVENT ${activeEvent.year}: ${activeEvent.title.toUpperCase()} — ${activeEvent.note}   •   ${top3}`
    : `${settings.title}   •   YEAR ${displayYearLabel}   •   ${top3}`;

  // Step particles physics
  updateParticles(runtime.particles, dt);

  const state: RaceRenderState = {
    width,
    height,
    isVertical,
    theme: settings.theme,
    fontFamily: fonts.body,
    displayFontFamily: fonts.display,
    settings,
    phase,
    phaseProgress,
    timelineProgress: clampedT / Math.max(0.01, timeline.totalDuration),
    currentYear,
    displayYearLabel,
    startYear: timeline.years[0],
    endYear: timeline.years[timeline.years.length - 1],
    totalYearsCount: timeline.years.length,
    maxValue,
    entities: rawEntities,
    activeEvent,
    hostMessage: runtime.hostMessage,
    hostMood: runtime.hostMood === ('happy' as StickmanPose) ? 'celebrate' : runtime.hostMood,
    tickerText,
    particles: runtime.particles,
    rankArrows: runtime.rankArrows,
    logoImages,
  };

  // ==========================================================================
  // COMPOSITOR RENDER PASS
  // ==========================================================================
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  if (phase === 'intro') {
    renderIntroCard(ctx, state, clampedT);
  } else if (phase === 'outro') {
    renderOutroCard(ctx, state, clampedT);
  } else {
    // 1. Run active template once to position entities (with subtle breathing camera motion)
    const renderer = RACE_TEMPLATE_REGISTRY[templateId] || RACE_TEMPLATE_REGISTRY['mountain-climb'];

    // If an Event Card is active, do a smooth camera zoom toward the affected entity!
    if (activeEvent && activeEvent.zoomFactor > 0.005) {
      // Pre-pass off-zoom to get accurate screenX/screenY of affected entity?
      // Better: render normally first to populate screenX/Y, OR compute zoom from previous frame's known coords
      // Render cleanly with camera transform!
      const target = rawEntities.find((e) => e.name === activeEvent.entityName);
      // We first let template compute positions cleanly on a quick save/restore if needed:
      // Actually, let's render into main canvas cleanly using two-stage camera transform:
      ctx.save();
      const camZoom = 1 + activeEvent.zoomFactor * 0.24;
      const focusX = target ? target.screenX : width * 0.5;
      const focusY = target ? target.screenY : height * 0.5;
      // Gently blend focus toward center so we never clip outside canvas bounds
      const cx = width * 0.5 + (focusX - width * 0.5) * 0.45 * activeEvent.zoomFactor;
      const cy = height * 0.5 + (focusY - height * 0.5) * 0.45 * activeEvent.zoomFactor;

      ctx.translate(width * 0.5, height * 0.5);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-cx, -cy);
      renderer(ctx, state, clampedT);
      ctx.restore();

      // Spotlight dim mask keeping focus on the affected entity!
      const dimAlpha = activeEvent.zoomFactor * 0.56;
      const tX = target ? width * 0.5 + (target.screenX - cx) * camZoom : width * 0.5;
      const tY = target ? height * 0.5 + (target.screenY - cy) * camZoom : height * 0.5;
      const spotGrad = ctx.createRadialGradient(tX, tY, 95, tX, tY, Math.max(width, height) * 0.6);
      spotGrad.addColorStop(0, 'rgba(2, 6, 23, 0)');
      spotGrad.addColorStop(0.55, `rgba(2, 6, 23, ${(dimAlpha * 0.65).toFixed(3)})`);
      spotGrad.addColorStop(1, `rgba(2, 6, 23, ${dimAlpha.toFixed(3)})`);
      ctx.fillStyle = spotGrad;
      ctx.fillRect(0, 0, width, height);

      // Broadcast Event Card overlay
      renderEventCardOverlay(ctx, state, activeEvent, target);
    } else {
      // Subtle organic cinematic camera breathing (1.00 -> 1.008)
      const breath = 1 + Math.sin(clampedT * 0.6) * 0.006;
      ctx.save();
      ctx.translate(width * 0.5, height * 0.5);
      ctx.scale(breath, breath);
      ctx.translate(-width * 0.5, -height * 0.5);
      renderer(ctx, state, clampedT);
      ctx.restore();
    }

    // 2. Render particles (overtake bursts & confetti)
    renderParticles(ctx, runtime.particles);

    // 3. Large Top Year Counter + Video Title + Thin Timeline Progress Bar
    renderTopHud(ctx, state, timeline);

    // 4. Optional Recurring Host Stickman in bottom corner
    if (settings.showHost) {
      drawHostCorner(
        ctx,
        width,
        height,
        state.hostMessage,
        state.hostMood,
        clampedT,
        settings.theme !== 'light',
        isVertical
      );
    }
  }

  ctx.restore();
  return state;
}

// ============================================================================
// HUD, EVENT CARD, INTRO & OUTRO OVERLAYS
// ============================================================================

function renderTopHud(
  ctx: CanvasRenderingContext2D,
  state: RaceRenderState,
  timeline: CompiledRaceTimeline
) {
  const { width: w, isVertical, theme } = state;
  const isLight = theme === 'light';

  // Thin full-timeline progress bar across very top edge
  const barH = 8;
  ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(0, 0, w, barH);
  const pg = ctx.createLinearGradient(0, 0, w, 0);
  pg.addColorStop(0, '#3B82F6');
  pg.addColorStop(1, '#FACC15');
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, w * state.timelineProgress, barH);

  // Event milestone markers on progress bar
  for (const ev of timeline.events) {
    const ex = (ev.startTime / Math.max(0.01, timeline.totalDuration)) * w;
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(ex, barH * 0.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Video title top-left
  ctx.save();
  ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF';
  ctx.shadowColor = isLight ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 10;
  ctx.font = `800 ${isVertical ? 30 : 34}px ${state.displayFontFamily}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(state.settings.title, 36, 26);

  if (state.settings.subtitle) {
    ctx.fillStyle = isLight ? '#475569' : '#CBD5E1';
    ctx.font = `600 ${isVertical ? 18 : 19}px ${state.fontFamily}`;
    ctx.fillText(state.settings.subtitle, 36, isVertical ? 64 : 68);
  }

  // Giant Crisp Year Counter (top-right on 16:9, center-top below title on 9:16)
  const yrSize = isVertical ? 76 : 92;
  ctx.font = `800 ${yrSize}px "JetBrains Mono", monospace`;
  ctx.textAlign = isVertical ? 'center' : 'right';
  ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF';
  ctx.fillText(
    state.displayYearLabel,
    isVertical ? w * 0.5 : w - 42,
    isVertical ? 104 : 20
  );
  ctx.restore();
}

function renderEventCardOverlay(
  ctx: CanvasRenderingContext2D,
  state: RaceRenderState,
  ev: ActiveEventState,
  target?: EntityFrameState
) {
  const { width: w, height: h, isVertical } = state;
  const cardW = isVertical ? w * 0.84 : 620;
  const cardH = isVertical ? 230 : 210;
  const cx = w * 0.5;
  const cy = isVertical ? h * 0.34 : h * 0.32;

  const slideY = (1 - ev.zoomFactor) * 40;
  const accent = target?.config.color || '#FACC15';

  ctx.save();
  ctx.globalAlpha = ev.zoomFactor;
  ctx.translate(cx, cy + slideY);

  // Card drop shadow & body
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 22);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Top year + entity kicker
  ctx.fillStyle = accent;
  ctx.font = `800 20px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`${ev.year}  ·  ${target?.config.displayName || ev.entityName}`, -cardW * 0.5 + 32, -cardH * 0.5 + 26);

  // Event Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${isVertical ? 34 : 38}px ${state.displayFontFamily}`;
  ctx.fillText(ev.title, -cardW * 0.5 + 32, -cardH * 0.5 + 62, cardW - 64);

  // Short Event Note (max 6 words)
  if (ev.note) {
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 ${isVertical ? 22 : 24}px ${state.fontFamily}`;
    ctx.fillText(ev.note, -cardW * 0.5 + 32, -cardH * 0.5 + 118, cardW - 64);
  }

  // Countdown bar at bottom of event card
  const barW = cardW - 64;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(-cardW * 0.5 + 32, cardH * 0.5 - 24, barW, 6);
  ctx.fillStyle = accent;
  ctx.fillRect(-cardW * 0.5 + 32, cardH * 0.5 - 24, barW * (1 - ev.progress), 6);

  ctx.restore();
}

function renderIntroCard(ctx: CanvasRenderingContext2D, state: RaceRenderState, time: number) {
  const { width: w, height: h, phaseProgress: p, isVertical } = state;
  const pal = getThemePalette(state.theme);

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, pal.bgTop);
  g.addColorStop(1, pal.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const ease = easeInOutCubic(Math.min(1, p * 1.6));
  const fadeOut = p > 0.8 ? 1 - (p - 0.8) / 0.2 : 1;

  ctx.save();
  ctx.globalAlpha = ease * fadeOut;

  // Year span eyebrow
  ctx.fillStyle = '#38BDF8';
  ctx.font = `800 ${isVertical ? 26 : 28}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(`${state.startYear}  —  ${state.endYear}`, w * 0.5, h * 0.3);

  // Main Video Title
  ctx.fillStyle = pal.text;
  ctx.font = `800 ${isVertical ? 54 : 74}px ${state.displayFontFamily}`;
  ctx.fillText(state.settings.title, w * 0.5, h * 0.4, w * 0.86);

  // Subtitle
  ctx.fillStyle = pal.muted;
  ctx.font = `600 ${isVertical ? 24 : 28}px ${state.fontFamily}`;
  ctx.fillText(state.settings.subtitle, w * 0.5, h * 0.48, w * 0.82);

  // Stickman cast lineup below title!
  const lineup = state.entities.slice(0, 6);
  const gap = Math.min(140, (w * 0.72) / Math.max(1, lineup.length));
  const startX = w * 0.5 - ((lineup.length - 1) * gap) * 0.5;
  lineup.forEach((ent, i) => {
    const sx = startX + i * gap;
    drawStickman(ctx, {
      x: sx,
      y: h * 0.74,
      scale: isVertical ? 1.05 : 1.25,
      pose: i % 2 === 0 ? 'celebrate' : 'walk',
      time: time + i * 0.4,
      config: ent.config,
      inkColor: pal.ink,
      logoImage: state.logoImages[ent.name],
    });
    ctx.fillStyle = pal.text;
    ctx.font = `700 18px ${state.fontFamily}`;
    ctx.fillText(ent.config.displayName, sx, h * 0.74 + 28);
  });

  ctx.restore();
}

function renderOutroCard(ctx: CanvasRenderingContext2D, state: RaceRenderState, time: number) {
  const { width: w, height: h, phaseProgress: p, isVertical } = state;
  const pal = getThemePalette(state.theme);

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, pal.bgTop);
  g.addColorStop(1, '#1E1B4B');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Confetti rain
  renderParticles(ctx, state.particles);

  const sorted = [...state.entities]
    .filter((e) => e.visible)
    .sort((a, b) => (a.isEliminated !== b.isEliminated ? (a.isEliminated ? 1 : -1) : b.value - a.value));
  const winner = sorted[0];

  const pop = easeInOutCubic(Math.min(1, p * 2.2));
  ctx.save();
  ctx.globalAlpha = pop;

  // Header
  ctx.fillStyle = '#FACC15';
  ctx.font = `800 ${isVertical ? 26 : 30}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('FINAL WINNER', w * 0.5, h * 0.13);

  if (winner) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${isVertical ? 58 : 76}px ${state.displayFontFamily}`;
    ctx.fillText(winner.config.displayName, w * 0.5, h * 0.22);

    // Winner Podium + Crowned Stickman
    const podY = h * 0.54;
    ctx.fillStyle = winner.config.color;
    ctx.beginPath();
    ctx.roundRect(w * 0.5 - 110, podY, 220, 74, [16, 16, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 32px "JetBrains Mono", monospace`;
    ctx.fillText(`#1 · ${winner.value.toFixed(1)}${state.settings.valueSuffix}`, w * 0.5, podY + 46);

    drawStickman(ctx, {
      x: w * 0.5,
      y: podY,
      scale: isVertical ? 1.55 : 1.75,
      pose: 'crown',
      time,
      config: winner.config,
      isLeader: true,
      logoImage: state.logoImages[winner.name],
      inkColor: '#FFFFFF',
    });
    drawCrown(ctx, w * 0.5, h * 0.11 - 24, 18);
  }

  // Final Rankings Strip (Top 5)
  const topList = sorted.slice(0, 5);
  const stripW = Math.min(w * 0.86, 760);
  const startY = h * 0.67;
  topList.forEach((ent, i) => {
    const ry = startY + i * 44;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = i === 0 ? '#FACC15' : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = i === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.roundRect(w * 0.5 - stripW * 0.5, ry, stripW, 36, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = i === 0 ? '#FACC15' : '#94A3B8';
    ctx.font = `800 18px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(`#${i + 1}`, w * 0.5 - stripW * 0.5 + 16, ry + 24);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 19px ${state.fontFamily}`;
    ctx.fillText(ent.config.displayName, w * 0.5 - stripW * 0.5 + 68, ry + 24);

    ctx.fillStyle = ent.isEliminated ? '#EF4444' : '#E2E8F0';
    ctx.font = `700 18px "JetBrains Mono", monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(
      ent.isEliminated ? 'ELIMINATED' : `${ent.value.toFixed(1)}${state.settings.valueSuffix}`,
      w * 0.5 + stripW * 0.5 - 18,
      ry + 24
    );
  });

  // Summary Footer: "X years · Y entities · 1 winner"
  const yearSpan = Math.max(1, state.endYear - state.startYear + 1);
  ctx.fillStyle = '#94A3B8';
  ctx.font = `700 ${isVertical ? 20 : 22}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(
    `${yearSpan} Years  ·  ${state.entities.length} Entities  ·  1 Winner`,
    w * 0.5,
    h - 38
  );

  ctx.restore();
}

// ============================================================================
// PARTICLE EFFECTS
// ============================================================================
function spawnOvertakeBurst(particles: RaceParticle[], x: number, y: number, color: string) {
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
    const spd = 80 + Math.random() * 190;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 40,
      size: 4 + Math.random() * 5,
      color: i % 2 === 0 ? '#FACC15' : color,
      alpha: 1,
      life: 0,
      maxLife: 0.75 + Math.random() * 0.35,
      shape: 'spark',
    });
  }
}

function spawnConfetti(particles: RaceParticle[], width: number, height: number, count: number) {
  const colors = ['#FACC15', '#3B82F6', '#EF4444', '#10B981', '#EC4899', '#A855F7'];
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * width,
      y: -Math.random() * height * 0.4,
      vx: (Math.random() - 0.5) * 90,
      vy: 140 + Math.random() * 180,
      size: 8 + Math.random() * 8,
      color: colors[i % colors.length],
      alpha: 1,
      life: 0,
      maxLife: 4.5,
      shape: 'confetti',
      rot: Math.random() * Math.PI * 2,
    });
  }
}

function updateParticles(particles: RaceParticle[], dt: number) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.shape === 'spark') {
      p.vy += 260 * dt;
      p.alpha = 1 - p.life / p.maxLife;
    } else if (p.shape === 'confetti') {
      p.rot = (p.rot ?? 0) + dt * 4;
      p.x += Math.sin(p.life * 4 + i) * 28 * dt;
    }
  }
}

function renderParticles(ctx: CanvasRenderingContext2D, particles: RaceParticle[]) {
  ctx.save();
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    if (p.shape === 'confetti') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot ?? 0);
      ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ============================================================================
// CSV & EXCEL / GOOGLE SHEETS PASTE PARSER (Supports BOTH Long Table & Wide Matrix!)
// ============================================================================
export function parseSpreadsheetText(text: string): RaceStoryRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const splitLine = (line: string): string[] => {
    if (delimiter === '\t') return line.split('\t').map((c) => c.trim());
    // Basic CSV split honoring quotes
    const out: string[] = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitLine(lines[0]);
  const lowerH = headers.map((h) => h.toLowerCase());

  // Detect WIDE EXCEL MATRIX format: First col is Entity/Company/Name, remaining cols are Years (e.g. 2000, 2005, 2010)
  const numericHeaderCols = headers.slice(1).filter((h) => /^\d{4}$/.test(h));
  if (numericHeaderCols.length >= 2) {
    const out: RaceStoryRow[] = [];
    for (let r = 1; r < lines.length; r++) {
      const cols = splitLine(lines[r]);
      const entityName = cols[0];
      if (!entityName) continue;
      for (let c = 1; c < headers.length; c++) {
        const yearStr = headers[c];
        const valStr = cols[c];
        if (yearStr && valStr !== undefined && valStr !== '') {
          out.push({
            id: makeRowId(),
            year: yearStr,
            entity: entityName,
            value: valStr.replace(/[^0-9.-]/g, ''),
            eventTitle: '',
            eventNote: '',
            reaction: '',
          });
        }
      }
    }
    return out;
  }

  // Otherwise LONG TABLE format: Year | Entity | Value | Event Title | Event Note | Reaction
  const hasHeader = lowerH[0]?.includes('year') || lowerH[1]?.includes('entity') || lowerH[1]?.includes('company');
  const startIdx = hasHeader ? 1 : 0;
  const rows: RaceStoryRow[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    if (cols.length < 3) continue;
    const rawReact = (cols[5] || '').toLowerCase() as RaceReaction;
    const validReacts: RaceReaction[] = ['', 'happy', 'sad', 'shocked', 'angry', 'celebrate'];
    rows.push({
      id: makeRowId(),
      year: cols[0] || '',
      entity: cols[1] || '',
      value: (cols[2] || '').replace(/[^0-9.-]/g, ''),
      eventTitle: cols[3] || '',
      eventNote: cols[4] || '',
      reaction: validReacts.includes(rawReact) ? rawReact : '',
      eliminated: (cols[6] || '').toLowerCase() === 'true' || (cols[6] || '').toLowerCase() === 'yes',
    });
  }
  return rows;
}

export function exportRowsToCsv(rows: RaceStoryRow[]): string {
  const esc = (s: string) => (s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s);
  const header = 'Year,Entity,Value,Event Title,Event Note,Reaction,Eliminated';
  const body = rows.map((r) =>
    [
      esc(r.year),
      esc(r.entity),
      esc(r.value),
      esc(r.eventTitle),
      esc(r.eventNote),
      esc(r.reaction),
      r.eliminated ? 'yes' : '',
    ].join(',')
  );
  return [header, ...body].join('\n');
}
