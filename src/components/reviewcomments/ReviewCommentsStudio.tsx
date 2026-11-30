import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Layers,
  ListPlus,
  MessageSquareText,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Upload,
} from 'lucide-react';
import { CopySet, Lang } from '../../lib/i18n';
import {
  getReviewCanvasSize,
  recordReviewCommentsVideo,
  renderReviewCommentsFrame,
  ReviewBgMediaSource,
  syncReviewCommentsVideo,
} from '../../lib/reviewCommentsEngine';
import { downloadBlob } from '../../lib/zipBuilder';
import { MasterClipDraft } from '../../types/masterStudio';
import {
  AVATAR_PERSONAS,
  computeReviewTotalDuration,
  createDefaultReviewCommentsConfig,
  generateRandomReviewComments,
  getEffectiveStepCount,
  getNextPersonaForIndex,
  isScreenCoverDirection,
  REVIEW_CARD_THEMES,
  REVIEW_DIRECTIONS,
  REVIEW_FONT_OPTIONS,
  REVIEW_TEMPLATES,
  ReviewAspect,
  ReviewCommentItem,
  ReviewCommentsConfig,
  ReviewSentiment,
  ReviewTemplateMeta,
} from '../../types/reviewComments';

interface ReviewCommentsStudioProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  copy: CopySet;
  onSendToMaster?: (draft: MasterClipDraft) => void;
}

type LeftTab = 'comments' | 'templates' | 'privacy';

function formatSec(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${mins}:${rem.toFixed(1).padStart(4, '0')}`;
}

export function ReviewCommentsStudio({
  lang,
  copy,
  onSendToMaster,
}: ReviewCommentsStudioProps) {
  const isUr = lang === 'ur';
  const [config, setConfig] = useState<ReviewCommentsConfig>(() =>
    createDefaultReviewCommentsConfig('16:9')
  );
  const [leftTab, setLeftTab] = useState<LeftTab>('comments');
  const [selectedCommentId, setSelectedCommentId] = useState<string>(
    () => config.comments[0]?.id ?? ''
  );

  // Bulk-paste comments drawer
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');

  // Uploaded background video or image
  const [bgMedia, setBgMedia] = useState<ReviewBgMediaSource>(null);
  const [bgMediaName, setBgMediaName] = useState<string | null>(null);
  const [bgMediaKind, setBgMediaKind] = useState<'video' | 'image' | null>(null);
  const bgUrlRef = useRef<string | null>(null);

  // Playback state
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [loop, setLoop] = useState<boolean>(true);
  const [exportPct, setExportPct] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  const totalDuration = useMemo(() => computeReviewTotalDuration(config), [config]);
  const totalSteps = useMemo(() => getEffectiveStepCount(config), [config]);
  const isCoverMode = isScreenCoverDirection(config.direction);
  const { width: canvasW, height: canvasH } = getReviewCanvasSize(config.aspect);

  const selectedComment = useMemo(
    () =>
      config.comments.find((c) => c.id === selectedCommentId) ??
      config.comments[0] ??
      null,
    [config.comments, selectedCommentId]
  );

  const activeStepIndex = useMemo(() => {
    if (totalSteps === 0) return -1;
    const idx = Math.floor(currentTime / Math.max(0.08, config.stepInterval));
    return Math.min(totalSteps - 1, Math.max(0, idx));
  }, [currentTime, config.stepInterval, totalSteps]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    return () => {
      if (bgUrlRef.current) URL.revokeObjectURL(bgUrlRef.current);
    };
  }, []);

  const updateConfig = useCallback((patch: Partial<ReviewCommentsConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          if (loop) return 0;
          setIsPlaying(false);
          return totalDuration;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration, loop]);

  // Paint live canvas frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    syncReviewCommentsVideo(bgMedia, currentTime, isPlaying);
    renderReviewCommentsFrame(ctx, canvasW, canvasH, config, currentTime, {
      media: bgMedia,
      isRecording: false,
    });
  }, [config, currentTime, canvasW, canvasH, bgMedia, isPlaying]);

  // Upload background video or image
  const handleBgUpload = useCallback(
    (file: File | undefined | null) => {
      if (!file) return;
      const isVid = file.type.startsWith('video/');
      const isImg = file.type.startsWith('image/');
      if (!isVid && !isImg) {
        showToast(
          isUr
            ? 'براہِ کرم صرف ویڈیو یا امیج فائل منتخب کریں'
            : 'Please select a video or image file'
        );
        return;
      }

      if (bgMedia instanceof HTMLVideoElement) {
        bgMedia.pause();
      }
      if (bgUrlRef.current) {
        URL.revokeObjectURL(bgUrlRef.current);
        bgUrlRef.current = null;
      }

      const url = URL.createObjectURL(file);
      bgUrlRef.current = url;

      if (isVid) {
        const video = document.createElement('video');
        video.src = url;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.onloadeddata = () => {
          setBgMedia(video);
          setBgMediaName(file.name);
          setBgMediaKind('video');
          updateConfig({ transparentBg: false });
          setCurrentTime(0);
          setIsPlaying(true);
          showToast(
            isUr
              ? 'ویڈیو لوڈ ہو گئی — بیک گراؤنڈ خودکار بلر کر دیا گیا!'
              : 'Video loaded with blurred background!'
          );
        };
      } else {
        const img = new Image();
        img.onload = () => {
          setBgMedia(img);
          setBgMediaName(file.name);
          setBgMediaKind('image');
          updateConfig({ transparentBg: false });
          showToast(
            isUr
              ? 'بیک گراؤنڈ امیج بلر کے ساتھ سیٹ ہو گئی!'
              : 'Background image loaded with blur!'
          );
        };
        img.src = url;
      }
    },
    [bgMedia, isUr, showToast, updateConfig]
  );

  const handleClearBgMedia = () => {
    if (bgMedia instanceof HTMLVideoElement) bgMedia.pause();
    if (bgUrlRef.current) {
      URL.revokeObjectURL(bgUrlRef.current);
      bgUrlRef.current = null;
    }
    setBgMedia(null);
    setBgMediaName(null);
    setBgMediaKind(null);
  };

  // Apply one of the 10 curated templates
  const handleApplyTemplate = (tpl: ReviewTemplateMeta) => {
    setConfig((prev) => ({
      ...prev,
      templateId: tpl.id,
      direction: tpl.direction,
      cardTheme: tpl.cardTheme,
      bgBlur: tpl.defaultBlurBg,
      bgDim: tpl.defaultDim,
      stepInterval: tpl.defaultStepInterval,
      transitionSec: tpl.defaultTransitionSec,
      maxVisible: tpl.defaultMaxVisible,
      showStars: tpl.showStars,
      showReactions: tpl.showReactions,
      spotlightActive: tpl.spotlightActive,
    }));
    setCurrentTime(0);
    setIsPlaying(true);
    showToast(
      isUr ? `ٹیمپلیٹ "${tpl.nameUr}" لاگو ہو گیا` : `Applied "${tpl.nameEn}" template`
    );
  };

  // Comment CRUD
  const updateComment = (id: string, patch: Partial<ReviewCommentItem>) => {
    setConfig((prev) => ({
      ...prev,
      comments: prev.comments.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const handleAddComment = () => {
    const nextIdx = config.comments.length;
    const [generated] = generateRandomReviewComments(config.sentimentMode, 1);
    const persona = getNextPersonaForIndex(nextIdx);
    const newItem: ReviewCommentItem = {
      ...generated,
      id: `rc-${Date.now()}`,
      avatarId: persona.id,
      authorName: persona.defaultName,
      timeAgo: 'Just now',
    };
    setConfig((prev) => ({
      ...prev,
      comments: [...prev.comments, newItem],
    }));
    setSelectedCommentId(newItem.id);
    setCurrentTime(nextIdx * config.stepInterval + config.transitionSec);
  };

  const handleSelectSentiment = (sentiment: ReviewSentiment) => {
    const count = Math.max(6, Math.min(14, config.comments.length || 8));
    const fresh = generateRandomReviewComments(sentiment, count);
    setConfig((prev) => ({
      ...prev,
      sentimentMode: sentiment,
      comments: fresh,
    }));
    setSelectedCommentId(fresh[0]?.id ?? '');
    setCurrentTime(0);
    setIsPlaying(true);
    showToast(
      sentiment === 'positive'
        ? isUr
          ? 'پازیٹیو ریویو کمنٹس (ایموجی، ٹیکسٹ اور مکس) تیار ہو گئے!'
          : 'Loaded random Positive Reviews (emojis, text & mixed)!'
        : isUr
          ? 'نیگیٹیو ریویو کمنٹس (ایموجی، ٹیکسٹ اور مکس) تیار ہو گئے!'
          : 'Loaded random Negative Reviews (emojis, text & mixed)!'
    );
  };

  const handleDuplicateComment = (item: ReviewCommentItem) => {
    const idx = config.comments.findIndex((c) => c.id === item.id);
    const persona = getNextPersonaForIndex(config.comments.length);
    const copyItem: ReviewCommentItem = {
      ...item,
      id: `rc-${Date.now()}`,
      avatarId: persona.id,
      authorName: persona.defaultName,
    };
    const next = [...config.comments];
    next.splice(idx + 1, 0, copyItem);
    updateConfig({ comments: next });
    setSelectedCommentId(copyItem.id);
  };

  const handleDeleteComment = (id: string) => {
    if (config.comments.length <= 1) {
      showToast(isUr ? 'کم از کم 1 کمنٹ ضروری ہے' : 'At least 1 comment is required');
      return;
    }
    const next = config.comments.filter((c) => c.id !== id);
    updateConfig({ comments: next });
    if (selectedCommentId === id) {
      setSelectedCommentId(next[0].id);
    }
  };

  const handleMoveComment = (id: string, delta: -1 | 1) => {
    const idx = config.comments.findIndex((c) => c.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= config.comments.length) return;
    const next = [...config.comments];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    updateConfig({ comments: next });
  };

  const handleRandomizePersonas = () => {
    const shuffled = [...AVATAR_PERSONAS].sort(() => Math.random() - 0.5);
    setConfig((prev) => ({
      ...prev,
      comments: prev.comments.map((c, idx) => {
        const p = shuffled[idx % shuffled.length];
        return { ...c, avatarId: p.id, authorName: p.defaultName };
      }),
    }));
    showToast(
      isUr
        ? 'تمام کمنٹس کی ڈی پی اور نام الگ الگ کر دیے گئے (بلر کے ساتھ)'
        : 'Randomized unique blurred DPs & names across all comments!'
    );
  };

  const handleApplyBulkPaste = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const timeLabels = ['3 days ago', '2 days ago', '1 day ago', '14 hours ago', '6 hours ago', '2 hours ago', '35 mins ago'];
    const generated: ReviewCommentItem[] = lines.map((line, i) => {
      const p = getNextPersonaForIndex(i);
      return {
        id: `rc-bulk-${Date.now()}-${i}`,
        avatarId: p.id,
        authorName: p.defaultName,
        text: line,
        timeAgo: timeLabels[i % timeLabels.length],
        likes: String(95 + ((i * 173) % 900)),
        replies: `${4 + ((i * 3) % 18)} replies`,
        rating: 5,
        badge: i === 0 ? 'Top Review' : '',
      };
    });

    updateConfig({ comments: generated });
    setSelectedCommentId(generated[0].id);
    setBulkText('');
    setShowBulkPaste(false);
    setCurrentTime(0);
    setIsPlaying(true);
    showToast(
      isUr
        ? `${generated.length} کمنٹس الگ الگ بلر ڈی پی اور نام کے ساتھ شامل ہو گئے!`
        : `Loaded ${generated.length} comments with unique blurred DPs & names!`
    );
  };

  const jumpToStep = (index: number) => {
    if (config.comments.length === 0 || totalSteps === 0) return;
    const clampedIdx = Math.max(0, Math.min(totalSteps - 1, index));
    const targetTime = Math.min(
      totalDuration,
      clampedIdx * config.stepInterval + config.transitionSec
    );
    setCurrentTime(targetTime);
    setSelectedCommentId(config.comments[clampedIdx % config.comments.length].id);
  };

  const handleExportPng = () => {
    const off = document.createElement('canvas');
    off.width = canvasW;
    off.height = canvasH;
    const ctx = off.getContext('2d', { alpha: true });
    if (!ctx) return;
    renderReviewCommentsFrame(ctx, canvasW, canvasH, config, currentTime, {
      media: bgMedia,
      isRecording: true,
    });
    off.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `review-comments-${config.templateId}.png`);
      showToast(isUr ? 'PNG فریم ڈاؤن لوڈ ہو گیا!' : 'PNG snapshot downloaded!');
    });
  };

  const handleExportVideo = async () => {
    if (exportPct !== null) return;
    const wasPlaying = isPlaying;
    setIsPlaying(false);
    setExportPct(1);
    try {
      const res = await recordReviewCommentsVideo(config, bgMedia, (pct) => {
        setExportPct(pct);
      });
      downloadBlob(res.blob, res.filename);
      showToast(
        isUr
          ? `سموتھ ${res.fps}fps ویڈیو ڈاؤن لوڈ ہو گئی (${res.ext.toUpperCase()})!`
          : `Smooth ${res.fps}fps video exported (${res.ext.toUpperCase()})!`
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : isUr
            ? 'ویڈیو ایکسپورٹ ناکام ہو گئی'
            : 'Video export failed'
      );
    } finally {
      setExportPct(null);
      if (wasPlaying) setIsPlaying(true);
    }
  };

  const handleSendToMasterTimeline = () => {
    if (!onSendToMaster) return;
    const tpl = REVIEW_TEMPLATES.find((t) => t.id === config.templateId);
    onSendToMaster({
      name: `${isUr ? 'ریویو کمنٹس' : 'Reviews'} · ${tpl ? (isUr ? tpl.nameUr : tpl.nameEn) : config.direction}`,
      toolId: 'review-comments',
      duration: totalDuration,
      defaultTransparentBg: config.transparentBg,
      defaultScale: 1,
      defaultX: 0.5,
      defaultY: 0.5,
      payload: {
        kind: 'review-comments',
        config: {
          ...config,
          comments: config.comments.map((c) => ({ ...c })),
        },
        media: bgMedia,
      },
    });
  };

  const setAspect = (aspect: ReviewAspect) => {
    updateConfig({ aspect });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
      {/* Hidden File Input for Background Video / Image */}
      <input
        ref={mediaInputRef}
        type="file"
        accept="video/*,image/*"
        className="hidden"
        onChange={(e) => {
          handleBgUpload(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* ==================== STUDIO TOP ACTION BAR ==================== */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-blue-600 shrink-0" />
            <h2 className="text-sm font-bold text-slate-900 whitespace-nowrap">
              {isUr ? 'ریویو کمنٹس موشن اسٹوڈیو' : 'Review Comments Motion Studio'}
            </h2>
          </div>

          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            ·
          </span>

          {/* Upload Background Video Button */}
          <button
            type="button"
            onClick={() => mediaInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:border-blue-500 hover:text-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5 text-blue-600" />
            <span>
              {bgMediaName
                ? isUr
                  ? 'ویڈیو تبدیل کریں'
                  : 'Change Video'
                : isUr
                  ? 'بیک گراؤنڈ ویڈیو لگائیں'
                  : 'Upload Video'}
            </span>
          </button>

          {bgMediaName && (
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 max-w-[180px]">
              {bgMediaKind === 'video' ? (
                <Film className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              )}
              <span className="truncate">{bgMediaName}</span>
              <button
                type="button"
                onClick={handleClearBgMedia}
                title={isUr ? 'ویڈیو ہٹائیں' : 'Remove video'}
                className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Aspect Switcher */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70">
            {(['16:9', '9:16'] as ReviewAspect[]).map((asp) => (
              <button
                key={asp}
                type="button"
                onClick={() => setAspect(asp)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  config.aspect === asp
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {asp === '16:9'
                  ? isUr
                    ? '16:9 یوٹیوب'
                    : '16:9 Wide'
                  : isUr
                    ? '9:16 شارٹس'
                    : '9:16 Shorts'}
              </button>
            ))}
          </div>
        </div>

        {/* Right Export & Master Link Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onSendToMaster && (
            <button
              type="button"
              onClick={handleSendToMasterTimeline}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{copy.msSendToTimeline}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>

          <button
            type="button"
            disabled={exportPct !== null}
            onClick={handleExportVideo}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {exportPct !== null
                ? isUr
                  ? `ایکسپورٹ ${exportPct}%`
                  : `Exporting ${exportPct}%`
                : isUr
                  ? 'ویڈیو ڈاؤن لوڈ کریں'
                  : 'Export Video'}
            </span>
          </button>
        </div>
      </div>

      {/* ==================== MAIN TWO-COLUMN WORKSPACE ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
        {/* LEFT INSPECTOR SIDEBAR */}
        <aside className="lg:col-span-4 xl:col-span-4 border-b lg:border-b-0 lg:border-e border-slate-200 flex flex-col bg-white">
          {/* 3 Clean Functional Tabs */}
          <div className="p-2.5 border-b border-slate-200 bg-slate-50/50">
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/60 rounded-lg">
              {(
                [
                  {
                    id: 'comments',
                    icon: MessageSquareText,
                    en: `Comments (${config.comments.length})`,
                    ur: `کمنٹس (${config.comments.length})`,
                  },
                  {
                    id: 'templates',
                    icon: Sparkles,
                    en: 'Templates',
                    ur: 'ٹیمپلیٹس',
                  },
                  {
                    id: 'privacy',
                    icon: SlidersHorizontal,
                    en: 'Video & Blur',
                    ur: 'ویڈیو و بلر',
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = leftTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLeftTab(tab.id)}
                    className={`flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{isUr ? tab.ur : tab.en}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Tab Content */}
          <div className="flex-1 overflow-y-auto max-h-[680px] p-4 space-y-5">
            {/* ==================== TAB 1: EDITABLE COMMENTS ==================== */}
            {leftTab === 'comments' && (
              <>
                {/* Review Comment Type Selector: Positive Reviews vs Negative Reviews */}
                <div className="space-y-2 pb-3 border-b border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {isUr ? 'کمنٹس کی قسم (ریویو ٹائپ)' : 'Review Comment Type'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectSentiment(config.sentimentMode)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap"
                    >
                      <Shuffle className="w-3 h-3" />
                      <span>{isUr ? 'نیا رینڈم مکس' : 'Random Mix'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectSentiment('positive')}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        config.sentimentMode === 'positive'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400 hover:text-emerald-700'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5 shrink-0" />
                      <span>{isUr ? 'پازیٹیو ریویوز' : 'Positive Reviews'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectSentiment('negative')}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        config.sentimentMode === 'negative'
                          ? 'bg-red-600 text-white border-red-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-red-400 hover:text-red-700'
                      }`}
                    >
                      <ThumbsDown className="w-3.5 h-3.5 shrink-0" />
                      <span>{isUr ? 'نیگیٹیو ریویوز' : 'Negative Reviews'}</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    {isUr
                      ? 'ہر بار خودکار مکس: کچھ صرف ایموجیز، کچھ صرف ٹیکسٹ، اور کچھ ایموجیز + ٹیکسٹ۔'
                      : 'Randomly mixes emoji-only, text-only, and emoji + text reviews.'}
                  </p>
                </div>

                {/* Quick Action Row */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddComment}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isUr ? 'نیا کمنٹ شامل کریں' : 'Add Comment'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowBulkPaste((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      showBulkPaste
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                    <span>{isUr ? 'ایک ساتھ لکھیں' : 'Bulk Paste'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRandomizePersonas}
                    title={isUr ? 'سب کی ڈی پی اور نام بدلیں' : 'Randomize all blurred DPs & names'}
                    className="p-2 text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-blue-600 transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Bulk Paste Panel */}
                {showBulkPaste && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <p className="text-xs font-medium text-slate-700">
                      {isUr
                        ? 'ہر لائن میں ایک کمنٹ پیسٹ کریں — سب کے الگ بلر نام اور ڈی پی خودکار سیٹ ہو جائیں گے:'
                        : 'Paste one review per line — each automatically gets a unique blurred DP & name:'}
                    </p>
                    <textarea
                      rows={4}
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder={
                        isUr
                          ? 'پہلا کمنٹ یہاں لکھیں...\nدوسرا کمنٹ یہاں لکھیں...\nتیسرا کمنٹ یہاں لکھیں...'
                          : 'Best review video I have seen!\nTried this myself and the quality is unreal.\nTotally worth the hype.'
                      }
                      className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowBulkPaste(false)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        {isUr ? 'منسوخ' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyBulkPaste}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
                      >
                        {isUr ? 'کمنٹس بنائیں' : 'Generate Comments'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Selected Comment Editor */}
                {selectedComment && (
                  <div className="space-y-3.5 pb-4 border-b border-slate-200">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-900">
                        {isUr
                          ? `منتخب کمنٹ ایڈٹ کریں (#${config.comments.findIndex((c) => c.id === selectedComment.id) + 1})`
                          : `Edit Comment #${config.comments.findIndex((c) => c.id === selectedComment.id) + 1}`}
                      </h3>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500">
                        {formatSec(
                          config.comments.findIndex((c) => c.id === selectedComment.id) *
                            config.stepInterval
                        )}
                      </span>
                    </div>

                    {/* Editable Comment Text */}
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-slate-600">
                        {isUr ? 'کمنٹ کا متن (مکمل ایڈیٹیبل)' : 'Comment Text (Fully Editable)'}
                      </label>
                      <textarea
                        rows={3}
                        value={selectedComment.text}
                        onChange={(e) =>
                          updateComment(selectedComment.id, { text: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs leading-relaxed bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    {/* Likes, Replies, Time Ago, Optional Tag */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="space-y-1">
                        <span className="block text-[11px] font-medium text-slate-600">
                          {isUr ? 'لائیکس (Likes)' : 'Likes'}
                        </span>
                        <input
                          type="text"
                          value={selectedComment.likes}
                          onChange={(e) =>
                            updateComment(selectedComment.id, { likes: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="block text-[11px] font-medium text-slate-600">
                          {isUr ? 'ریپلائز (Replies)' : 'Replies'}
                        </span>
                        <input
                          type="text"
                          value={selectedComment.replies}
                          onChange={(e) =>
                            updateComment(selectedComment.id, { replies: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="block text-[11px] font-medium text-slate-600">
                          {isUr ? 'وقت (Time Ago)' : 'Timestamp'}
                        </span>
                        <input
                          type="text"
                          value={selectedComment.timeAgo}
                          onChange={(e) =>
                            updateComment(selectedComment.id, { timeAgo: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="block text-[11px] font-medium text-slate-600">
                          {isUr ? 'ریویو لیبل (اختیاری)' : 'Tag (Optional)'}
                        </span>
                        <input
                          type="text"
                          placeholder={isUr ? 'مثلاً Top Review' : 'e.g. Top Review'}
                          value={selectedComment.badge}
                          onChange={(e) =>
                            updateComment(selectedComment.id, { badge: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                        />
                      </label>
                    </div>

                    {/* Star Rating Row */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-medium text-slate-600">
                        {isUr ? 'اسٹار ریٹنگ' : 'Star Rating'}
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() => {
                              updateComment(selectedComment.id, { rating: starVal });
                              if (!config.showStars) updateConfig({ showStars: true });
                            }}
                            className="p-0.5 cursor-pointer"
                            title={`${starVal} stars`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                starVal <= selectedComment.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => updateComment(selectedComment.id, { rating: 0 })}
                          className="ms-1.5 text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          {isUr ? 'آف' : 'Off'}
                        </button>
                      </div>
                    </div>

                    {/* Blurred Person Name & Avatar DP Selector */}
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-700">
                          {isUr ? 'شخص کا نام اور ڈی پی' : 'Author Name & DP'}
                        </span>
                        <span className="text-slate-500">
                          {config.blurNames || config.blurAvatars
                            ? isUr
                              ? 'بائی ڈیفالٹ بلر فعال'
                              : 'Blurred by default'
                            : isUr
                              ? 'بلر آف ہے'
                              : 'Unblurred'}
                        </span>
                      </div>

                      <input
                        type="text"
                        value={selectedComment.authorName}
                        onChange={(e) =>
                          updateComment(selectedComment.id, { authorName: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                      />

                      <div className="grid grid-cols-6 gap-1.5">
                        {AVATAR_PERSONAS.map((p) => {
                          const active = selectedComment.avatarId === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() =>
                                updateComment(selectedComment.id, { avatarId: p.id })
                              }
                              title={p.defaultName}
                              className={`h-8 rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                                active
                                  ? 'border-blue-600 ring-2 ring-blue-100'
                                  : 'border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <span
                                className="w-5 h-5 rounded-full block"
                                style={{
                                  background: `linear-gradient(135deg, ${p.bgA}, ${p.shirt})`,
                                  filter: config.blurAvatars ? 'blur(1.6px)' : 'none',
                                }}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* All Comments Queue */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">
                      {isUr ? 'اسٹیپ بائ سٹیپ ترتیب' : 'Step-by-Step Sequence'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatSec(totalDuration)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {config.comments.map((item, idx) => {
                      const isSel = item.id === selectedComment?.id;
                      const isLive = idx === activeStepIndex;
                      const persona =
                        AVATAR_PERSONAS.find((p) => p.id === item.avatarId) ??
                        AVATAR_PERSONAS[0];
                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            setSelectedCommentId(item.id);
                            jumpToStep(idx);
                          }}
                          className={`group flex items-start gap-2.5 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                            isSel
                              ? 'border-blue-600 bg-blue-50/40'
                              : isLive
                                ? 'border-slate-300 bg-slate-50'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          {/* Mini Blurred Avatar Preview */}
                          <div
                            className="w-7 h-7 rounded-full shrink-0 mt-0.5 overflow-hidden border border-slate-200"
                            style={{
                              background: `linear-gradient(135deg, ${persona.bgA}, ${persona.shirt})`,
                            }}
                          >
                            <div
                              className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white"
                              style={{
                                filter: config.blurAvatars ? 'blur(2.5px)' : 'none',
                              }}
                            >
                              {idx + 1}
                            </div>
                          </div>

                          <div className="flex-1 min-w-0 space-y-0.5">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-mono tabular-nums text-slate-500">
                                #{idx + 1} · {formatSec(idx * config.stepInterval)}
                              </span>
                              <div
                                className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleMoveComment(item.id, -1)}
                                  disabled={idx === 0}
                                  className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                                  title="Move up"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveComment(item.id, 1)}
                                  disabled={idx === config.comments.length - 1}
                                  className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                                  title="Move down"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateComment(item)}
                                  className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                                  title="Duplicate"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteComment(item.id)}
                                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            <p className="text-xs text-slate-800 line-clamp-2 leading-snug">
                              {item.text}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 2: TEMPLATES & MOVEMENT DIRECTIONS ==================== */}
            {leftTab === 'templates' && (
              <>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900">
                      {isUr
                        ? 'موشن گرافکس ٹیمپلیٹس (12 اسٹائلز)'
                        : 'Motion Graphic Templates (12 Styles)'}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {REVIEW_TEMPLATES.map((tpl) => {
                      const active = config.templateId === tpl.id;
                      const dirLabel = REVIEW_DIRECTIONS.find((d) => d.id === tpl.direction);
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleApplyTemplate(tpl)}
                          className={`text-start p-3 rounded-xl border transition-all cursor-pointer space-y-1 ${
                            active
                              ? 'border-blue-600 bg-blue-50/50'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">
                              {isUr ? tpl.nameUr : tpl.nameEn}
                            </span>
                            <span className="text-[11px] font-medium text-blue-700 whitespace-nowrap">
                              {dirLabel ? (isUr ? dirLabel.labelUr : dirLabel.labelEn) : tpl.direction}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-relaxed">
                            {isUr ? tpl.descUr : tpl.descEn}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Override Movement Direction */}
                <div className="pt-4 border-t border-slate-200 space-y-2.5">
                  <h3 className="text-xs font-bold text-slate-900">
                    {isUr ? 'کمنٹس کی حرکت کی سمت (Direction)' : 'Movement Direction'}
                  </h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {REVIEW_DIRECTIONS.map((dir) => {
                      const active = config.direction === dir.id;
                      return (
                        <button
                          key={dir.id}
                          type="button"
                          onClick={() => {
                            const nextIsCover = isScreenCoverDirection(dir.id);
                            updateConfig({
                              direction: dir.id,
                              ...(nextIsCover && config.stepInterval > 0.6
                                ? { stepInterval: 0.22, transitionSec: 0.28, maxVisible: dir.id === 'screen-flood' ? 18 : 12 }
                                : !nextIsCover && config.maxVisible > 6
                                  ? { stepInterval: 2.1, transitionSec: 0.55, maxVisible: 4 }
                                  : {}),
                            });
                            setCurrentTime(0);
                            setIsPlaying(true);
                          }}
                          className={`px-2.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {isUr ? dir.labelUr : dir.labelEn}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step Timing & Stack Spacing */}
                <div className="pt-4 border-t border-slate-200 space-y-3.5">
                  <h3 className="text-xs font-bold text-slate-900">
                    {isUr ? 'سٹیپ بائ سٹیپ رفتار اور ترتیب' : 'Step-by-Step Timing & Stack'}
                  </h3>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">
                        {isUr ? 'ہر کمنٹ کا وقفہ (Step Speed)' : 'Step Interval (Speed)'}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {config.stepInterval.toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={4.5}
                      step={0.02}
                      value={config.stepInterval}
                      onChange={(e) =>
                        updateConfig({ stepInterval: Number(e.target.value) })
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">
                        {isUr ? 'موو ہونے کی نرمی (Glide Speed)' : 'Pop / Glide Duration'}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {config.transitionSec.toFixed(2)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.14}
                      max={1.2}
                      step={0.02}
                      value={config.transitionSec}
                      onChange={(e) =>
                        updateConfig({ transitionSec: Number(e.target.value) })
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">
                        {isCoverMode
                          ? isUr
                            ? 'پوری اسکرین پر کمنٹس کی تعداد'
                            : 'Total Screen-Cover Cards'
                          : isUr
                            ? 'اسکرین پر زیادہ سے زیادہ کمنٹس'
                            : 'Visible Stack Count'}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {config.maxVisible}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={isCoverMode ? 6 : 1}
                      max={isCoverMode ? 24 : 5}
                      step={1}
                      value={config.maxVisible}
                      onChange={(e) =>
                        updateConfig({ maxVisible: Number(e.target.value) })
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-700 font-medium">
                          {isUr ? 'کارڈ سائز' : 'Card Scale'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {Math.round(config.cardScale * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.72}
                        max={1.22}
                        step={0.02}
                        value={config.cardScale}
                        onChange={(e) =>
                          updateConfig({ cardScale: Number(e.target.value) })
                        }
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-700 font-medium">
                          {isUr ? 'فاصلہ' : 'Spacing'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {Math.round(config.cardGap * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.75}
                        max={1.35}
                        step={0.05}
                        value={config.cardGap}
                        onChange={(e) =>
                          updateConfig({ cardGap: Number(e.target.value) })
                        }
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Display Toggles */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {(
                      [
                        {
                          key: 'spotlightActive' as const,
                          en: 'Spotlight Active',
                          ur: 'نیا کمنٹ ہائی لائٹ',
                        },
                        {
                          key: 'showStars' as const,
                          en: 'Show 5-Stars',
                          ur: 'اسٹارز دکھائیں',
                        },
                        {
                          key: 'showReactions' as const,
                          en: 'Likes & Replies',
                          ur: 'لائیکس و ریپلائز',
                        },
                        {
                          key: 'cardShadow' as const,
                          en: 'Card Shadow',
                          ur: 'کارڈ شیڈو',
                        },
                      ] as const
                    ).map((opt) => (
                      <label
                        key={opt.key}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-lg border border-slate-200 text-xs text-slate-700 cursor-pointer hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={config[opt.key]}
                          onChange={(e) => updateConfig({ [opt.key]: e.target.checked })}
                          className="w-3.5 h-3.5 rounded text-blue-600"
                        />
                        <span className="truncate">{isUr ? opt.ur : opt.en}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 3: VIDEO BLUR, PRIVACY BLUR & CARD THEME ==================== */}
            {leftTab === 'privacy' && (
              <>
                {/* Background Video Blur Section */}
                <div className="space-y-3 pb-4 border-b border-slate-200">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900">
                      {isUr ? 'بیک گراؤنڈ ویڈیو اور بلر' : 'Background Video & Blur'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => mediaInputRef.current?.click()}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      {bgMediaName
                        ? isUr
                          ? 'تبدیل کریں'
                          : 'Replace'
                        : isUr
                          ? '+ ویڈیو لگائیں'
                          : '+ Upload Video'}
                    </button>
                  </div>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">
                        {isUr ? 'بیک گراؤنڈ ویڈیو بلر' : 'Video Background Blur'}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {config.bgBlur}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={1}
                      value={config.bgBlur}
                      onChange={(e) => updateConfig({ bgBlur: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">
                        {isUr ? 'بیک گراؤنڈ ڈارکنیس (کنٹراسٹ)' : 'Backdrop Dim / Contrast'}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {Math.round(config.bgDim * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.82}
                      step={0.02}
                      value={config.bgDim}
                      onChange={(e) => updateConfig({ bgDim: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">
                        {isUr ? 'ویڈیو زوم' : 'Background Zoom'}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {Math.round(config.bgZoom * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={1.4}
                      step={0.02}
                      value={config.bgZoom}
                      onChange={(e) => updateConfig({ bgZoom: Number(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-700 cursor-pointer hover:bg-slate-50">
                    <span className="font-medium">
                      {isUr
                        ? 'ٹرانسپیرنٹ بیک گراؤنڈ (اوورلے ایکسپورٹ)'
                        : 'Transparent Background (Overlay Export)'}
                    </span>
                    <input
                      type="checkbox"
                      checked={config.transparentBg}
                      onChange={(e) => updateConfig({ transparentBg: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600"
                    />
                  </label>
                </div>

                {/* Privacy Blur on Names & Profile Photos (ON by default) */}
                <div className="space-y-3 pb-4 border-b border-slate-200">
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-bold text-slate-900">
                      {isUr
                        ? 'پرائیویسی بلر (شخص کا نام اور ڈی پی)'
                        : 'Identity Privacy Blur (Name & DP)'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {isUr
                        ? 'بائی ڈیفالٹ ہر کمنٹ کا نام اور پروفائل فوٹو بلر رہتا ہے جبکہ پورا کمنٹ صاف دکھائی دیتا ہے۔'
                        : 'Commenter DPs and names stay blurred by default while comment text remains razor-sharp.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => updateConfig({ blurAvatars: !config.blurAvatars })}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        config.blurAvatars
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {config.blurAvatars ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      <span>{isUr ? 'ڈی پی بلر' : 'Blur DP'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateConfig({ blurNames: !config.blurNames })}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        config.blurNames
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {config.blurNames ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      <span>{isUr ? 'نام بلر' : 'Blur Name'}</span>
                    </button>
                  </div>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-medium">
                        {isUr ? 'نام اور ڈی پی بلر کی شدت' : 'Privacy Blur Intensity'}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {config.privacyBlurPx}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={16}
                      step={1}
                      value={config.privacyBlurPx}
                      onChange={(e) =>
                        updateConfig({ privacyBlurPx: Number(e.target.value) })
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </label>
                </div>

                {/* Card Visual Theme & Font */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-900">
                    {isUr ? 'کمنٹ کارڈ اسٹائل اور فونٹ' : 'Card Theme & Font'}
                  </h3>

                  <div className="grid grid-cols-2 gap-1.5">
                    {REVIEW_CARD_THEMES.map((th) => {
                      const active = config.cardTheme === th.id;
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => updateConfig({ cardTheme: th.id })}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border-blue-600 bg-blue-50/50 text-blue-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                            style={{ backgroundColor: th.swatch }}
                          />
                          <span className="truncate">{isUr ? th.labelUr : th.labelEn}</span>
                        </button>
                      );
                    })}
                  </div>

                  <label className="block space-y-1">
                    <span className="block text-[11px] font-medium text-slate-600">
                      {isUr ? 'فونٹ اسٹائل' : 'Font Family'}
                    </span>
                    <select
                      value={config.fontFamily}
                      onChange={(e) =>
                        updateConfig({
                          fontFamily: e.target.value as ReviewCommentsConfig['fontFamily'],
                        })
                      }
                      className="w-full px-2.5 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    >
                      {REVIEW_FONT_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="block text-[11px] font-medium text-slate-600">
                      {isUr ? 'اوپر کا ٹائٹل (اختیاری)' : 'Top Header Title (Optional)'}
                    </span>
                    <input
                      type="text"
                      placeholder={isUr ? 'مثلاً Viewer Reviews' : 'e.g. Viewer Reviews'}
                      value={config.headerTitle}
                      onChange={(e) => updateConfig({ headerTitle: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </label>
                </div>
              </>
            )}
          </div>
        </aside>

        {/* RIGHT STAGE: LIVE BLURRED VIDEO + STEP-BY-STEP COMMENTS PREVIEW */}
        <div className="lg:col-span-8 xl:col-span-8 bg-slate-950 flex flex-col justify-between p-4 sm:p-6 gap-4">
          {/* Quiet Top Metadata Row inside Stage */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-200 font-semibold">
                {isUr
                  ? REVIEW_TEMPLATES.find((t) => t.id === config.templateId)?.nameUr
                  : REVIEW_TEMPLATES.find((t) => t.id === config.templateId)?.nameEn}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {
                  REVIEW_DIRECTIONS.find((d) => d.id === config.direction)?.[
                    isUr ? 'labelUr' : 'labelEn'
                  ]
                }
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {isUr
                  ? `کمنٹ ${activeStepIndex + 1}/${totalSteps}`
                  : `Step ${activeStepIndex + 1}/${totalSteps}`}
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span>
                {isUr
                  ? `ویڈیو بلر ${config.bgBlur}px`
                  : `BG Blur ${config.bgBlur}px`}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {config.blurAvatars && config.blurNames
                  ? isUr
                    ? 'نام اور ڈی پی بلر آن'
                    : 'DP & Names Blurred'
                  : isUr
                    ? 'پرائیویسی بلر کسٹم'
                    : 'Custom Privacy'}
              </span>
            </div>
          </div>

          {/* Live Canvas Viewport */}
          <div className="flex-1 flex items-center justify-center min-h-[380px] relative">
            <div
              className={`relative rounded-xl overflow-hidden border border-slate-800 shadow-2xl ${
                config.aspect === '9:16'
                  ? 'h-[540px] aspect-[9/16]'
                  : 'w-full max-w-[900px] aspect-video'
              }`}
              style={
                config.transparentBg
                  ? {
                      backgroundImage:
                        'linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)',
                      backgroundSize: '20px 20px',
                      backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                      backgroundColor: '#0f172a',
                    }
                  : undefined
              }
            >
              <canvas
                ref={canvasRef}
                width={canvasW}
                height={canvasH}
                className="w-full h-full block"
              />

              {/* Subtle Empty-Video Prompt Overlay (non-intrusive bottom-right button when using built-in backdrop) */}
              {!bgMedia && !config.transparentBg && (
                <button
                  type="button"
                  onClick={() => mediaInputRef.current?.click()}
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-slate-100 border border-white/15 text-[11px] font-semibold backdrop-blur-xs transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-blue-400" />
                  <span>
                    {isUr ? 'اپنی ویڈیو لگائیں' : 'Drop Your Video Behind Comments'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Transport Controls + Step-by-Step Timeline Scrubber */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (currentTime >= totalDuration - 0.05) setCurrentTime(0);
                    setIsPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>
                    {isPlaying
                      ? isUr
                        ? 'روکیں'
                        : 'Pause'
                      : isUr
                        ? 'چلائیں'
                        : 'Play'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => jumpToStep(activeStepIndex - 1)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title={isUr ? 'پچھلا کمنٹ' : 'Previous comment step'}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => jumpToStep(activeStepIndex + 1)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title={isUr ? 'اگلا کمنٹ' : 'Next comment step'}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentTime(0);
                    setIsPlaying(true);
                  }}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title={isUr ? 'شروع سے چلائیں' : 'Restart'}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setLoop((l) => !l)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    loop
                      ? 'bg-slate-800 text-blue-400 border border-blue-500/40'
                      : 'bg-slate-800/50 text-slate-400 border border-transparent hover:text-slate-200'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>{isUr ? 'لوپ' : 'Loop'}</span>
                </button>
              </div>

              <div className="font-mono tabular-nums text-xs text-slate-300">
                {formatSec(currentTime)} <span className="text-slate-600">/</span>{' '}
                {formatSec(totalDuration)}
              </div>
            </div>

            {/* Interactive Timeline Scrubber with Per-Comment Step Markers */}
            <div className="space-y-1.5" dir="ltr">
              <input
                type="range"
                min={0}
                max={totalDuration}
                step={0.02}
                value={Math.min(totalDuration, currentTime)}
                onChange={(e) => {
                  setIsPlaying(false);
                  setCurrentTime(Number(e.target.value));
                }}
                className="w-full accent-blue-500 cursor-pointer"
              />

              {/* Clickable Step Markers */}
              <div className="relative h-5">
                {config.comments.map((c, idx) => {
                  const pct = (idx * config.stepInterval) / Math.max(0.1, totalDuration) * 100;
                  const active = idx === activeStepIndex;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        jumpToStep(idx);
                      }}
                      style={{ left: `${Math.min(96, pct)}%` }}
                      className={`absolute top-0 -translate-x-1/2 px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white font-bold'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      #{idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Transient Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg border border-slate-700">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
