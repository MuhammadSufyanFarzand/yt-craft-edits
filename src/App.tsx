import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { AudioDuckingStudio } from './components/audioducking/AudioDuckingStudio';
import { BRollStudio } from './components/broll/BRollStudio';
import { BuildingStudio } from './components/building/BuildingStudio';
import { BwConverterStudio } from './components/bwconverter/BwConverterStudio';
import { CalendarStudio } from './components/calendar/CalendarStudio';
import { ChartsStudio } from './components/charts/ChartsStudio';
import { DocHighlightStudio } from './components/dochighlight/DocHighlightStudio';
import { FlowStudio } from './components/flow/FlowStudio';
import { FramesStudio } from './components/frames/FramesStudio';
import { KeyframeFxStudio } from './components/keyframefx/KeyframeFxStudio';
import { MapNetworkStudio } from './components/mapnetwork/MapNetworkStudio';
import { MasterVideoStudio } from './components/master/MasterVideoStudio';
import { MinimalTemplatesStudio } from './components/minimaltemplates/MinimalTemplatesStudio';
import { MotionIconsStudio } from './components/motionicons/MotionIconsStudio';
import { ObjectRevealStudio } from './components/objectreveal/ObjectRevealStudio';
import { RaceStoryStudio } from './components/racestory/RaceStoryStudio';
import { ReviewCommentsStudio } from './components/reviewcomments/ReviewCommentsStudio';
import { SliceRiseStudio } from './components/slicerise/SliceRiseStudio';
import { StudioWorkspace } from './components/StudioWorkspace';
import { Text3DStudio } from './components/text3d/Text3DStudio';
import { TextMaskStudio } from './components/textmask/TextMaskStudio';
import {
  AudioDuckingCardPreview,
  BgRemoverCardPreview,
  BRollCardPreview,
  BuildingStudioCardPreview,
  BwConverterCardPreview,
  CalendarCardPreview,
  ChartsCardPreview,
  DocHighlightCardPreview,
  FlowDiagramCardPreview,
  FramesCardPreview,
  KeyframeFxCardPreview,
  MapNetworkCardPreview,
  MasterStudioCardPreview,
  MinimalTemplatesCardPreview,
  MotionIconsCardPreview,
  ObjectRevealCardPreview,
  RaceStoryCardPreview,
  ReviewCommentsCardPreview,
  SliceRiseCardPreview,
  Text3DCardPreview,
  TextMaskCardPreview,
} from './components/ToolCardPreviews';
import { COPY, Lang } from './lib/i18n';
import { MasterProjectProvider, useMasterProject } from './lib/masterProjectContext';
import { MasterAudioTransferTrack } from './types/audioDucking';
import { MasterClipDraft } from './types/masterStudio';

type ActiveView =
  | 'hub'
  | 'master-studio'
  | 'bg-remover'
  | 'broll-animator'
  | 'flow-diagram'
  | 'text-3d'
  | 'screen-frames'
  | 'slice-rise'
  | 'animated-charts'
  | 'animated-calendar'
  | 'map-network'
  | 'motion-icons'
  | 'object-reveal'
  | 'race-story'
  | 'keyframe-fx'
  | 'building-studio'
  | 'text-mask'
  | 'audio-ducking'
  | 'review-comments'
  | 'doc-highlight'
  | 'bw-converter'
  | 'minimal-templates';

function AppShell() {
  const [lang, setLang] = useState<Lang>('en');
  const [activeView, setActiveView] = useState<ActiveView>('master-studio');
  const { addOverlayDraft, addAudioTransferTracks } = useMasterProject();

  const copy = COPY[lang];
  const isRtl = lang === 'ur';

  useEffect(() => {
    document.title =
      lang === 'ur'
        ? `${copy.brand} — ویڈیو اور بی رول اسٹوڈیو`
        : `${copy.brand} — Creator Video & B-Roll Studio`;
  }, [lang, copy.brand]);

  const openView = (view: ActiveView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Called when user clicks "Add to Master Timeline" inside any standalone tool */
  const handleSendToolToMaster = (draft: MasterClipDraft) => {
    addOverlayDraft(draft);
    openView('master-studio');
  };

  /** Called when user imports Voice + Auto-Ducked Background Music into Master Studio's Audio Section */
  const handleSendAudioToMaster = async (tracks: MasterAudioTransferTrack[]) => {
    await addAudioTransferTracks(tracks);
    openView('master-studio');
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar: Strict 3-Zone Contract (Brand — Nav Links — 1 Primary Action) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => openView('hub')}
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandLogo className="w-8 h-8 shadow-xs rounded-[9px]" />
            <span>{copy.brand}</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => openView('hub')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'hub'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.navAllTools}
            </button>
            <button
              type="button"
              onClick={() => openView('master-studio')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'master-studio'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.navMasterTool}
            </button>
            <button
              type="button"
              onClick={() => openView('building-studio')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'building-studio'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.navBuildingStudioTool}
            </button>
            <button
              type="button"
              onClick={() => openView('audio-ducking')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'audio-ducking'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.navAudioDuckingTool}
            </button>
            <button
              type="button"
              onClick={() => openView('review-comments')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'review-comments'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.navReviewCommentsTool}
            </button>
            <button
              type="button"
              onClick={() => openView('doc-highlight')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'doc-highlight'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.navDocHighlightTool}
            </button>
            <button
              type="button"
              onClick={() => openView('bw-converter')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'bw-converter'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.navBwConverterTool}
            </button>
            <button
              type="button"
              onClick={() => openView('minimal-templates')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'minimal-templates'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.navMinimalTemplatesTool}
            </button>
          </nav>

          <div className="shrink-0">
            {activeView === 'hub' ? (
              <button
                type="button"
                onClick={() => openView('master-studio')}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copy.navMasterTool}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openView('hub')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
                <span>{copy.backToHub}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeView === 'hub' && (
          <>
            {/* Hub Hero + Featured Central Master Studio + 10 Tool Cards Grid */}
            <section className="bg-white border-b border-slate-200">
              <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16 space-y-10">
                <div className="max-w-3xl space-y-4">
                  <h1 className="text-[clamp(2rem,3.8vw,3.15rem)] font-bold tracking-tight leading-[1.12] text-slate-900 text-balance">
                    {copy.hubHeroTitle}
                  </h1>
                  <p className="text-base leading-relaxed text-slate-600">
                    {copy.hubHeroSubtitle}
                  </p>
                  <p className="text-xs text-slate-500">{copy.hubHeroMeta}</p>
                </div>

                {/* Featured Central Hub Card: Master Video Studio (All 10 Tools Linked) */}
                <button
                  type="button"
                  onClick={() => openView('master-studio')}
                  className="group w-full text-start grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 items-stretch"
                >
                  <div className="lg:col-span-5">
                    <MasterStudioCardPreview />
                  </div>
                  <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-6">
                    <div className="space-y-3">
                      <h2 className="text-2xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors text-balance">
                        {copy.cardMasterTitle}
                      </h2>
                      <p className="text-sm leading-relaxed text-slate-600">
                        {copy.cardMasterDesc}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                      <span className="text-xs text-slate-500 truncate">{copy.cardMasterMeta}</span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                        <span>{copy.openToolCta}</span>
                        <ArrowRight
                          className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                            isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                          }`}
                        />
                      </span>
                    </div>
                  </div>
                </button>

                {/* Clickable 10 Individual Tool Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
                  {/* Card 1: Bulk Multi-Color Background Remover */}
                  <button
                    type="button"
                    onClick={() => openView('bg-remover')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <BgRemoverCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card1Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card1Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card1Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 2: B-Roll Highlight & Blotch Animator */}
                  <button
                    type="button"
                    onClick={() => openView('broll-animator')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <BRollCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card2Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card2Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card2Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 3: Animated Diagram & Lifecycle B-Roll Maker */}
                  <button
                    type="button"
                    onClick={() => openView('flow-diagram')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <FlowDiagramCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card3Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card3Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card3Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 4: 3D Perspective & Road-Curved Text Studio */}
                  <button
                    type="button"
                    onClick={() => openView('text-3d')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <Text3DCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card4Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card4Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card4Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 5: Animated Screen Frames Studio */}
                  <button
                    type="button"
                    onClick={() => openView('screen-frames')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <FramesCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card5Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card5Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card5Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 6: Building & Object Slice-Rise Animator */}
                  <button
                    type="button"
                    onClick={() => openView('slice-rise')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <SliceRiseCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card6Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card6Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card6Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 7: Animated Graphs & Data Charts Studio */}
                  <button
                    type="button"
                    onClick={() => openView('animated-charts')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <ChartsCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card7Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card7Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card7Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 8: Animated Calendar & Date Reveal Studio (120+ Templates) */}
                  <button
                    type="button"
                    onClick={() => openView('animated-calendar')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <CalendarCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card8Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card8Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card8Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 9: Map Locations & Branch Network B-Roll */}
                  <button
                    type="button"
                    onClick={() => openView('map-network')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <MapNetworkCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card9Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card9Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card9Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 10: 3D Motion Icons Studio (1,670+ Icons) */}
                  <button
                    type="button"
                    onClick={() => openView('motion-icons')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <MotionIconsCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card10Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card10Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card10Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 11: Opening Objects & Media Frames Studio (12 3D Objects) */}
                  <button
                    type="button"
                    onClick={() => openView('object-reveal')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <ObjectRevealCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card11Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card11Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card11Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 12: RaceStory Studio (32 Stickman Animated Data Video Templates) */}
                  <button
                    type="button"
                    onClick={() => openView('race-story')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <RaceStoryCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card12Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card12Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card12Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 13: Keyframe Transitions & Video FX Studio */}
                  <button
                    type="button"
                    onClick={() => openView('keyframe-fx')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <KeyframeFxCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card13Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card13Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card13Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 14: Editable Buildings Studio (Company HQs, Apartments, Houses) */}
                  <button
                    type="button"
                    onClick={() => openView('building-studio')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <BuildingStudioCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card14Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card14Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card14Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 15: Text-Through Zoom Reveal Studio (Text In / Text Out) */}
                  <button
                    type="button"
                    onClick={() => openView('text-mask')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <TextMaskCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card15Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card15Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card15Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 16: Auto Audio Ducking Studio (8 Templates + Master Audio Link) */}
                  <button
                    type="button"
                    onClick={() => openView('audio-ducking')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <AudioDuckingCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card16Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card16Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card16Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 17: Review Comments Motion Studio (Blurred Video BG + Step-by-Step Comments) */}
                  <button
                    type="button"
                    onClick={() => openView('review-comments')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <ReviewCommentsCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card17Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card17Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card17Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 18: Newspaper & Image Sequential Highlight Zoom Studio */}
                  <button
                    type="button"
                    onClick={() => openView('doc-highlight')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <DocHighlightCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card18Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card18Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card18Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 19: Black, White & Gray Video & Image Converter */}
                  <button
                    type="button"
                    onClick={() => openView('bw-converter')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <BwConverterCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card19Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card19Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card19Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Card 20: Minimal Editing Templates Studio (30 Unique Editable Templates) */}
                  <button
                    type="button"
                    onClick={() => openView('minimal-templates')}
                    className="group text-start flex flex-col rounded-2xl border border-slate-200 bg-white hover:border-blue-600 hover:shadow-sm transition-all overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <MinimalTemplatesCardPreview />

                    <div className="flex-1 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                          {copy.card20Title}
                        </h2>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {copy.card20Desc}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-xs text-slate-500 truncate">{copy.card20Meta}</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 whitespace-nowrap shrink-0">
                          <span>{copy.openToolCta}</span>
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${
                              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </section>

            {/* Asymmetric Workflow Capabilities */}
            <section className="py-14 lg:py-18 bg-slate-50">
              <div className="max-w-7xl mx-auto px-6 space-y-8">
                <div className="max-w-2xl space-y-2">
                  <p className="text-xs font-semibold text-blue-600">{copy.capEyebrow}</p>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                    {copy.capTitle}
                  </h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <article className="lg:col-span-7 p-6 rounded-2xl border border-slate-200 bg-white space-y-2.5">
                    <h3 className="text-base font-semibold text-slate-900">{copy.cap01Title}</h3>
                    <p className="text-sm leading-relaxed text-slate-600">{copy.cap01Body}</p>
                  </article>

                  <article className="lg:col-span-5 p-6 rounded-2xl border border-slate-200 bg-white space-y-2.5">
                    <h3 className="text-base font-semibold text-slate-900">{copy.cap02Title}</h3>
                    <p className="text-sm leading-relaxed text-slate-600">{copy.cap02Body}</p>
                  </article>

                  <article className="lg:col-span-5 p-6 rounded-2xl border border-slate-200 bg-white space-y-2.5">
                    <h3 className="text-base font-semibold text-slate-900">{copy.cap03Title}</h3>
                    <p className="text-sm leading-relaxed text-slate-600">{copy.cap03Body}</p>
                  </article>

                  <article className="lg:col-span-7 p-6 rounded-2xl border border-slate-200 bg-white space-y-2.5">
                    <h3 className="text-base font-semibold text-slate-900">{copy.cap04Title}</h3>
                    <p className="text-sm leading-relaxed text-slate-600">{copy.cap04Body}</p>
                  </article>
                </div>
              </div>
            </section>
          </>
        )}

        {/* Central Master Video Studio (All 10 Tools Linked) */}
        {activeView === 'master-studio' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.cardMasterTitle}</span>
              </div>

              <MasterVideoStudio lang={lang} onChangeLang={setLang} copy={copy} />
            </div>
          </section>
        )}

        {/* Active Tool 1: Bulk Background Remover */}
        {activeView === 'bg-remover' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card1Title}</span>
              </div>

              <StudioWorkspace
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 2: B-Roll Highlight & Blotch Animator */}
        {activeView === 'broll-animator' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card2Title}</span>
              </div>

              <BRollStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 3: Animated Diagram & Lifecycle B-Roll Maker */}
        {activeView === 'flow-diagram' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card3Title}</span>
              </div>

              <FlowStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 4: 3D Perspective & Road-Curved Text Studio */}
        {activeView === 'text-3d' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card4Title}</span>
              </div>

              <Text3DStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 5: Animated Screen Frames Studio */}
        {activeView === 'screen-frames' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card5Title}</span>
              </div>

              <FramesStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 6: Building & Object Slice-Rise Animator */}
        {activeView === 'slice-rise' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card6Title}</span>
              </div>

              <SliceRiseStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 7: Animated Graphs & Data Charts Studio */}
        {activeView === 'animated-charts' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card7Title}</span>
              </div>

              <ChartsStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 8: Animated Calendar & Date Reveal Studio (120+ Templates) */}
        {activeView === 'animated-calendar' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card8Title}</span>
              </div>

              <CalendarStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 9: Map Locations & Branch Network B-Roll */}
        {activeView === 'map-network' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card9Title}</span>
              </div>

              <MapNetworkStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 10: 3D Motion Icons Studio (1,670+ Icons) */}
        {activeView === 'motion-icons' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card10Title}</span>
              </div>

              <MotionIconsStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 11: Opening Objects & Media Frames Studio */}
        {activeView === 'object-reveal' && (
          <section className="py-6 lg:py-8">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card11Title}</span>
              </div>

              <ObjectRevealStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 12: RaceStory Studio (32 Animated Stickman Data Video Templates) */}
        {activeView === 'race-story' && (
          <section className="py-5 lg:py-6">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card12Title}</span>
              </div>

              <RaceStoryStudio />
            </div>
          </section>
        )}

        {/* Active Tool 13: Keyframe Transitions & Video FX Studio (Linked with Master Studio) */}
        {activeView === 'keyframe-fx' && (
          <section className="py-5 lg:py-6">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card13Title}</span>
              </div>

              <KeyframeFxStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 14: Editable Buildings Studio (Company HQs, Apartments, Houses) */}
        {activeView === 'building-studio' && (
          <section className="py-5 lg:py-6">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card14Title}</span>
              </div>

              <BuildingStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 15: Text-Through Zoom Reveal Studio (Text In / Text Out) */}
        {activeView === 'text-mask' && (
          <section className="py-5 lg:py-6">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card15Title}</span>
              </div>

              <TextMaskStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 16: Auto Audio Ducking Studio (Linked with Master Studio Audio Section) */}
        {activeView === 'audio-ducking' && (
          <section className="py-5 lg:py-6">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card16Title}</span>
              </div>

              <AudioDuckingStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendAudioToMaster={handleSendAudioToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 17: Review Comments Motion Studio (Blurred Video BG + Step-by-Step Reviews) */}
        {activeView === 'review-comments' && (
          <section className="py-5 lg:py-6">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card17Title}</span>
              </div>

              <ReviewCommentsStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 18: Newspaper & Image Sequential Highlight Zoom Studio */}
        {activeView === 'doc-highlight' && (
          <section className="py-5 lg:py-6">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card18Title}</span>
              </div>

              <DocHighlightStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 19: Black, White & Gray Video & Image Converter Studio */}
        {activeView === 'bw-converter' && (
          <section className="py-5 lg:py-6">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card19Title}</span>
              </div>

              <BwConverterStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}

        {/* Active Tool 20: Minimal Editing Style Templates Studio (30 Unique Editable Templates) */}
        {activeView === 'minimal-templates' && (
          <section className="py-5 lg:py-6">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => openView('hub')}
                  className="hover:text-slate-900 font-medium cursor-pointer"
                >
                  {copy.navAllTools}
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold">{copy.card20Title}</span>
              </div>

              <MinimalTemplatesStudio
                lang={lang}
                onChangeLang={setLang}
                copy={copy}
                onSendToMaster={handleSendToolToMaster}
              />
            </div>
          </section>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 font-bold text-slate-900 text-sm">
              <BrandLogo className="w-5 h-5" />
              <span>{copy.brand}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{copy.footerNote}</span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`cursor-pointer transition-colors ${
                lang === 'en' ? 'font-semibold text-slate-900' : 'hover:text-slate-900'
              }`}
            >
              English
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLang('ur')}
              className={`cursor-pointer transition-colors ${
                lang === 'ur' ? 'font-semibold text-slate-900' : 'hover:text-slate-900'
              }`}
            >
              اردو
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <MasterProjectProvider>
      <AppShell />
    </MasterProjectProvider>
  );
}
