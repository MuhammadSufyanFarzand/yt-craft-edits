export type Lang = 'en' | 'ur';

export interface CopySet {
  brand: string;
  // Hub Navigation & Hero
  navAllTools: string;
  navMasterTool: string;
  navBgTool: string;
  navBRollTool: string;
  navFlowTool: string;
  navText3DTool: string;
  navFramesTool: string;
  navSliceRiseTool: string;
  navChartsTool: string;
  navCalendarTool: string;
  navMapTool: string;
  navIconsTool: string;
  navRaceStoryTool: string;
  navKeyframeFxTool: string;
  navBuildingStudioTool: string;
  navTextMaskTool: string;
  navAudioDuckingTool: string;
  navReviewCommentsTool: string;
  navDocHighlightTool: string;
  navBwConverterTool: string;
  navMinimalTemplatesTool: string;
  backToHub: string;
  hubHeroTitle: string;
  hubHeroSubtitle: string;
  hubHeroMeta: string;
  openToolCta: string;
  // Tool Card 1: Bulk Background Remover
  card1Title: string;
  card1Desc: string;
  card1Meta: string;
  // Tool Card 2: B-Roll Highlight & Blotch Animator
  card2Title: string;
  card2Desc: string;
  card2Meta: string;
  // Tool Card 3: Animated Diagram & Lifecycle B-Roll Maker
  card3Title: string;
  card3Desc: string;
  card3Meta: string;
  // Tool Card 4: 3D Perspective & Road-Curved Text Studio
  card4Title: string;
  card4Desc: string;
  card4Meta: string;
  // Tool Card 5: Animated Screen Frames & Overlay Studio
  card5Title: string;
  card5Desc: string;
  card5Meta: string;
  // Tool Card 6: Building & Object Slice-Rise Animator
  card6Title: string;
  card6Desc: string;
  card6Meta: string;
  // Tool Card 7: Animated Graphs & Data Charts Studio
  card7Title: string;
  card7Desc: string;
  card7Meta: string;
  // Tool Card 8: Animated Calendar & Date Reveal Studio
  card8Title: string;
  card8Desc: string;
  card8Meta: string;
  // Tool Card 9: Map Locations & Branch Network B-Roll Studio
  card9Title: string;
  card9Desc: string;
  card9Meta: string;
  // Central Master Video Studio (All 10 Tools Linked)
  cardMasterTitle: string;
  cardMasterDesc: string;
  cardMasterMeta: string;
  // Tool Card 10: 3D Motion Icons Studio (1,670+ Icons)
  card10Title: string;
  card10Desc: string;
  card10Meta: string;
  // Tool Card 11: Opening Objects & Media Frames Studio
  card11Title: string;
  card11Desc: string;
  card11Meta: string;
  // Tool Card 12: RaceStory Studio (32 Animated Stickman Data Video Templates)
  card12Title: string;
  card12Desc: string;
  card12Meta: string;
  // Tool Card 13: Keyframe Transitions & Video FX Studio (Linked with Master Studio)
  card13Title: string;
  card13Desc: string;
  card13Meta: string;
  // Tool Card 14: Editable Buildings Studio (Company HQs, Apartments, Houses)
  card14Title: string;
  card14Desc: string;
  card14Meta: string;
  // Tool Card 15: Text-Through Zoom Reveal Studio (Text In / Text Out)
  card15Title: string;
  card15Desc: string;
  card15Meta: string;
  // Tool Card 16: Auto Audio Ducking Studio
  card16Title: string;
  card16Desc: string;
  card16Meta: string;
  // Tool Card 17: Review Comments Motion Studio
  card17Title: string;
  card17Desc: string;
  card17Meta: string;
  // Tool Card 18: Newspaper & Image Sequential Highlight Zoom Studio
  card18Title: string;
  card18Desc: string;
  card18Meta: string;
  // Tool Card 19: Black, White & Gray Video & Image Converter
  card19Title: string;
  card19Desc: string;
  card19Meta: string;
  // Tool Card 20: Minimal Editing Style Templates Studio (30 Unique Editable Templates)
  card20Title: string;
  card20Desc: string;
  card20Meta: string;
  // Hub Capabilities / Specs
  capEyebrow: string;
  capTitle: string;
  cap01Title: string;
  cap01Body: string;
  cap02Title: string;
  cap02Body: string;
  cap03Title: string;
  cap03Body: string;
  cap04Title: string;
  cap04Body: string;
  footerNote: string;
  // Bulk BG Remover Studio
  studioLabel: string;
  imagesCount: (n: number) => string;
  selectFolder: string;
  selectImages: string;
  addFolder: string;
  addImages: string;
  exportZip: string;
  exportingZip: string;
  dropHeadline: string;
  dropSubtitle: string;
  dropHint: string;
  loadSamples: string;
  loadingSamples: string;
  dropActiveOverlay: string;
  bgColorTarget: string;
  colorAuto: string;
  colorWhite: string;
  colorGreen: string;
  colorBlue: string;
  colorRed: string;
  colorBlack: string;
  colorCustom: string;
  colorAutoHint: string;
  colorPresetHint: (label: string) => string;
  detectedColorLabel: string;
  removalMode: string;
  edgeFlood: string;
  allWhite: string;
  edgeFloodDesc: string;
  allWhiteDesc: string;
  colorTolerance: string;
  antiHaloDefringe: string;
  edgeFeather: string;
  edgeChoke: string;
  autoCrop: string;
  cropPadding: string;
  resetSettings: string;
  zipExportSection: string;
  zipFolderName: string;
  filenameSuffix: string;
  preserveSubfolders: string;
  toolInspect: string;
  toolSpotErase: string;
  toolEyedropper: string;
  spotEraseHint: string;
  eyedropperHint: string;
  spotsCount: (n: number) => string;
  undoSpot: string;
  clearSpots: string;
  backdropChecker: string;
  backdropDark: string;
  backdropGreen: string;
  backdropSplit: string;
  beforeLabel: string;
  afterLabel: string;
  downloadSingle: string;
  bgRemoved: string;
  queueTitle: string;
  searchPlaceholder: string;
  filterAll: string;
  filterSpotEdited: string;
  clearAll: string;
  removeItem: string;
  exportModalTitle: string;
  exportProcessing: (done: number, total: number) => string;
  exportCompleteTitle: string;
  exportCompleteDesc: (count: number, folder: string, size: string) => string;
  downloadAgain: string;
  close: string;
  // B-Roll Highlight & Blotch Animator Studio
  brollStudioTitle: string;
  brollUploadImage: string;
  brollExportVideo: string;
  brollRecording: (pct: number) => string;
  brollEmptyTitle: string;
  brollEmptySubtitle: string;
  brollTrySample: string;
  brollToolRegion: string;
  brollToolBlotch: string;
  brollToolBrush: string;
  brollToolText: string;
  brollToolSelect: string;
  brollHintRegion: string;
  brollHintBlotch: string;
  brollHintBrush: string;
  brollHintText: string;
  brollHintSelect: string;
  brollColorLabel: string;
  brollOpacity: string;
  brollBlotchSize: string;
  brollBlotchDesign: string;
  brollStyleRandom: string;
  brollStyleWatercolor: string;
  brollStyleSplatter: string;
  brollStyleDab: string;
  brollStyleBleed: string;
  brollOutlineWidth: string;
  brollShowOutline: string;
  brollBlendMode: string;
  brollBlendMultiply: string;
  brollBlendNormal: string;
  brollTimelineSection: string;
  brollAutoStagger: string;
  brollStaggerGap: string;
  brollSceneDuration: string;
  brollAspectLabel: string;
  brollKenBurns: string;
  brollSelectedLayer: string;
  brollStartSec: string;
  brollAnimSec: string;
  brollDeleteLayer: string;
  brollUndoLast: string;
  brollClearMarks: string;
  brollPlay: string;
  brollPause: string;
  brollLoop: string;
  brollTracksEmpty: string;
  brollVideoReadyTitle: string;
  brollVideoReadyDesc: (sec: number, size: string) => string;
  brollDownloadVideo: string;
  // Animated Diagram & Lifecycle B-Roll Studio
  flowToolSelect: string;
  flowToolAddFrame: string;
  flowToolConnect: string;
  flowToolAddText: string;
  flowConnectStep1: string;
  flowConnectStep2: string;
  flowAddFrameHint: string;
  flowAddTextHint: string;
  flowTabEdit: string;
  flowTabStyle: string;
  flowTabBg: string;
  flowUploadFrameImg: string;
  flowChangeFrameImg: string;
  flowRemoveFrameImg: string;
  flowFrameCaption: string;
  flowFrameShape: string;
  flowFrameSize: string;
  flowArrowStyleLabel: string;
  flowCurveBend: string;
  flowTextLayerTitle: string;
  flowTextContent: string;
  flowTextAnimLabel: string;
  flowFontSize: string;
  flowTextColor: string;
  flowTextBgBox: string;
  flowEmptyInspect: string;
  flowVisualTheme: string;
  flowAllShapes: string;
  flowAllArrows: string;
  flowBgModeTitle: string;
  flowBgTransparent: string;
  flowBgChroma: string;
  flowBgSolid: string;
  flowBgGradient: string;
  flowBgImage: string;
  flowBgTransparentNote: string;
  flowUploadBgImg: string;
  flowTemplatesBtn: string;
  flowTemplatesTitle: string;
  flowTemplatesSubtitle: string;
  flowFilterCustom: string;
  flowFilterCount: (n: number) => string;
  flowFrameCountLabel: string;
  flowBorderWidth: string;
  flowArrowThickness: string;
  flowArrowReverse: string;
  flowTextBgColor: string;
  // 3D Perspective & Road-Curved Text Studio
  t3dUploadImage: string;
  t3dUploadVideo: string;
  t3dAddLayer: string;
  t3dExportPng: string;
  t3dExportVideo: string;
  t3dTab3D: string;
  t3dTabFonts: string;
  t3dTabMotion: string;
  t3dNoSelection: string;
  t3dScenePresets: string;
  t3dCurveBend: string;
  t3dPitch: string;
  t3dYaw: string;
  t3dRoll: string;
  t3dExtrude: string;
  t3dPerspective: string;
  t3dSpacing: string;
  t3dShadow: string;
  t3dFontFamily: string;
  t3dColorStyles: string;
  t3dFaceColor: string;
  t3dGradient: string;
  t3dGradient2: string;
  t3dSideColor: string;
  t3dOutlineColor: string;
  t3dGlowColor: string;
  t3dNeonGlow: string;
  t3dAnimRoad: string;
  t3dAnimRise: string;
  t3dMotionDrift: string;
  t3dMotionDriftHint: string;
  // Animated Screen Frames & Overlay Studio
  frTemplatesBtn: string;
  frTemplatesTitle: string;
  frTemplatesSubtitle: string;
  frBlankTemplate: string;
  frBlankTemplateDesc: string;
  frAddFrame: string;
  frBgTransparentShort: string;
  frBgColorShort: string;
  frExportVideo: string;
  frTabSize: string;
  frTabMedia: string;
  frTabMotion: string;
  frNoSelection: string;
  frQuickSizes: string;
  frWidth: string;
  frHeight: string;
  frLength: string;
  frFrameStyle: string;
  frRadius: string;
  frBorder: string;
  frBorderColor: string;
  frShadow: string;
  frRotation: string;
  frCaptionToggle: string;
  frMediaSource: string;
  frMediaFit: string;
  frFitAutoFill: string;
  frFitInside: string;
  frFitStretch: string;
  frZoomLevel: string;
  frZoomOutBtn: string;
  frZoomInBtn: string;
  frZoomMotion: string;
  frMotionStatic: string;
  frMotionZoomIn: string;
  frMotionZoomOut: string;
  frMotionCustom: string;
  frFocalPan: string;
  frVideoControls: string;
  frVideoOffset: string;
  frVideoSpeed: string;
  frVideoLoop: string;
  frTransitionIn: string;
  frTransLeft: string;
  frTransRight: string;
  frTransTop: string;
  frTransBottom: string;
  frTransSlowFade: string;
  frTransSlowWipe: string;
  frTransZoom: string;
  frAnimInDur: string;
  frTransitionOut: string;
  frAddText: string;
  frModeMoveFrame: string;
  frModeAdjustMedia: string;
  frDropMediaHint: string;
  frFlipH: string;
  frFlipV: string;
  frTextInspectorTitle: string;
  frTextBgOpacity: string;
  frSelectFrameBarHint: string;
  // Building & Object Slice-Rise Animator
  srUploadObject: string;
  srAutoSlices: string;
  srManualCut: string;
  srTabCut: string;
  srTabEffects: string;
  srTabScene: string;
  srPresets: string;
  srSliceCount: string;
  srManualCutsLabel: string;
  srManualCutHint: string;
  srAutoSliceHint: string;
  srAnimStyle: string;
  srStyleTelescope: string;
  srStyleCompress: string;
  srStyleDrop: string;
  srStyleWeave: string;
  srOrder: string;
  srEasing: string;
  srRiseSpeed: string;
  srWaveOverlap: string;
  srCollapseDepth: string;
  srClipAtGround: string;
  srReverseExit: string;
  srShowGuides: string;
  srEffectsHint: string;
  srFxDust: string;
  srFxSmoke: string;
  srFxSparks: string;
  srFxShockwave: string;
  srFxSeamGlow: string;
  srFxCameraShake: string;
  srIntensity: string;
  srAutoCutoutObj: string;
  srObjectScale: string;
  srGroundLine: string;
  srViewCollapsed: string;
  srPlayRise: string;
  srCutShape: string;
  srShapeStraight: string;
  srShapeSlant: string;
  srShapeAlternate: string;
  srShapeWave: string;
  srShapeZigzag: string;
  srCutAngle: string;
  srConvertToCustom: string;
  srCutToolLine: string;
  srCutToolFreehand: string;
  srCutPosLabel: string;
  srCutTiltLabel: string;
  srAddAngledCut: string;
  srTabSelect: string;
  srSelectBuildingBtn: string;
  srStep1BgTitle: string;
  srStep2SelectTitle: string;
  srToolMagicClick: string;
  srToolLasso: string;
  srToolBox: string;
  srSelectHintClick: string;
  srSelectHintLasso: string;
  srSelectHintBox: string;
  srKeepRestScene: string;
  srSoloSelected: string;
  srClearSelection: string;
  srSelectedReady: string;
  srProceedToCut: string;
  srWholeSceneActive: string;
  srStep1Short: string;
  srStep2Short: string;
  srStep3Short: string;
  srStep4Short: string;
  srDoneNext: string;
  srDonePlay: string;
  srBackStep: string;
  srMoveHint: string;
  srResetPos: string;
  srOptionalBgLabel: string;
  srOptionalShadowLabel: string;
  srSelectedSize: string;
  srMoveOffsetX: string;
  srMoveOffsetY: string;
  srStyleYtVideo: string;
  srStyleYtShorts: string;
  srAutoFitLabel: string;
  // Animated Graphs & Data Charts Studio
  chTabData: string;
  chTabStyle: string;
  chTabMotion: string;
  chGraphType: string;
  chTypeBarV: string;
  chTypeBarH: string;
  chTypeLine: string;
  chTypeArea: string;
  chTypeDonut: string;
  chTypeVersus: string;
  chStagesTitle: string;
  chAddStage: string;
  chStageName: string;
  chStageTime: string;
  chCategoriesTitle: string;
  chAddCategory: string;
  chStartVal: string;
  chTargetVal: string;
  chStageVal: string;
  chUploadBarImg: string;
  chChangeBarImg: string;
  chRemoveBarImg: string;
  chBarColor: string;
  chChartTitle: string;
  chChartSubtitle: string;
  chShowTitle: string;
  chShowStageBadge: string;
  chNumberFormat: string;
  chPrefix: string;
  chSuffix: string;
  chScaleMode: string;
  chScaleOverall: string;
  chScaleDynamic: string;
  chScaleCustom: string;
  chCustomMax: string;
  chImageSettings: string;
  chImgPlaceTip: string;
  chImgPlaceInside: string;
  chImgPlaceAxis: string;
  chImgShapeCircle: string;
  chImgShapeRounded: string;
  chImgShapeSquare: string;
  chImgSize: string;
  chBarRadius: string;
  chBarWidth: string;
  chLineWidth: string;
  chValueSize: string;
  chShowNumbers: string;
  chShowGrid: string;
  chShowAxes: string;
  chShowLegend: string;
  chBarGradient: string;
  chBarShadow: string;
  chAutoSortRace: string;
  chEasingLabel: string;
  chStaggerDelay: string;
  chAddKeyframeHere: string;
  chTimelineHint: string;
  chBgDark: string;
  chBgLight: string;
  chComparisonCount: string;
  chClickToEditHint: string;
  chEditingTitleBanner: string;
  chEditingStageBanner: string;
  // Animated Calendar & Date Reveal Studio (120+ Templates)
  calBrowseAll: string;
  calTabTemplates: string;
  calTabDateText: string;
  calTabStyleBg: string;
  calSearchPlaceholder: string;
  calCatAll: string;
  calNoMatches: string;
  calTargetDate: string;
  calTodayBtn: string;
  calDayLabel: string;
  calMonthLabel: string;
  calYearLabel: string;
  calStartDateLabel: string;
  calStartShort: string;
  calTargetShort: string;
  calAutoStartHelper: string;
  calStartAuto: string;
  calStartCustom: string;
  calStartDateHint: string;
  calCustomTextTitle: string;
  calHeadlineLabel: string;
  calSubtitleLabel: string;
  calShowToggle: string;
  calDateFormatLabel: string;
  calShowWeekday: string;
  calShowYear: string;
  calAccentColor: string;
  calScaleSize: string;
  calTimelineTiming: string;
  calRevealSpeed: string;
  calExitAnim: string;
  calBgTemplate: string;
  calClickHint: string;
  calGalleryTitle: string;
  calGallerySubtitle: string;
  // Map Locations & Branch Network B-Roll Studio
  mapToolSelect: string;
  mapToolAddPin: string;
  mapToolConnect: string;
  mapUploadCustom: string;
  mapTabMap: string;
  mapTabLocations: string;
  mapTabConnections: string;
  mapPresetsTitle: string;
  mapStyleTitle: string;
  mapCustomUploaded: string;
  mapDimLabel: string;
  mapVignetteLabel: string;
  mapArrivalRipple: string;
  mapAddLocationBtn: string;
  mapClickToDrop: string;
  mapSelectedLoc: string;
  mapLocName: string;
  mapLocSub: string;
  mapRoleMain: string;
  mapRoleBranch: string;
  mapSignStyle: string;
  mapUploadMarkerLogo: string;
  mapSignColor: string;
  mapSignSize: string;
  mapRadarPulse: string;
  mapShowPinLabel: string;
  mapConnectFromHere: string;
  mapSelectLocHint: string;
  mapAllLocations: string;
  mapPlayPattern: string;
  mapModeSequential: string;
  mapModeSimultaneous: string;
  mapModeWave: string;
  mapModeCustom: string;
  mapQuickConnect: string;
  mapConnectHqAll: string;
  mapChainAll: string;
  mapArrowSpeed: string;
  mapTravelerHead: string;
  mapRouteTag: string;
  mapAllConnections: string;
  mapNoConnections: string;
  mapHintSelect: string;
  mapHintAddPin: string;
  mapHintConnectStep1: string;
  mapHintConnectStep2: string;
  mapSetCentralBtn: string;
  mapIsCentralBadge: string;
  mapCentralPointLabel: string;
  mapRadiateFromCentral: string;
  mapAutoConnectCentral: string;
  mapDateRangeTitle: string;
  mapStartDate: string;
  mapEndDate: string;
  mapDateStyleLabel: string;
  mapDatePosLabel: string;
  mapShowDaysLabel: string;
  // 3D Motion Icons Studio (1,670+ Icons)
  icoBrowseAll: string;
  icoTabIcons: string;
  icoTabMotion: string;
  icoTabMaterial: string;
  icoSearchPlaceholder: string;
  icoFoundLabel: string;
  icoAutoStyleToggle: string;
  icoNoMatches: string;
  icoLoadMore: string;
  icoMotionStyleLabel: string;
  ico3DGeometryLabel: string;
  icoDepth3D: string;
  icoTiltX: string;
  icoTiltY: string;
  icoSizeLabel: string;
  icoSpeedLabel: string;
  icoFxTitle: string;
  icoNoFxBtn: string;
  icoFxPresetsLabel: string;
  icoFxCustomMixLabel: string;
  icoFxIntensity: string;
  icoFxShadow: string;
  icoFxRings: string;
  icoFxParticles: string;
  icoFxSheen: string;
  icoFxGlow: string;
  icoFxLightning: string;
  icoFxOrbitRings: string;
  icoFxRays: string;
  icoFxFireEmbers: string;
  icoFxRadar: string;
  icoFxConfetti: string;
  icoFxHud: string;
  icoCaptionTitle: string;
  icoMaterialLabel: string;
  icoPlateLabel: string;
  icoColorLabel: string;
  icoStrokeLabel: string;
  icoGalleryTitle: string;
  icoGallerySubtitle: string;
  // Central Master Video Studio
  msSendToTimeline: string;
  msImportVideo: string;
  msImportMusic: string;
  msImportOverlay: string;
  msExportFinal: string;
  msTabTools: string;
  msTabMedia: string;
  msTabLayer: string;
  msToolsHeading: string;
  msToolsSubtext: string;
  msTransparentReady: string;
  msBRollClipTag: string;
  msQuickExtras: string;
  msAddQuickText: string;
  msMainVideosLabel: string;
  msNoVideoHint: string;
  msVolumeLabel: string;
  msMusicTracksLabel: string;
  msNoMusicHint: string;
  msBackdropAndLength: string;
  msTotalDuration: string;
  msSelectLayerHint: string;
  msTransparentBgToggle: string;
  msTransparentBgDesc: string;
  msTimingSection: string;
  msMoveToPlayhead: string;
  msQuickPlacement: string;
  msLayerOrder: string;
  msBringUp: string;
  msSendDown: string;
  msAddedToast: string;
  msEmptyTitle: string;
  msEmptyDesc: string;
  msStageDragHint: string;
  msAddToolAtPlayhead: string;
  msOverlayTrackEmpty: string;
  msVideoTrackEmpty: string;
  msAudioTrackEmpty: string;
  msExportReadyTitle: string;
  msModalHint: (tc: string) => string;
  msBackToTimeline: string;
  // Opening Objects & Media Frames Studio (12 Objects)
  orTabObjects: string;
  orTabMedia: string;
  orTabMotion: string;
  orUploadScreenMedia: string;
  orUploadLeftPageMedia: string;
  orUsingBuiltInDemo: string;
  orResetToDemo: string;
  orCatAll: string;
  orCatTech: string;
  orCatPrint: string;
  orCatCinema: string;
  orFinishLabel: string;
  orAccentLabel: string;
  orPrimaryMediaTitle: string;
  orSecondaryMediaTitle: string;
  orMediaFitLabel: string;
  orMediaZoomLabel: string;
  orMediaPanX: string;
  orMediaPanY: string;
  orRealismLabel: string;
  orScreenGlare: string;
  orScreenGlow: string;
  orDropShadow: string;
  orLabelTextSection: string;
  orShowCoverLabel: string;
  orTitlePlaceholder: string;
  orSubtitlePlaceholder: string;
  orTimingSection: string;
  orClosedDelay: string;
  orOpenSpeed: string;
  orCloseAtEnd: string;
  orEasingLabel: string;
  orEaseSmooth: string;
  orEaseSpring: string;
  orEaseDramatic: string;
  orEaseSnappy: string;
  orCameraLabel: string;
  orCamStatic: string;
  orCamPushIn: string;
  orCamOrbit: string;
  orCamZoomScreen: string;
  orObjectSize: string;
  orVerticalPos: string;
  orPhaseClosed: string;
  orPhaseOpening: string;
  orPhasePlaying: string;
  orPhaseClosing: string;
  orDragPanHint: string;
  orCatNewspapers: string;
  orFullScreenBtn: string;
  orResetPositionBtn: string;
  orPositionX: string;
  orPaperBgTitle: string;
  orPaperPreset: string;
  orPaperCustomColor: string;
  orPaperTransparent: string;
  orSceneBgQuickLabel: string;
}

export const COPY: Record<Lang, CopySet> = {
  en: {
    brand: 'YT Craft Edits',
    navAllTools: 'All Tools',
    navMasterTool: 'Master Video Studio',
    navBgTool: 'Background Remover',
    navBRollTool: 'B-Roll Blotches',
    navFlowTool: 'Diagram B-Roll',
    navText3DTool: '3D Road Text',
    navFramesTool: 'Screen Frames',
    navSliceRiseTool: 'Slice & Rise',
    navChartsTool: 'Animated Graphs',
    navCalendarTool: '120+ Calendars',
    navMapTool: 'Map Network',
    navIconsTool: '1,670+ 3D Icons',
    navRaceStoryTool: 'RaceStory Studio',
    navKeyframeFxTool: 'Keyframe FX',
    navBuildingStudioTool: 'Buildings Studio',
    navTextMaskTool: 'Text Zoom',
    navAudioDuckingTool: 'Audio Ducking',
    navReviewCommentsTool: 'Review Comments',
    navDocHighlightTool: 'Highlight Zoom',
    navBwConverterTool: 'B&W Converter',
    navMinimalTemplatesTool: 'Minimal Templates',
    backToHub: 'All Tools',
    hubHeroTitle: 'Browser-native visual tools for cartoon & video creators.',
    hubHeroSubtitle:
      'Pick a tool card below to launch its full workspace. Remove bulk backgrounds, animate ink blotches, build lifecycle diagrams, add 3D road text, animate transparent screen frames, or slice buildings into rising floors with dust & impact effects.',
    hubHeroMeta: 'Runs 100% locally in your browser · No uploads · Free lossless exports',
    openToolCta: 'Open Tool',
    card1Title: 'Bulk Background Remover',
    card1Desc:
      'Drop entire folders of cartoon images with White, Green, Blue, Red, or any custom background color. Strips halos cleanly and downloads all transparent PNGs in one ZIP folder.',
    card1Meta: 'Auto · White · Green · Blue · Red · Folder ZIP',
    card2Title: 'B-Roll Highlight & Blotch Animator',
    card2Desc:
      'Upload an image or map, draw outlines around areas to fill with translucent color, click to stamp 4 realistic blotch styles, add animated timeline text, and export B-roll video.',
    card2Meta: 'Outline Fill · 4 Blotches · Timeline Text · Video',
    card3Title: 'Animated Diagram & Lifecycle B-Roll',
    card3Desc:
      'Connect image frames with animated arrows using circular lifecycle and explainer templates—or draw your own layout. Customize timeline text and export with transparent, chroma-green, or custom backgrounds.',
    card3Meta: 'Templates & Custom · Arrows · Remove BG · Text',
    card4Title: '3D Perspective & Road Text Studio',
    card4Desc:
      'Place curved 3D extruded text along winding roads, or project ground text onto top-down drone shots. Works on both Images & Videos with 8 bold fonts, 10 color styles, and timeline motion.',
    card4Meta: 'Images & Videos · Road Curve · Drone Ground · 8 Fonts',
    card5Title: 'Animated Screen Frames Studio',
    card5Desc:
      'Animate resizable image & video frames gliding in from left, right, top, bottom, or slow cinematic reveals. Auto-fill, zoom in/out, pan inside each frame, add custom text, and export on transparent or colored backgrounds.',
    card5Meta: 'Transparent Default · Image & Video · Zoom · Text',
    card6Title: 'Building & Object Slice-Rise Animator',
    card6Desc:
      'Cut any skyscraper, tower, or object into 2–40 floors (or click custom cut lines), push pieces down to the base, and animate them rapidly rising upward with dust clouds, smoke, sparks, shockwaves, and camera shake.',
    card6Meta: '2–40 Floor Slices · Click-to-Cut · Dust & Sparks FX · Video',
    card7Title: 'Animated Graphs & Data Charts Studio',
    card7Desc:
      'Animate rising and falling bar charts, bar races, line/area trends, donuts, and VS comparisons on a multi-stage timeline. Set custom target numbers (like 10,000 vs 90,000), customize colors, add images inside each bar, and export in YouTube 16:9 or Shorts 9:16.',
    card7Meta: 'Bar · Race · Line · Donut · Bar Images · 16:9 & Shorts',
    card8Title: 'Animated Calendar & Date Reveal Studio',
    card8Desc:
      'Choose from 120 animated calendar & date templates—full month grids with hand-drawn red circles, fast counting & rolling numbers that lock onto your target date, split-flaps, tear-off desk pages, and timeline strips. Set any custom date & text and export in 16:9 or Shorts 9:16.',
    card8Meta: '120 Templates · Circle Reveal · Fast Roll · Full Grid · Timeline',
    card9Title: 'Map Locations & Branch Network B-Roll',
    card9Desc:
      'Upload any map or pick a built-in world/city map, drop multiple location signs (Main HQ, Branches, Pins, Flags, Warehouses, or custom logos), and draw animated route arrows between them—running one-by-one or all simultaneously on a B-roll timeline.',
    card9Meta: 'Custom Map · 10 Signs · Draw Arrows · 1-by-1 & Simultaneous · Video',
    cardMasterTitle: 'Master Video Studio (All 11 Tools Combined)',
    cardMasterDesc:
      'Your central multi-track video timeline linking every tool in YT Craft Edits. Import your main video & music (or create from scratch without a video), launch any tool—Opening Laptops/Books/Phones, 3D Icons, Calendars, Graphs, Maps, 3D Text, Diagrams, Frames, Slice-Rise, Blotches, or Cutouts—and layer them transparently right on top of your video.',
    cardMasterMeta: 'Video + Music Tracks · All 11 Tools Linked · Transparent Overlays · Full Export',
    card10Title: '3D Motion Icons Studio (1,670+ Icons)',
    card10Desc:
      'Browse 1,670+ animated 3D icons—Question Marks, every type of Warning & Hazard, Plot Twists, Budgets & Money, Magnifying Zoom, Ultra Bolts, Crowns, and everyday creator symbols—rendered with true 3D depth, 14 3D motions, 8 materials, and transparent alpha video export.',
    card10Meta: '1,670+ Icons · True 3D Motion · Warnings & Twist · Alpha WebM',
    card11Title: 'Opening Objects & Newspaper Frames Studio',
    card11Desc:
      'Animate 17 physical objects & 6 Newspaper editions—Laptop lid opening, Desktop PC boot, Hardcover Book, Smartphone, Classic Broadsheet, Breaking Tabloid, Vintage Gazette, Double-Page Spread, Financial Press, Modern Press, TV, Envelope, Billboard & Polaroid—with your Video or Image inside, drag anywhere, Auto-Fill Full Screen, and custom or transparent backgrounds.',
    card11Meta: '17 Objects · 6 Newspapers · Drag & Auto-Fill · Transparent BG',
    card12Title: 'RaceStory Studio (32 Stickman Video Templates)',
    card12Desc:
      'Turn any year-by-year spreadsheet or Excel table into an animated explainer video with 32 modular templates—Mountain Climb, Ladder Climb, Race Track, City Skyline, Money Pile, Sports Scoreboard & more—custom stickman characters, event zoom pauses, Web Audio SFX, and 16:9 / 9:16 video export.',
    card12Meta: '32 Templates · Excel Grid · Stickmen · Event Zoom · Video Export',
    card13Title: 'Keyframe Transitions & Video FX Studio',
    card13Desc:
      'Build 5 VN-style keyframe video effects & transitions with live timeline diamonds: Smooth Zoom In/Out, Fade In/Out, Seamless Crossfade Transition, Soft-Feathered Linear Mask Wipe (with 1.5s overlay crop), and Ghost Flicker Transition—linked directly into Master Video Studio.',
    card13Meta: 'Smooth Zoom · Fade · Seamless · Linear Mask · Ghost · Linked to Master',
    card14Title: 'Editable Buildings Studio (HQ, Apartments & Houses)',
    card14Desc:
      'Pick from 12 complete editable buildings—Company HQs, Apartments, and Small Houses. Click any window to toggle lights ON/OFF, click the entrance door to open/close, edit the company name, mount an exterior logo, change or make the background transparent, and export as PNG image or animated timeline video.',
    card14Meta: '12 Buildings · Click Lights & Door · Name & Logo · PNG & Timeline',
    card15Title: 'Text-Through Zoom Reveal Studio (Text In / Out)',
    card15Desc:
      'Set any bold text (like 2023) and pick an image or video inside it. Smoothly zoom straight through the letters to reveal the full-screen image (Text Out), pull the full image back inside the text (Text In), or run a full round-trip—linked directly into Master Video Studio.',
    card15Meta: 'Text Out · Text In · Round-Trip · Auto Letter Lock · Linked to Master',
    card16Title: 'Auto Audio Ducking Studio (8 Templates)',
    card16Desc:
      'Upload your original voiceover and background music to automatically duck the music whenever you speak. Pick from 8 ducking style templates (YouTube Documentary, Podcast, Cinematic Swell, Shorts Punch, Radio DJ, Smart EQ Vocal Pocket, Gaming, Soft ASMR), preview live with waveform curves, and send both Voice and Ducked Music straight to Master Studio Audio.',
    card16Meta: 'Auto Ducking · 8 Templates · Vocal Pocket EQ · WAV & Master Audio Link',
    card17Title: 'Review Comments Motion Studio (12 Templates)',
    card17Desc:
      'Upload any video to automatically blur the background while step-by-step review comments glide across the screen—or flood and cover the entire screen rapidly. Every commenter gets a unique blurred DP and blurred name by default, with 100% editable review text, 12 motion templates, and smooth 60fps export.',
    card17Meta: 'Blurred Video BG · Step-by-Step & Full Screen Flood · Blurred DP & Name · 12 Templates',
    card18Title: 'Newspaper & Image Highlight Zoom Studio',
    card18Desc:
      'Upload any newspaper clipping, article, or image and highlight or underline key lines in different colors. Camera smoothly zooms from your first highlight directly to your next in exact sequence (e.g., Line 1 smoothly gliding straight to Line 10).',
    card18Meta: 'Multi-Color Highlights · Underline & Box · Sequence #1→#10 Smooth Zoom · 60fps Video',
    card19Title: 'Black, White & Gray Video & Image Converter',
    card19Desc:
      'Convert any video or image into crisp black, white, and gray format. Switch between smooth grayscale, 3-tone Black/Gray/White, Cinema Noir, Silver Film, and Red Filter looks with live split comparison, audio preservation, and full-res export.',
    card19Meta: 'Video & Image · Black, White & Gray · 3-Tone & Grayscale · Keep Audio',
    card20Title: 'Minimal Editing Full Video Templates (30–60s)',
    card20Desc:
      'Browse 29 non-repeating full-length minimal motion video templates—including 9 exact-match reference packs (Editorial Collage, Cream Branding, Brain System 1/2, Forex Film Noir, Kinetic Cooking, Cobalt Posters, Fintech Promo, Bento OS Dashboard, Warm Peach Case Study) across 30–45s & 55–60s.',
    card20Meta: '29 Full Video Templates · 9 Exact Ref Styles · 30–45s & 55–60s · 100% Editable',
    capEyebrow: 'Twenty Focused Production Tools',
    capTitle: 'Built for fast visual production without heavy desktop software.',
    cap01Title: '01. Multi-Color Bulk Cutouts',
    cap01Body:
      'Remove White, Chroma Green, Blue, Red, Black, or Eyedropper colors across nested folders while keeping interior white eyes and matching colors intact.',
    cap02Title: '02. Drawn Outline + Translucent Fill',
    cap02Body:
      'Trace around any country, building, or subject on an image and apply a clean translucent highlight color that animates in smoothly.',
    cap03Title: '03. Click-to-Stamp Ink Blotches',
    cap03Body:
      'Click multiple spots across an image to drop organic translucent color blotches that stagger automatically across your timeline.',
    cap04Title: '04. Timeline-Driven B-Roll Recording',
    cap04Body:
      'Drag cues along the timeline, preview with optional slow Ken Burns camera zoom, and record a ready-to-edit B-roll video clip straight from your browser.',
    footerNote: 'All image and video processing runs locally in your browser. Files never leave your device.',
    studioLabel: 'Bulk Background Remover',
    imagesCount: (n) => (n === 1 ? '1 image' : `${n} images`),
    selectFolder: 'Select Folder',
    selectImages: 'Select Images',
    addFolder: 'Add Folder',
    addImages: 'Add Images',
    exportZip: 'Export Folder ZIP',
    exportingZip: 'Exporting ZIP...',
    dropHeadline: 'Drop a folder of solid-background cartoons',
    dropSubtitle:
      'Works with White, Green, Blue, Red, Black, or any custom background color. Preserves subfolders and packages every transparent PNG into one ZIP archive.',
    dropHint: 'PNG, JPG, WebP, SVG · Preserves nested folders · Runs locally in browser',
    loadSamples: 'Try 6 Multi-Color Sample Cartoons',
    loadingSamples: 'Generating samples...',
    dropActiveOverlay: 'Drop folders or images to add to batch',
    bgColorTarget: 'Background Color to Remove',
    colorAuto: 'Auto',
    colorWhite: 'White',
    colorGreen: 'Green',
    colorBlue: 'Blue',
    colorRed: 'Red',
    colorBlack: 'Black',
    colorCustom: 'Custom',
    colorAutoHint: 'Automatically detects each image’s outer background color (white, green, blue, red, etc.).',
    colorPresetHint: (label) => `Removes ${label} backgrounds while automatically locking to each image’s exact shade.`,
    detectedColorLabel: 'Keyed',
    removalMode: 'Removal Mode',
    edgeFlood: 'Edge Flood-Fill',
    allWhite: 'Global Color',
    edgeFloodDesc: 'Removes connected outer background only; keeps matching colors inside outlines safe.',
    allWhiteDesc: 'Removes matching color pixels everywhere, including enclosed holes inside outlines.',
    colorTolerance: 'Color Tolerance',
    antiHaloDefringe: 'Anti-Halo & De-Spill',
    edgeFeather: 'Edge Smoothness',
    edgeChoke: 'Edge Trim (px)',
    autoCrop: 'Auto-Trim Transparent Margin',
    cropPadding: 'Trim Padding (px)',
    resetSettings: 'Reset Defaults',
    zipExportSection: 'ZIP Folder Output',
    zipFolderName: 'Folder Name Inside ZIP',
    filenameSuffix: 'Filename Suffix (optional)',
    preserveSubfolders: 'Keep original subfolders',
    toolInspect: 'Inspect',
    toolSpotErase: 'Spot Erase',
    toolEyedropper: 'Pick Color',
    spotEraseHint: 'Click any enclosed background gap (e.g. handle or arm loop) to make it transparent.',
    eyedropperHint: 'Click anywhere on the background in the image to sample and remove that exact color.',
    spotsCount: (n) => (n === 1 ? '1 spot erased' : `${n} spots erased`),
    undoSpot: 'Undo',
    clearSpots: 'Clear Spots',
    backdropChecker: 'Checker',
    backdropDark: 'Dark',
    backdropGreen: 'Green',
    backdropSplit: 'Split',
    beforeLabel: 'Original',
    afterLabel: 'Transparent',
    downloadSingle: 'Save PNG',
    bgRemoved: 'removed',
    queueTitle: 'Batch Queue',
    searchPlaceholder: 'Filter by filename...',
    filterAll: 'All',
    filterSpotEdited: 'Spot Edited',
    clearAll: 'Clear All',
    removeItem: 'Remove',
    exportModalTitle: 'Building Transparent ZIP Folder',
    exportProcessing: (done, total) => `Processing ${done} of ${total} images`,
    exportCompleteTitle: 'ZIP Folder Ready',
    exportCompleteDesc: (count, folder, size) =>
      `${count} transparent PNGs saved inside "${folder}/" (${size}).`,
    downloadAgain: 'Download ZIP Again',
    close: 'Done',
    brollStudioTitle: 'B-Roll Highlight & Blotch Animator',
    brollUploadImage: 'Upload Image',
    brollExportVideo: 'Record B-Roll Video',
    brollRecording: (pct) => `Recording ${pct}%`,
    brollEmptyTitle: 'Upload an image to animate highlights & blotches',
    brollEmptySubtitle:
      'Draw outlines around regions to fill them with translucent color, or click different spots to stamp paint blotches along a timeline and export a B-roll video clip.',
    brollTrySample: 'Or start with a built-in sample:',
    brollToolRegion: 'Outline Fill',
    brollToolBlotch: 'Click Blotch',
    brollToolBrush: 'Marker',
    brollToolText: 'Add Text',
    brollToolSelect: 'Select & Move',
    brollHintRegion: 'Drag around any region on the image to draw an outline — releasing closes and fills it with translucent color.',
    brollHintBlotch: 'Click anywhere on the image to stamp organic color blotches; each click auto-schedules onto the timeline.',
    brollHintBrush: 'Drag across text or paths to paint an animated translucent highlighter stroke.',
    brollHintText: 'Click anywhere on the image to place customizable timeline-animated text, then edit its words and style.',
    brollHintSelect: 'Click a timeline clip or mark on the canvas to adjust its color, text, position, or timing.',
    brollColorLabel: 'Highlight Color',
    brollOpacity: 'Transparency / Opacity',
    brollBlotchSize: 'Blotch Size',
    brollBlotchDesign: 'Blotch Design',
    brollStyleRandom: 'Random Mix',
    brollStyleWatercolor: 'Watercolor',
    brollStyleSplatter: 'Ink Splatter',
    brollStyleDab: 'Brush Dab',
    brollStyleBleed: 'Ink Bleed',
    brollOutlineWidth: 'Line Thickness',
    brollShowOutline: 'Show animated border line',
    brollBlendMode: 'Color Blend',
    brollBlendMultiply: 'Multiply (Ink-Safe)',
    brollBlendNormal: 'Normal',
    brollTimelineSection: 'Timeline & Camera',
    brollAutoStagger: 'Auto-stagger new clicks',
    brollStaggerGap: 'Step between marks',
    brollSceneDuration: 'Clip Length',
    brollAspectLabel: 'Video Frame',
    brollKenBurns: 'Slow cinematic zoom',
    brollSelectedLayer: 'Selected Mark',
    brollStartSec: 'Appear At',
    brollAnimSec: 'Anim Speed',
    brollDeleteLayer: 'Delete Mark',
    brollUndoLast: 'Undo',
    brollClearMarks: 'Clear All',
    brollPlay: 'Play',
    brollPause: 'Pause',
    brollLoop: 'Loop',
    brollTracksEmpty: 'Draw an outline or click spots on the image to add cues to the timeline.',
    brollVideoReadyTitle: 'B-Roll Video Exported',
    brollVideoReadyDesc: (sec, size) =>
      `Your ${sec}s timeline B-roll clip has been recorded (${size}).`,
    brollDownloadVideo: 'Download Video Again',
    flowToolSelect: 'Select / Drag',
    flowToolAddFrame: 'Add Frame',
    flowToolConnect: 'Connect Arrow',
    flowToolAddText: 'Add Text',
    flowConnectStep1: 'Step 1: Click the starting image frame on the canvas.',
    flowConnectStep2: 'Step 2: Click the target image frame to connect an animated arrow.',
    flowAddFrameHint: 'Click anywhere on the canvas to place a new image frame on the timeline.',
    flowAddTextHint: 'Click anywhere on the canvas to drop a customizable animated text layer.',
    flowTabEdit: 'Edit',
    flowTabStyle: 'Style',
    flowTabBg: 'Background',
    flowUploadFrameImg: 'Upload Image into Frame',
    flowChangeFrameImg: 'Replace Frame Image',
    flowRemoveFrameImg: 'Remove image (use icon)',
    flowFrameCaption: 'Frame Label / Caption',
    flowFrameShape: 'Frame Shape',
    flowFrameSize: 'Frame Size',
    flowArrowStyleLabel: 'Arrow Line Style',
    flowCurveBend: 'Arrow Curve Bend',
    flowTextLayerTitle: 'Timeline Text Layer',
    flowTextContent: 'Text Content',
    flowTextAnimLabel: 'Text Animation',
    flowFontSize: 'Font Size',
    flowTextColor: 'Text Color',
    flowTextBgBox: 'Label Box',
    flowEmptyInspect: 'Click any image frame, arrow, or text layer on the canvas or timeline to customize it.',
    flowVisualTheme: 'Visual Theme Preset',
    flowAllShapes: 'Apply Frame Shape to All',
    flowAllArrows: 'Apply Line Style to All',
    flowBgModeTitle: 'Video Background Mode',
    flowBgTransparent: 'Remove Background (Transparent WebM)',
    flowBgChroma: 'Chroma Key Green (#00FF00)',
    flowBgSolid: 'Solid Custom Color',
    flowBgGradient: 'Studio Gradient',
    flowBgImage: 'Custom Background Image',
    flowBgTransparentNote: 'Exports with a transparent alpha channel (WebM VP9/VP8) ready to overlay on top of any video.',
    flowUploadBgImg: 'Upload Background Image',
    flowTemplatesBtn: 'Templates',
    flowTemplatesTitle: 'Choose a B-Roll Diagram Template',
    flowTemplatesSubtitle: 'Pick any 2, 3, 4, 5, 6, or 8-image layout—every frame, arrow, and text stays 100% editable.',
    flowFilterCustom: 'Custom Blank',
    flowFilterCount: (n) => `${n} Images`,
    flowFrameCountLabel: 'Images',
    flowBorderWidth: 'Frame Border Width',
    flowArrowThickness: 'Arrow Thickness',
    flowArrowReverse: 'Reverse Arrow Direction',
    flowTextBgColor: 'Box Color',
    t3dUploadImage: 'Upload Image',
    t3dUploadVideo: 'Upload Video',
    t3dAddLayer: 'Add 3D Text',
    t3dExportPng: 'Export PNG',
    t3dExportVideo: 'Export 1080p Video',
    t3dTab3D: '3D & Road',
    t3dTabFonts: 'Fonts & Color',
    t3dTabMotion: 'Timeline',
    t3dNoSelection: 'Click any 3D text on the canvas or timeline to edit its road curve, angle, font, or colors.',
    t3dScenePresets: '3D Surface & Camera Presets',
    t3dCurveBend: 'Road Curve Bend',
    t3dPitch: 'Ground Tilt (Pitch)',
    t3dYaw: 'Side Angle (Yaw)',
    t3dRoll: 'Spin / Direction (Roll)',
    t3dExtrude: '3D Extrusion Depth',
    t3dPerspective: 'Perspective Strength',
    t3dSpacing: 'Spacing',
    t3dShadow: 'Cast Ground Shadow',
    t3dFontFamily: 'Display Font Family',
    t3dColorStyles: 'Color & Material Styles',
    t3dFaceColor: 'Face Color',
    t3dGradient: 'Gradient',
    t3dGradient2: '2nd Color',
    t3dSideColor: '3D Side',
    t3dOutlineColor: 'Outline',
    t3dGlowColor: 'Glow',
    t3dNeonGlow: 'Neon Glow Blur',
    t3dAnimRoad: 'Road Sweep',
    t3dAnimRise: '3D Ground Rise',
    t3dMotionDrift: 'Camera Tracking Drift',
    t3dMotionDriftHint: 'Slowly slides the 3D text across the frame to match moving road or drone video footage.',
    frTemplatesBtn: 'Templates',
    frTemplatesTitle: 'Choose an Animated Screen Frame Template',
    frTemplatesSubtitle: 'Every frame supports custom width, height, duration, images/videos, zoom, and transparent export.',
    frBlankTemplate: 'Blank Custom Canvas',
    frBlankTemplateDesc: 'Start with a single transparent full-screen canvas and add your own custom frames.',
    frAddFrame: 'Add Frame',
    frBgTransparentShort: 'Transparent',
    frBgColorShort: 'Color BG',
    frExportVideo: 'Export Video',
    frTabSize: 'Frame & Size',
    frTabMedia: 'Media & Zoom',
    frTabMotion: 'Motion & BG',
    frNoSelection: 'Click any frame on the canvas or timeline to adjust its size, media zoom, or slide transition.',
    frQuickSizes: 'Quick Frame Sizes',
    frWidth: 'Frame Width',
    frHeight: 'Frame Height',
    frLength: 'Visible Length',
    frFrameStyle: 'Frame Style',
    frRadius: 'Corners',
    frBorder: 'Border',
    frBorderColor: 'Border Color',
    frShadow: 'Shadow',
    frRotation: 'Tilt / Rotate',
    frCaptionToggle: 'Show caption bar inside frame',
    frMediaSource: 'Frame Content (Image or Video)',
    frMediaFit: 'Auto-Fill & Fit Mode',
    frFitAutoFill: 'Auto-Fill',
    frFitInside: 'Fit Inside',
    frFitStretch: 'Stretch',
    frZoomLevel: 'Manual Media Zoom',
    frZoomOutBtn: 'Zoom Out',
    frZoomInBtn: 'Zoom In',
    frZoomMotion: 'Animated Zoom Inside Frame',
    frMotionStatic: 'Static',
    frMotionZoomIn: 'Slow Zoom In',
    frMotionZoomOut: 'Slow Zoom Out',
    frMotionCustom: 'Custom Start→End',
    frFocalPan: 'Select Visible Area (Pan)',
    frVideoControls: 'Video Playback Options',
    frVideoOffset: 'Start Trim Offset',
    frVideoSpeed: 'Playback Speed',
    frVideoLoop: 'Loop video inside frame',
    frTransitionIn: 'Entry Transition',
    frTransLeft: 'Slide from Left',
    frTransRight: 'Slide from Right',
    frTransTop: 'Slide from Top',
    frTransBottom: 'Slide from Bottom',
    frTransSlowFade: 'Slow Smooth Reveal',
    frTransSlowWipe: 'Slow Curtain Wipe',
    frTransZoom: 'Smooth Zoom Pop',
    frAnimInDur: 'Transition Slowness (Duration)',
    frTransitionOut: 'Exit Transition',
    frAddText: 'Add Text',
    frModeMoveFrame: 'Move Frame',
    frModeAdjustMedia: 'Pan / Zoom Media',
    frDropMediaHint: 'Drag image or video directly onto the selected frame, or click a frame above to assign its media.',
    frFlipH: 'Flip H',
    frFlipV: 'Flip V',
    frTextInspectorTitle: 'Custom Text Layer',
    frTextBgOpacity: 'Box Opacity',
    frSelectFrameBarHint: 'Select a frame to set its Image / Video:',
    srUploadObject: 'Upload Building / Object',
    srAutoSlices: 'Auto Slices',
    srManualCut: 'Custom Cut',
    srTabCut: 'Cut & Rise',
    srTabEffects: 'Effects (FX)',
    srTabScene: 'Scene & BG',
    srPresets: 'Quick Construction Presets',
    srSliceCount: 'Number of Floor Pieces',
    srManualCutsLabel: 'Custom Cuts',
    srManualCutHint: 'Drag across the building at any angle (or draw a curve) to slice it—cuts stay 100% invisible once placed.',
    srAutoSliceHint: 'Pieces start collapsed down and shoot upward rapidly—no visible cut lines on the building.',
    srAnimStyle: 'Collapse & Rise Style',
    srStyleTelescope: 'Telescope Up',
    srStyleCompress: 'Push Down → Lift',
    srStyleDrop: 'Drop & Stack',
    srStyleWeave: 'Side Slide Rise',
    srOrder: 'Rise Order',
    srEasing: 'Motion Feel',
    srRiseSpeed: 'Total Rise Speed',
    srWaveOverlap: 'Rapid Wave Overlap',
    srCollapseDepth: 'Collapse / Push Distance',
    srClipAtGround: 'Emerge cleanly out of ground line',
    srReverseExit: 'Collapse back down at end',
    srShowGuides: 'Show edit handles while paused',
    srEffectsHint: 'Combine multiple dust, smoke, sparks, shockwave, and impact effects together.',
    srFxDust: 'Dust & Dirt Cloud Puff',
    srFxSmoke: 'Hydraulic Smoke / Steam',
    srFxSparks: 'Construction Welding Sparks',
    srFxShockwave: 'Base Impact Shockwave Rings',
    srFxSeamGlow: 'Glowing Cut Seam Flash',
    srFxCameraShake: 'Impact Camera Shake',
    srIntensity: 'Intensity',
    srAutoCutoutObj: 'Auto-remove solid background from photo',
    srObjectScale: 'Object Size',
    srGroundLine: 'Ground Baseline Y',
    srViewCollapsed: 'Collapsed (0s)',
    srPlayRise: 'Play Rise',
    srCutShape: 'Cut Line Shape',
    srShapeStraight: 'Straight',
    srShapeSlant: 'Angled / Slant',
    srShapeAlternate: 'Alternating',
    srShapeWave: 'Curved Wave',
    srShapeZigzag: 'Zigzag',
    srCutAngle: 'Cut Tilt Angle',
    srConvertToCustom: 'Customize Each Cut Individually',
    srCutToolLine: 'Angled Slash',
    srCutToolFreehand: 'Freehand Curve',
    srCutPosLabel: 'Height',
    srCutTiltLabel: 'Tilt Angle',
    srAddAngledCut: '+ Add Cut',
    srTabSelect: '1. Select',
    srSelectBuildingBtn: 'Select Object',
    srStep1BgTitle: 'Step 1 · Remove Whole Image Background',
    srStep2SelectTitle: 'Step 2 · Pick One Building / Object to Cut',
    srToolMagicClick: 'Click Object',
    srToolLasso: 'Lasso Trace',
    srToolBox: 'Box Select',
    srSelectHintClick: 'Click directly on any single building or object in the scene—only that object will be sliced and rise.',
    srSelectHintLasso: 'Draw a freehand outline around the specific building you want to isolate and slice.',
    srSelectHintBox: 'Drag a rectangle around the specific building or object you want to slice and animate.',
    srKeepRestScene: 'Keep other buildings standing in scene',
    srSoloSelected: 'Show selected object only (solo)',
    srClearSelection: 'Use Whole Image',
    srSelectedReady: '1 Object Isolated · Cuts apply only to it',
    srProceedToCut: 'Done · Next →',
    srWholeSceneActive: 'Whole image active · Click/Lasso any object to isolate it',
    srStep1Short: '1. Select',
    srStep2Short: '2. Move',
    srStep3Short: '3. Slice',
    srStep4Short: '4. Play',
    srDoneNext: 'Done · Next →',
    srDonePlay: 'Done · Play →',
    srBackStep: '← Back',
    srMoveHint: 'Drag the object directly on the canvas to move it, adjust size, background, or shadow.',
    srResetPos: 'Reset Position',
    srOptionalBgLabel: 'Remove Background (Optional)',
    srOptionalShadowLabel: 'Show Shadow (Optional)',
    srSelectedSize: 'Selected Object Size',
    srMoveOffsetX: 'Move Left / Right',
    srMoveOffsetY: 'Move Up / Down',
    srStyleYtVideo: 'YouTube Video (16:9)',
    srStyleYtShorts: 'YouTube Shorts (9:16)',
    srAutoFitLabel: 'Video Style (Auto-Fit)',
    chTabData: 'Data & Bars',
    chTabStyle: 'Numbers & Style',
    chTabMotion: 'Motion & BG',
    chGraphType: 'Graph Type',
    chTypeBarV: 'Bar Chart',
    chTypeBarH: 'Bar Race',
    chTypeLine: 'Line Graph',
    chTypeArea: 'Area Chart',
    chTypeDonut: 'Donut / Pie',
    chTypeVersus: 'VS Meter',
    chStagesTitle: 'Timeline Stages (Rise / Fall)',
    chAddStage: '+ Add Stage',
    chStageName: 'Stage Label',
    chStageTime: 'Time (s)',
    chCategoriesTitle: 'Categories / Bars',
    chAddCategory: '+ Add Bar / Category',
    chStartVal: 'Start',
    chTargetVal: 'Target',
    chStageVal: 'Value',
    chUploadBarImg: 'Add Image',
    chChangeBarImg: 'Change Img',
    chRemoveBarImg: 'Remove',
    chBarColor: 'Bar Color',
    chChartTitle: 'Chart Title',
    chChartSubtitle: 'Subtitle',
    chShowTitle: 'Show Title',
    chShowStageBadge: 'Show Stage Badge',
    chNumberFormat: 'Number Format',
    chPrefix: 'Prefix (e.g. $)',
    chSuffix: 'Suffix (e.g. %)',
    chScaleMode: 'Y-Axis / Scale Mode',
    chScaleOverall: 'Proportional Max',
    chScaleDynamic: 'Dynamic Auto-Zoom',
    chScaleCustom: 'Custom Max',
    chCustomMax: 'Custom Axis Max',
    chImageSettings: 'Bar Image & Icon Placement',
    chImgPlaceTip: 'Top / Tip',
    chImgPlaceInside: 'Inside Bar',
    chImgPlaceAxis: 'Axis Label',
    chImgShapeCircle: 'Circle',
    chImgShapeRounded: 'Rounded',
    chImgShapeSquare: 'Square',
    chImgSize: 'Image Size',
    chBarRadius: 'Bar Corner Radius',
    chBarWidth: 'Bar Thickness',
    chLineWidth: 'Line Thickness',
    chValueSize: 'Number Text Size',
    chShowNumbers: 'Live Counting Numbers',
    chShowGrid: 'Gridlines',
    chShowAxes: 'Axis Labels',
    chShowLegend: 'Legend',
    chBarGradient: 'Gradient Gloss',
    chBarShadow: 'Soft Shadow',
    chAutoSortRace: 'Auto-Sort Bar Race',
    chEasingLabel: 'Animation Easing',
    chStaggerDelay: 'Stagger Delay Between Bars',
    chAddKeyframeHere: '+ Add Stage Here',
    chTimelineHint: 'Click any text, bar, or badge on the chart to edit it · Drag stages to re-time.',
    chBgDark: 'Cinema Dark',
    chBgLight: 'Studio Light',
    chComparisonCount: 'Number of Comparisons',
    chClickToEditHint: 'Tip: Click any bar, label, number, or title on the preview to jump straight to editing it.',
    chEditingTitleBanner: 'Editing Chart Title & Subtitle',
    chEditingStageBanner: 'Editing Timeline Stage',
    calBrowseAll: 'Browse All',
    calTabTemplates: 'Templates',
    calTabDateText: 'Date & Text',
    calTabStyleBg: 'Style & BG',
    calSearchPlaceholder: 'Search 120 calendar templates (circle, roll, flip, grid...)',
    calCatAll: 'All',
    calNoMatches: 'No calendar templates match your search.',
    calTargetDate: 'Target Date (Animation Ends Here)',
    calTodayBtn: 'Set Today',
    calDayLabel: 'Day',
    calMonthLabel: 'Month',
    calYearLabel: 'Year',
    calStartDateLabel: 'Starting Date (Animation Starts Here)',
    calStartShort: 'Start',
    calTargetShort: 'Target',
    calAutoStartHelper: 'Auto (-12d)',
    calStartAuto: 'Auto',
    calStartCustom: 'Custom',
    calStartDateHint: 'Animation starts from Starting Date and sweeps through days, months, and years to stop on Target Date.',
    calCustomTextTitle: 'Custom Text & Format',
    calHeadlineLabel: 'Headline Text',
    calSubtitleLabel: 'Subtitle / Event Note',
    calShowToggle: 'Show',
    calDateFormatLabel: 'Date Display Format',
    calShowWeekday: 'Show Weekday',
    calShowYear: 'Show Year',
    calAccentColor: 'Accent & Circle Color',
    calScaleSize: 'Calendar Size',
    calTimelineTiming: 'Timeline & Animation Speed',
    calRevealSpeed: 'Reveal / Count Speed',
    calExitAnim: 'End Behavior',
    calBgTemplate: 'Template Theme',
    calClickHint: 'Click headline, subtitle, or calendar on stage to edit directly.',
    calGalleryTitle: 'Animated Calendar & Date Templates',
    calGallerySubtitle: 'Every template supports any custom date, start date, custom text, timeline playback, and 16:9 / 9:16 video export.',
    mapToolSelect: 'Select / Move',
    mapToolAddPin: 'Add Location',
    mapToolConnect: 'Draw Arrow',
    mapUploadCustom: 'Upload Map',
    mapTabMap: 'Map',
    mapTabLocations: 'Locations',
    mapTabConnections: 'Routes',
    mapPresetsTitle: 'Quick B-Roll Map Scenarios',
    mapStyleTitle: 'Built-In Map Style',
    mapCustomUploaded: 'Uploaded Map',
    mapDimLabel: 'Map Dim (Contrast)',
    mapVignetteLabel: 'Edge Vignette',
    mapArrivalRipple: 'Arrival Ripple',
    mapAddLocationBtn: 'Add Location',
    mapClickToDrop: 'Click Map',
    mapSelectedLoc: 'Editing',
    mapLocName: 'Location Name',
    mapLocSub: 'Tag / Branch',
    mapRoleMain: 'Main Branch (HQ)',
    mapRoleBranch: 'Branch / Stop',
    mapSignStyle: 'Map Sign / Icon',
    mapUploadMarkerLogo: 'Upload Logo / Photo',
    mapSignColor: 'Sign Color',
    mapSignSize: 'Sign Size',
    mapRadarPulse: 'Radar Pulse',
    mapShowPinLabel: 'Show Label',
    mapConnectFromHere: 'Draw Connection From Here →',
    mapSelectLocHint: 'Click any location sign on the map or list below to customize its icon, label, logo, or color.',
    mapAllLocations: 'All Map Locations',
    mapPlayPattern: 'Arrow Animation Order',
    mapModeSequential: 'One by One',
    mapModeSimultaneous: 'All Together',
    mapModeWave: 'Rapid Wave',
    mapModeCustom: 'Custom Timing',
    mapQuickConnect: '1-Click Auto Connections',
    mapConnectHqAll: 'Connect Main HQ → All Branches',
    mapChainAll: 'Chain All Stops (1 → 2 → 3)',
    mapArrowSpeed: 'Arrow Travel Time',
    mapTravelerHead: 'Arrow / Traveler Icon',
    mapRouteTag: 'Route Label',
    mapAllConnections: 'Active Connections',
    mapNoConnections: 'Switch to "Draw Arrow" and click two pins on the map, or use 1-Click Auto Connect above.',
    mapHintSelect: 'Drag any location pin on the map, or click a pin/arrow/title to edit it directly.',
    mapHintAddPin: 'Click anywhere on the map to place a new location sign.',
    mapHintConnectStep1: 'Step 1: Click the starting location (e.g., Main Branch) on the map.',
    mapHintConnectStep2: 'Step 2: Now click the destination branch to draw an animated connection arrow.',
    mapSetCentralBtn: 'Make Central Point (All Lines From Here)',
    mapIsCentralBadge: 'Central Point · All lines radiate from here',
    mapCentralPointLabel: 'Central Point (Origin of All Lines)',
    mapRadiateFromCentral: 'Radiate All Lines From Selected Central Point',
    mapAutoConnectCentral: 'Auto-draw line from Central Point when adding new pins',
    mapDateRangeTitle: 'Animated Date Counter (Start → End)',
    mapStartDate: 'Starting Date',
    mapEndDate: 'Ending Date',
    mapDateStyleLabel: 'Date Display Style',
    mapDatePosLabel: 'Corner Position',
    mapShowDaysLabel: 'Animate Days + Months + Years',
    icoBrowseAll: 'Browse All',
    icoTabIcons: 'Icons',
    icoTabMotion: '3D Motion',
    icoTabMaterial: 'Material & BG',
    icoSearchPlaceholder: 'Search 1,673 icons (warning, question, twist, budget, zoom, ultra...)',
    icoFoundLabel: 'icons',
    icoAutoStyleToggle: 'Auto 3D Style',
    icoNoMatches: 'No icons match your search.',
    icoLoadMore: 'Load More Icons',
    icoMotionStyleLabel: '3D Motion Animation (14 Styles)',
    ico3DGeometryLabel: '3D Extrusion, Angle & Speed',
    icoDepth3D: '3D Depth Thickness',
    icoTiltX: '3D Tilt X',
    icoTiltY: '3D Tilt Y',
    icoSizeLabel: 'Icon Size',
    icoSpeedLabel: 'Motion Speed',
    icoFxTitle: 'Surrounding Effects (FX)',
    icoNoFxBtn: 'No Effects (Icon Only)',
    icoFxPresetsLabel: 'Surrounding Effects Presets',
    icoFxCustomMixLabel: 'Combine Multiple Effects',
    icoFxIntensity: 'Effect Intensity',
    icoFxShadow: 'Ground Shadow',
    icoFxRings: 'Shockwave Rings',
    icoFxParticles: '3D Sparkles',
    icoFxSheen: 'Specular Sheen',
    icoFxGlow: 'Radiant Glow',
    icoFxLightning: 'Electric Lightning',
    icoFxOrbitRings: '3D Orbit Rings',
    icoFxRays: 'Sunburst Rays',
    icoFxFireEmbers: 'Fire Embers',
    icoFxRadar: 'Alert Radar',
    icoFxConfetti: 'Confetti Burst',
    icoFxHud: 'Cyber Tech HUD',
    icoCaptionTitle: 'Optional Label Under Icon',
    icoMaterialLabel: '3D Surface Material (8 Finishes)',
    icoPlateLabel: '3D Backing Shape',
    icoColorLabel: '3D Colors & Line Weight',
    icoStrokeLabel: 'Icon Stroke Thickness',
    icoGalleryTitle: '3D Motion Icons Library',
    icoGallerySubtitle: 'Every icon renders in real 3D extrusion with 14 3D animations, 8 materials, and transparent alpha export.',
    msSendToTimeline: 'Add to Master Timeline',
    msImportVideo: 'Import Video',
    msImportMusic: 'Import Music',
    msImportOverlay: 'Add Image/Clip',
    msExportFinal: 'Export Final Video',
    msTabTools: 'All 11 Tools',
    msTabMedia: 'Video & Music',
    msTabLayer: 'Edit Layer',
    msToolsHeading: 'Launch Any Linked Tool Over Your Video',
    msToolsSubtext: 'Open any tool below, design your B-roll or transparent overlay, and click "Add to Master Timeline" to drop it right at your playhead.',
    msTransparentReady: 'Transparent Overlay Ready',
    msBRollClipTag: 'B-Roll / PiP Scene',
    msQuickExtras: 'Quick Direct Overlays',
    msAddQuickText: 'Quick Text',
    msMainVideosLabel: 'Main Video Track (V1)',
    msNoVideoHint: 'No video imported yet — optional! You can import a main video or build a complete animated video directly from the 11 tools + music.',
    msVolumeLabel: 'Volume',
    msMusicTracksLabel: 'Music & Voiceover Tracks (A1)',
    msNoMusicHint: 'Import background music or voiceover audio (MP3, WAV, M4A). Mixed automatically into your final exported video.',
    msBackdropAndLength: 'Canvas Backdrop & Timeline Length',
    msTotalDuration: 'Total Video Duration',
    msSelectLayerHint: 'Click any tool overlay on the preview canvas or timeline to adjust its transparency, position, size, and timing.',
    msTransparentBgToggle: 'Transparent Background',
    msTransparentBgDesc: 'Keep background clear so your main video plays behind it',
    msTimingSection: 'Timeline Timing',
    msMoveToPlayhead: 'Set to Playhead',
    msQuickPlacement: 'Quick Placement on Video',
    msLayerOrder: 'Layer Stack',
    msBringUp: 'Up',
    msSendDown: 'Down',
    msAddedToast: 'Added to Master Timeline',
    msEmptyTitle: 'All 11 Tools + Video & Music in One Timeline',
    msEmptyDesc: 'Import a main video & music track—or start directly without a video by adding opening Laptops/Books, transparent 3D Icons, Calendars, Graphs, Maps, or B-Roll scenes.',
    msStageDragHint: 'Drag any overlay directly on the video to move it · Drag the blue corner dot to resize.',
    msAddToolAtPlayhead: 'Add Tool Here',
    msOverlayTrackEmpty: 'Add any tool from the left panel to layer overlays here',
    msVideoTrackEmpty: '+ Import Main Video (Optional)',
    msAudioTrackEmpty: '+ Import Background Music / Voiceover',
    msExportReadyTitle: 'Master Video Exported',
    msModalHint: (tc) => `Adding live onto Master Timeline at ${tc} · Click "Add to Master Timeline" when ready`,
    msBackToTimeline: 'Back to Master Timeline',
    orTabObjects: 'Objects (17)',
    orTabMedia: 'Screen Media',
    orTabMotion: 'Size & BG',
    orUploadScreenMedia: 'Video / Image Inside',
    orUploadLeftPageMedia: 'Left Page Media (Optional)',
    orUsingBuiltInDemo: 'Showing live built-in demo footage — upload your own video or image anytime',
    orResetToDemo: 'Use Built-In Demo',
    orCatAll: 'All (17)',
    orCatTech: 'Tech',
    orCatPrint: 'Books & Print',
    orCatCinema: 'TV & Cinema',
    orFinishLabel: 'Body Finish & Material',
    orAccentLabel: 'Screen Glow & Accent Color',
    orPrimaryMediaTitle: 'Main Screen / Page Content',
    orSecondaryMediaTitle: 'Left Page Content (Optional)',
    orMediaFitLabel: 'Media Fit Inside Screen',
    orMediaZoomLabel: 'Zoom Inside Screen',
    orMediaPanX: 'Horizontal Pan X',
    orMediaPanY: 'Vertical Pan Y',
    orRealismLabel: 'Size, Position & Lighting',
    orScreenGlare: 'Glass Reflection Glare',
    orScreenGlow: 'Ambient Screen Glow',
    orDropShadow: 'Studio Floor Shadow',
    orLabelTextSection: 'Cover / Masthead / Caption Text',
    orShowCoverLabel: 'Show cover or masthead title on object',
    orTitlePlaceholder: 'Title / Masthead / Cover',
    orSubtitlePlaceholder: 'Subtitle / Edition note',
    orTimingSection: 'Opening & Closing Timeline',
    orClosedDelay: 'Closed Hold Before Open',
    orOpenSpeed: 'Opening Duration',
    orCloseAtEnd: 'Close / Power-Off smoothly at end',
    orEasingLabel: 'Opening Feel',
    orEaseSmooth: 'Smooth',
    orEaseSpring: 'Spring',
    orEaseDramatic: 'Dramatic',
    orEaseSnappy: 'Snappy',
    orCameraLabel: '3D Camera Motion',
    orCamStatic: 'Static',
    orCamPushIn: 'Slow Push-In',
    orCamOrbit: '3D Float',
    orCamZoomScreen: 'Zoom Into Screen',
    orObjectSize: 'Object / Newspaper Size',
    orVerticalPos: 'Vertical Position Y',
    orPhaseClosed: 'Closed / Off',
    orPhaseOpening: 'Opening',
    orPhasePlaying: 'Playing Live',
    orPhaseClosing: 'Closing',
    orDragPanHint: 'Drag directly on the canvas to move anywhere · Drag the blue corner handle to resize · Or click Auto-Fill Full Screen.',
    orCatNewspapers: 'Newspapers (6)',
    orFullScreenBtn: 'Auto-Fill Full Screen',
    orResetPositionBtn: 'Center',
    orPositionX: 'Horizontal Position X',
    orPaperBgTitle: 'Newspaper Paper Background',
    orPaperPreset: 'Default Paper',
    orPaperCustomColor: 'Custom Color',
    orPaperTransparent: 'Transparent Sheet',
    orSceneBgQuickLabel: 'Scene Background Color',
  },
  ur: {
    brand: 'وائی ٹی کرافٹ ایڈٹس',
    navAllTools: 'تمام ٹولز',
    navMasterTool: 'ماسٹر ویڈیو اسٹوڈیو',
    navBgTool: 'بیک گراؤنڈ ریمور',
    navBRollTool: 'دھبے بی رول',
    navFlowTool: 'ڈایاگرام بی رول',
    navText3DTool: '3D روڈ ٹیکسٹ',
    navFramesTool: 'اسکرین فریمز',
    navSliceRiseTool: 'بلڈنگ سلائس',
    navChartsTool: 'اینیمیٹڈ گرافز',
    navCalendarTool: '120+ کیلنڈرز',
    navMapTool: 'میپ نیٹ ورک',
    navIconsTool: '1670+ 3D آئیکنز',
    navRaceStoryTool: 'ریس اسٹوری اسٹوڈیو',
    navKeyframeFxTool: 'کی فریم FX',
    navBuildingStudioTool: 'بلڈنگز اسٹوڈیو',
    navTextMaskTool: 'ٹیکسٹ زوم',
    navAudioDuckingTool: 'آڈیو ڈکنگ',
    navReviewCommentsTool: 'ریویو کمنٹس',
    navDocHighlightTool: 'ہائی لائٹ زوم',
    navBwConverterTool: 'بلیک اینڈ وائٹ',
    navMinimalTemplatesTool: 'منیمل ٹیمپلیٹس',
    backToHub: 'تمام ٹولز',
    hubHeroTitle: 'کارٹون اور ویڈیو کریئیٹرز کے لیے تیز ویب ٹولز۔',
    hubHeroSubtitle:
      'نیچے دیے گئے کسی بھی ٹول کارڈ پر کلک کر کے اسے کھولیں۔ پورے فولڈر سے بیک گراؤنڈ ہٹائیں، رنگ کے دھبے اینیمیٹ کریں، لائف سائیکل بی رول بنائیں، 3D روڈ ٹیکسٹ لگائیں، ٹرانسپیرنٹ اسکرین فریمز بنائیں یا بلڈنگز کو پیسز میں کٹ کر کے مٹی اور دھماکہ خیز ایفیکٹس کے ساتھ اوپر اُٹھائیں۔',
    hubHeroMeta: '100% براؤزر میں پراسیسنگ · کوئی اپ لوڈ نہیں · فوری ڈاؤن لوڈ',
    openToolCta: 'ٹول کھولیں',
    card1Title: 'بلک بیک گراؤنڈ ریمور',
    card1Desc:
      'سفید، گرین، بلو، ریڈ یا کسی بھی مخصوص رنگ کے بیک گراؤنڈ والی کارٹون امیجز کا پورا فولڈر صاف کریں اور تمام ٹرانسپیرنٹ PNG ایک ZIP فولڈر میں ڈاؤن لوڈ کریں۔',
    card1Meta: 'آٹو · وائٹ · گرین · بلو · ریڈ · فولڈر زپ',
    card2Title: 'بی رول ہائی لائٹ اور دھبے اینیمیٹر',
    card2Desc:
      'تصویر اپ لوڈ کریں، گرد لائن لگا کر ٹرانسپیرنٹ رنگ بھریں، کلک پر 4 ریئلسٹک ڈیزائن کے دھبے لگائیں، ٹائم لائن پر ٹیکسٹ لکھیں اور بی رول ویڈیو ریکارڈ کریں۔',
    card2Meta: 'آؤٹ لائن فل · 4 دھبے · ٹائم لائن ٹیکسٹ · ویڈیو',
    card3Title: 'لائف سائیکل اور ڈایاگرام بی رول میکر',
    card3Desc:
      'سرکل لائف سائیکل اور دیگر ٹیمپلیٹس استعمال کریں یا خود فریمز اور ایروز ڈرا کریں۔ ہر فریم میں امیج لگائیں، ٹائم لائن ٹیکسٹ لکھیں اور بیک گراؤنڈ ریموو یا کسٹم سیٹ کر کے ویڈیو نکالیں۔',
    card3Meta: 'ٹیمپلیٹس و کسٹم · ایروز · بیک گراؤنڈ ریموو · ٹیکسٹ',
    card4Title: '3D روڈ اور پرسپیکٹیو ٹیکسٹ اسٹوڈیو',
    card4Desc:
      'تصویر یا ویڈیو میں سڑک کے موڑ کے ساتھ گھومتا ہوا 3D ٹیکسٹ لگائیں یا اوپر سے ڈرون شاٹ میں زمین پر 3D ٹیکسٹ سیٹ کریں۔ 8 ہائی امپیکٹ فونٹس، 10 کلر اسٹائلز اور 1080p ایکسپورٹ کے ساتھ۔',
    card4Meta: 'امیج اور ویڈیو · روڈ موڑ · ڈرون گراؤنڈ · 8 فونٹس',
    card5Title: 'اینیمیٹڈ اسکرین فریمز اسٹوڈیو',
    card5Desc:
      'فل اسکرین پر بائیں، دائیں، اوپر، نیچے یا آہستہ ریویل ٹرانزیشن سے آنے والے امیج اور ویڈیو فریمز بنائیں۔ فریم کی ہائٹ، وڈتھ، لینتھ، زوم ان/آؤٹ، کسٹم ٹیکسٹ اور ٹرانسپیرنٹ بیک گراؤنڈ کے ساتھ۔',
    card5Meta: 'ٹرانسپیرنٹ ڈیفالٹ · امیج و ویڈیو · زوم · ٹیکسٹ',
    card6Title: 'بلڈنگ اور آبجیکٹ سلائس رائز اینیمیٹر',
    card6Desc:
      'کسی بھی بلڈنگ (جیسے برج خلیفہ)، سٹرکچر یا آبجیکٹ کو 2 سے 40 پیسز میں کٹ کریں یا خود کٹ لائن لگائیں—سب نیچے دب کر ٹائم لائن چلتے ہی تیزی سے اوپر آئیں گے مٹی کے بادل، دھوئیں، چنگاریوں اور کیمرہ شیک ایفیکٹس کے ساتھ۔',
    card6Meta: '2–40 فلور سلائسز · مینوئل کٹ · مٹی و اسپارک FX · ویڈیو',
    card7Title: 'اینیمیٹڈ گرافز اور ڈیٹا چارٹس اسٹوڈیو',
    card7Desc:
      'ٹائم لائن پر بڑھتے اور کم ہوتے بار گرافز، بار ریس، لائن، ایریا، ڈونٹ اور مقابلہ گراف بنائیں۔ ہر پٹی کا ٹارگٹ نمبر (مثلاً 10,000 اور 90,000)، کلر اور تصویر سیٹ کریں اور یوٹیوب 16:9 یا شارٹس 9:16 ویڈیو ایکسپورٹ کریں۔',
    card7Meta: 'بار · ریس · لائن · ڈونٹ · پٹی امیج · 16:9 و شارٹس',
    card8Title: 'اینیمیٹڈ کیلنڈر اور ڈیٹ اسٹوڈیو (120+ ٹیمپلیٹس)',
    card8Desc:
      '120 اینیمیٹڈ کیلنڈر اور ڈیٹ ٹیمپلیٹس میں سے چنیں—فل کیلنڈر شیپ پر سرکل ریویل، تیزی سے بڑھتی ہوئی تاریخ جو آپ کے نمبر پر رکے، فلپ کارڈز، ڈیسک پیجز اور ٹائم لائن۔ اپنی مرضی کی تاریخ اور ٹیکسٹ سیٹ کر کے ٹائم لائن چلائیں اور ویڈیو ایکسپورٹ کریں۔',
    card8Meta: '120 ٹیمپلیٹس · سرکل ریویل · فاسٹ رول · فل کیلنڈر · ٹائم لائن',
    card9Title: 'میپ لوکیشنز اور برانچ نیٹ ورک بی رول میکر',
    card9Desc:
      'اپنا کوئی بھی میپ اپ لوڈ کریں یا بلٹ اِن ورلڈ/سٹی میپ چنیں، مین برانچ اور دیگر برانچز کے مختلف لوکیشن سائنز لگائیں، اور ان کے درمیان اینیمیٹڈ کنکشن ایروز ڈرا کریں—باری باری یا سب اکٹھے ٹائم لائن پر چلائیں اور ویڈیو نکالیں۔',
    card9Meta: 'کسٹم میپ · 10 سائنز · ایرو کنکشنز · باری باری و اکٹھے · ویڈیو',
    cardMasterTitle: 'ماسٹر ویڈیو اسٹوڈیو (تمام 11 ٹولز ایک ساتھ)',
    cardMasterDesc:
      'مرکزی ملٹی ٹریک ویڈیو ٹائم لائن جو تمام 11 ٹولز سے براہِ راست لنک ہے۔ اپنی ویڈیو اور میوزک امپورٹ کریں (یا بغیر ویڈیو کے بنائیں)، اوپر اوپننگ لیپ ٹاپ/کتاب/موبائل، ٹرانسپیرنٹ 3D آئیکنز، کیلنڈر، گراف، میپ یا کوئی بھی بی رول ڈائریکٹ ٹائم لائن پر لگا کر مکمل ویڈیو ایکسپورٹ کریں۔',
    cardMasterMeta: 'ویڈیو + میوزک ٹریکس · تمام 11 ٹولز لنکڈ · ٹرانسپیرنٹ اوورلے · مکمل ایکسپورٹ',
    card10Title: '3D موشن آئیکنز اسٹوڈیو (1,670+ آئیکنز)',
    card10Desc:
      '1,670+ سے زیادہ 3D اینیمیٹڈ آئیکنز—کویسچن مارک، ہر قسم کی وارننگ اور خطرے کے نشان، پلاٹ ٹویسٹ، بجٹ و پیسہ، میگنیفائنگ زوم، الٹرا آئیکنز اور ہر کیٹگری کے آئیکنز۔ حقیقی 3D گہرائی، 14 تھری ڈی موشنز اور ٹرانسپیرنٹ ویڈیو ایکسپورٹ کے ساتھ۔',
    card10Meta: '1,670+ آئیکنز · حقیقی 3D موشن · وارننگ و ٹویسٹ · ٹرانسپیرنٹ',
    card11Title: 'اوپننگ آبجیکٹس اور اخبار فریمز اسٹوڈیو',
    card11Desc:
      '17 مختلف 3D آبجیکٹس اور 6 قسم کے اخبارات—لیپ ٹاپ، کمپیوٹر، کتاب، موبائل، کلاسک اخبار، بریکنگ ٹیبلائیڈ، 1920 ونٹیج اخبار، ڈبل صفحہ اخبار، فنانشل پریس، ماڈرن اخبار، ٹی وی، لفافہ، بل بورڈ اور پولارائیڈ—جنہیں پکڑ کر کہیں بھی رکھیں، چھوٹا بڑا یا فل اسکرین آٹو فل کریں اور کوئی بھی بیک گراؤنڈ رنگ یا ٹرانسپیرنٹ لگائیں۔',
    card11Meta: '17 آبجیکٹس · 6 اخبارات · ڈریگ و آٹو فل · ٹرانسپیرنٹ BG',
    card12Title: 'ریس اسٹوری اسٹوڈیو (32 اسٹک مین ویڈیو ٹیمپلیٹس)',
    card12Desc:
      'سال بہ سال ڈیٹا شیٹ یا ایکسل ٹیبل کو 32 اینیمیٹڈ ویڈیو ٹیمپلیٹس—ماؤنٹین کلائمب، سیڑھی چڑھنا، ریس ٹریک، سٹی اسکائی لائن، پیسوں کا ڈھیر اور اسکور بورڈ—کسٹم اسٹک مین کریکٹرز، ایونٹ زوم کارڈز، ویب آڈیو میوزک اور 16:9 / 9:16 ویڈیو ایکسپورٹ میں بدلیں۔',
    card12Meta: '32 ٹیمپلیٹس · ایکسل گرڈ · اسٹک مین · ایونٹ زوم · ویڈیو ایکسپورٹ',
    card13Title: 'کی فریم ٹرانزیشنز اور ویڈیو FX اسٹوڈیو',
    card13Desc:
      '5 پروفیشنل کی فریم ایفیکٹس اور ٹرانزیشنز بنائیں: سمود زوم ان/آؤٹ، فیڈ ان/آؤٹ، سیم لیس کراس فیڈ، فیدر والا لینیئر ماسک ٹرانزیشن (1.5s اوورلے کراپ کے ساتھ) اور گھوسٹ فلکر ٹرانزیشن — براہِ راست ماسٹر ویڈیو اسٹوڈیو سے لنکڈ۔',
    card13Meta: 'سمود زوم · فیڈ · سیم لیس · لینیئر ماسک · گھوسٹ · ماسٹر اسٹوڈیو لنک',
    card14Title: 'ایڈیٹیبل بلڈنگز اسٹوڈیو (کمپنی، اپارٹمنٹس و ہاؤسز)',
    card14Desc:
      '12 مکمل ایڈیٹیبل بلڈنگز—کمپنی ہیڈکوارٹرز، اپارٹمنٹس اور چھوٹے ہاؤسز۔ کسی بھی ونڈو پر کلک کر کے لائٹ آن/آف کریں، دروازہ کھولیں/بند کریں، کمپنی کا نام بدلیں، باہر لوگو لگائیں، بیک گراؤنڈ بدلیں یا ٹرانسپیرنٹ رکھیں اور PNG امیج یا اینیمیٹڈ ٹائم لائن ویڈیو ایکسپورٹ کریں۔',
    card14Meta: '12 بلڈنگز · کلک لائٹس و دروازہ · نام و لوگو · PNG و ٹائم لائن',
    card15Title: 'ٹیکسٹ زوم ریویل اسٹوڈیو (Text In / Text Out)',
    card15Desc:
      'کوئی بھی ٹیکسٹ (جیسے 2023) اور امیج یا ویڈیو سیٹ کریں۔ چلاتے ہی ٹیکسٹ کے اندر سے زوم ہو کر پوری اسکرین پر امیج نکلے گی (Text Out) یا پوری امیج واپس ٹیکسٹ کے اندر جا کر ٹیکسٹ بن جائے گی (Text In) — براہِ راست ماسٹر اسٹوڈیو سے لنکڈ۔',
    card15Meta: 'ٹیکسٹ آؤٹ · ٹیکسٹ ان · دونوں سمت · ٹرانسپیرنٹ · ماسٹر اسٹوڈیو لنک',
    card16Title: 'آٹو آڈیو ڈکنگ اسٹوڈیو (8 اسٹائل ٹیمپلیٹس)',
    card16Desc:
      'اپنی اوریجنل آواز اور بیک گراؤنڈ میوزک اپ لوڈ کریں اور خودکار آڈیو ڈکنگ حاصل کریں۔ 8 پروفیشنل ڈکنگ ٹیمپلیٹس (یوٹیوب ڈاکیومنٹری، پوڈکاسٹ، سنیماٹک، شارٹس پنچ، ریڈیو ڈی جے، اسمارٹ EQ ووکل پاکٹ) میں سے چنیں اور آواز و ڈکڈ میوزک سیدھا ماسٹر ٹول کے آڈیو سیکشن میں بھیجیں۔',
    card16Meta: 'آٹو ڈکنگ · 8 ٹیمپلیٹس · ووکل پاکٹ EQ · ماسٹر آڈیو سیکشن لنک',
    card17Title: 'ریویو کمنٹس موشن اسٹوڈیو (12 ٹیمپلیٹس)',
    card17Desc:
      'کوئی بھی ویڈیو لگائیں، اس کا بیک گراؤنڈ خودکار بلر ہو جائے گا اور آگے سٹیپ بائ سٹیپ یا تیزی سے پوری اسکرین بھرنے والے ریویو کمنٹس چلیں گے۔ ہر کمنٹ کا نام اور ڈی پی بائی ڈیفالٹ مختلف اور بلر رہیں گے جبکہ باقی پورا کمنٹ ایڈیٹیبل ہوگا۔',
    card17Meta: 'بلر ویڈیو BG · سٹیپ بائ سٹیپ و فل اسکرین فلڈ · بلر نام و ڈی پی · 12 ٹیمپلیٹس',
    card18Title: 'نیوز پیپر اور امیج ہائی لائٹ زوم اسٹوڈیو',
    card18Desc:
      'کوئی بھی اخبار، آرٹیکل یا تصویر اپ لوڈ کریں اور الگ الگ رنگوں میں اہم لائنوں یا پوائنٹس کو ہائی لائٹ یا انڈر لائن کریں۔ چلاتے ہی کیمرہ اسی ترتیب سے پہلی لائن پر زوم کرے گا اور پھر سمود زوم کرتے ہوئے دسویں لائن تک جائے گا۔',
    card18Meta: 'ملٹی کلر ہائی لائٹس · انڈر لائن و باکس · سیکوینس سمود زوم · 60fps ویڈیو',
    card19Title: 'بلیک، وائٹ اور گرے ویڈیو و امیج کنورٹر',
    card19Desc:
      'کوئی بھی ویڈیو یا تصویر اپ لوڈ کریں اور اسے بلیک، وائٹ اور گرے فارمیٹ میں تبدیل کریں۔ سمود گرے اسکیل، 3-ٹون بلیک/گرے/وائٹ، سنیما نوئر اور فلم پری سیٹس، لائیو موازنہ سلائیڈر اور آڈیو کے ساتھ فوری ایکسپورٹ۔',
    card19Meta: 'ویڈیو اور امیج · بلیک، وائٹ اور گرے · 8 اسٹائلز · اوریجنل آڈیو محفوظ',
    card20Title: 'منیمل ایڈیٹنگ فل ویڈیو ٹیمپلیٹس (30–60 سیکنڈ)',
    card20Desc:
      'فل سرچ اور ڈیوریشن فلٹر کے ساتھ 29 بالکل منفرد اور نان ریپیٹنگ فل ویڈیو ٹیمپلیٹس—بشمول 9 سیم ٹو سیم ریفرنس اسٹائلز (ایڈیٹوریل کولاج، کریم برانڈنگ، برین سسٹم 1/2، فاریکس فلم نوئر، کائنیٹک ککنگ، کوبالٹ پوسٹرز، فن ٹیک پرومو، بینٹو OS ڈیش بورڈ، وارم پیچ کیس اسٹڈی)۔ ہر سین، ٹیکسٹ اور ایلیمنٹ 100% ایڈیٹیبل اور ریپلیس ایبل ہے۔',
    card20Meta: '29 فل ویڈیو ٹیمپلیٹس · 9 سیم ٹو سیم ریفرنس · 30–45s اور 55–60s · 100% ایڈیٹیبل',
    capEyebrow: 'بیس خاص ویڈیو اور آڈیو ٹولز',
    capTitle: 'بھاری سافٹ ویئر کے بغیر سیدھا براؤزر میں تیز کام کریں۔',
    cap01Title: '01. کسی بھی رنگ کا بلک بیک گراؤنڈ ہٹائیں',
    cap01Body:
      'وائٹ، گرین اسکرین، بلو، ریڈ یا کسٹم کلر پورے فولڈر سے ایک ساتھ صاف کریں اور اندرونی رنگ محفوظ رکھیں۔',
    cap02Title: '02. گرد لائن لگائیں اور ٹرانسپیرنٹ رنگ بھریں',
    cap02Body:
      'نقشے یا تصویر کے کسی بھی حصے کے گرد لائن کھینچیں اور منتخب رنگ کو ٹرانسپیرنٹ ہائی لائٹ کی صورت میں اینیمیٹ کریں۔',
    cap03Title: '03. کلک پر مختلف جگہوں پر رنگ کے دھبے',
    cap03Body:
      'تصویر پر الگ الگ جگہ کلک کریں اور ہر جگہ رنگ کے قدرتی دھبے خودکار ترتیب سے ٹائم لائن پر شامل ہوتے جائیں۔',
    cap04Title: '04. ٹائم لائن کے مطابق بی رول ویڈیو ریکارڈنگ',
    cap04Body:
      'ٹائم لائن پر ہر دھبے یا ہائی لائٹ کا وقت سیٹ کریں، ہلکا سینیما زوم شامل کریں اور مکمل بی رول ویڈیو کلپ ڈاؤن لوڈ کریں۔',
    footerNote: 'تمام امیجز اور ویڈیوز صرف آپ کے براؤزر میں بنتی ہیں اور کہیں اپ لوڈ نہیں ہوتیں۔',
    studioLabel: 'بلک بیک گراؤنڈ ریمور',
    imagesCount: (n) => `${n} امیجز`,
    selectFolder: 'فولڈر منتخب کریں',
    selectImages: 'امیجز منتخب کریں',
    addFolder: 'فولڈر شامل کریں',
    addImages: 'امیجز شامل کریں',
    exportZip: 'زپ فولڈر ڈاؤن لوڈ کریں',
    exportingZip: 'زپ بن رہی ہے...',
    dropHeadline: 'سنگل کلر بیک گراؤنڈ والی کارٹون امیجز کا فولڈر ڈراپ کریں',
    dropSubtitle:
      'وائٹ، گرین، بلو، ریڈ، بلیک یا کسی بھی مخصوص کلر کا بیک گراؤنڈ بلک میں ٹرانسپیرنٹ کریں اور تمام فائلیں ایک فولڈر میں ZIP ڈاؤن لوڈ کریں۔',
    dropHint: 'PNG، JPG، WebP اور SVG · سب فولڈرز محفوظ · براؤزر میں تیز پراسیسنگ',
    loadSamples: '6 ملٹی کلر سیمپل کارٹون آزمائیں',
    loadingSamples: 'سیمپل تیار ہو رہے ہیں...',
    dropActiveOverlay: 'بیچ میں شامل کرنے کے لیے فولڈر یا امیجز یہاں چھوڑیں',
    bgColorTarget: 'کون سا بیک گراؤنڈ رنگ ہٹانا ہے',
    colorAuto: 'آٹو',
    colorWhite: 'وائٹ',
    colorGreen: 'گرین',
    colorBlue: 'بلو',
    colorRed: 'ریڈ',
    colorBlack: 'بلیک',
    colorCustom: 'کسٹم',
    colorAutoHint: 'ہر تصویر کے بیرونی بیک گراؤنڈ رنگ (وائٹ، گرین، بلو، ریڈ وغیرہ) کو خودکار پہچانتا ہے۔',
    colorPresetHint: (label) => `${label} بیک گراؤنڈ ہٹاتا ہے اور ہر تصویر کے اصل شیڈ سے خودکار میچ کرتا ہے۔`,
    detectedColorLabel: 'ہٹایا رنگ',
    removalMode: 'بیک گراؤنڈ ہٹانے کا طریقہ',
    edgeFlood: 'صرف بیرونی حصہ',
    allWhite: 'پوری تصویر سے',
    edgeFloodDesc: 'صرف بیرونی بیک گراؤنڈ ہٹاتا ہے؛ اندرونی آنکھیں اور یکساں رنگ محفوظ رہتے ہیں۔',
    allWhiteDesc: 'تصویر کے اندر اور باہر موجود منتخب رنگ کے تمام حصے ٹرانسپیرنٹ کر دیتا ہے۔',
    colorTolerance: 'کلر ٹالرنس',
    antiHaloDefringe: 'رنگین کناروں کی صفائی',
    edgeFeather: 'کناروں کی نرمی',
    edgeChoke: 'کنارا تراش (px)',
    autoCrop: 'اضافی خالی جگہ خودکار کاٹیں',
    cropPadding: 'کنارے کا فاصلہ (px)',
    resetSettings: 'ڈیفالٹ ری سیٹ',
    zipExportSection: 'زپ فولڈر سیٹنگز',
    zipFolderName: 'زپ کے اندر فولڈر کا نام',
    filenameSuffix: 'فائل کے نام کا اضافہ (اختیاری)',
    preserveSubfolders: 'اصل سب فولڈرز برقرار رکھیں',
    toolInspect: 'معائنہ',
    toolSpotErase: 'اندرونی خلا ہٹائیں',
    toolEyedropper: 'رنگ چنیں',
    spotEraseHint: 'تصویر کے اندر کسی بند خلا (جیسے ہینڈل یا بازو کے بیچ) پر کلک کریں۔',
    eyedropperHint: 'تصویر کے بیک گراؤنڈ پر کسی بھی جگہ کلک کریں تاکہ وہی مخصوص رنگ ہٹ سکے۔',
    spotsCount: (n) => `${n} حصے صاف کیے گئے`,
    undoSpot: 'واپس',
    clearSpots: 'ری سیٹ',
    backdropChecker: 'چیکر',
    backdropDark: 'ڈارک',
    backdropGreen: 'گرین',
    backdropSplit: 'موازنہ',
    beforeLabel: 'اصل تصویر',
    afterLabel: 'ٹرانسپیرنٹ',
    downloadSingle: 'PNG محفوظ کریں',
    bgRemoved: 'ہٹایا گیا',
    queueTitle: 'امیجز کی فہرست',
    searchPlaceholder: 'فائل نام تلاش کریں...',
    filterAll: 'تمام',
    filterSpotEdited: 'اسپاٹ ایڈٹ شدہ',
    clearAll: 'سب صاف کریں',
    removeItem: 'ہٹائیں',
    exportModalTitle: 'ٹرانسپیرنٹ زپ فولڈر تیار ہو رہا ہے',
    exportProcessing: (done, total) => `${total} میں سے ${done} امیجز پراسیس ہو رہی ہیں`,
    exportCompleteTitle: 'زپ فولڈر تیار ہے',
    exportCompleteDesc: (count, folder, size) =>
      `${count} ٹرانسپیرنٹ PNG فائلیں "${folder}/" فولڈر میں محفوظ کر کے زپ بنا دی گئی (${size})۔`,
    downloadAgain: 'زپ دوبارہ ڈاؤن لوڈ کریں',
    close: 'بند کریں',
    brollStudioTitle: 'بی رول ہائی لائٹ اور دھبے اینیمیٹر',
    brollUploadImage: 'تصویر اپ لوڈ کریں',
    brollExportVideo: 'بی رول ویڈیو ریکارڈ کریں',
    brollRecording: (pct) => `ریکارڈنگ ${pct}%`,
    brollEmptyTitle: 'ہائی لائٹ اور دھبے اینیمیٹ کرنے کے لیے تصویر دیں',
    brollEmptySubtitle:
      'تصویر کے کسی حصے کے گرد لائن لگا کر ٹرانسپیرنٹ رنگ بھریں یا مختلف جگہوں پر کلک کر کے رنگ کے دھبے لگائیں، ٹائم لائن سیٹ کریں اور بی رول ویڈیو نکالیں۔',
    brollTrySample: 'یا فوری ٹیسٹ کے لیے سیمپل منتخب کریں:',
    brollToolRegion: 'لائن + رنگ',
    brollToolBlotch: 'کلک دھبے',
    brollToolBrush: 'مارکر',
    brollToolText: 'ٹیکسٹ لکھیں',
    brollToolSelect: 'منتخب / حرکت دیں',
    brollHintRegion: 'تصویر پر کسی حصے کے گرد لائن کھینچیں — چھوڑتے ہی اس میں ٹرانسپیرنٹ رنگ بھر جائے گا۔',
    brollHintBlotch: 'تصویر پر الگ الگ جگہ کلک کریں؛ ہر کلک پر رنگ کا دھبہ لگے گا اور ٹائم لائن پر خود ترتیب سے آجائے گا۔',
    brollHintBrush: 'تحریر یا راستے پر ڈریگ کر کے ٹرانسپیرنٹ ہائی لائٹر لائن لگائیں۔',
    brollHintText: 'تصویر پر جہاں چاہیں کلک کر کے ٹیکسٹ شامل کریں — یہ ٹائم لائن کے مطابق چلے گا۔',
    brollHintSelect: 'ٹائم لائن یا تصویر پر کسی مارک یا ٹیکسٹ کو منتخب کر کے رنگ، الفاظ یا جگہ تبدیل کریں۔',
    brollColorLabel: 'ہائی لائٹ رنگ',
    brollOpacity: 'شفافیت (Opacity)',
    brollBlotchSize: 'دھبے کا سائز',
    brollBlotchDesign: 'دھبے کا ڈیزائن',
    brollStyleRandom: 'رینڈم (مکس)',
    brollStyleWatercolor: 'واٹر کلر',
    brollStyleSplatter: 'انک اسپلیٹر',
    brollStyleDab: 'برش ڈیب',
    brollStyleBleed: 'انک بلیڈ',
    brollOutlineWidth: 'لائن کی موٹائی',
    brollShowOutline: 'اینیمیٹڈ بارڈر لائن دکھائیں',
    brollBlendMode: 'کلر بلینڈ',
    brollBlendMultiply: 'ملٹی پلائی (صاف)',
    brollBlendNormal: 'نارمل',
    brollTimelineSection: 'ٹائم لائن اور کیمرہ',
    brollAutoStagger: 'ہر کلک کو خودکار وقفے سے لگائیں',
    brollStaggerGap: 'دھبوں کے درمیان وقفہ',
    brollSceneDuration: 'ویڈیو کا دورانیہ',
    brollAspectLabel: 'ویڈیو فریم',
    brollKenBurns: 'ہلکا سینیما زوم',
    brollSelectedLayer: 'منتخب کردہ نشان',
    brollStartSec: 'شروع وقت',
    brollAnimSec: 'اینیمیشن رفتار',
    brollDeleteLayer: 'حذف کریں',
    brollUndoLast: 'واپس',
    brollClearMarks: 'سب صاف کریں',
    brollPlay: 'چلائیں',
    brollPause: 'روکیں',
    brollLoop: 'لوپ',
    brollTracksEmpty: 'ٹائم لائن پر کلپس بنانے کے لیے تصویر کے گرد لائن لگائیں یا دھبے کلک کریں۔',
    brollVideoReadyTitle: 'بی رول ویڈیو تیار ہے',
    brollVideoReadyDesc: (sec, size) => `آپ کی ${sec} سیکنڈ کی بی رول ویڈیو ریکارڈ ہو گئی ہے (${size})۔`,
    brollDownloadVideo: 'ویڈیو دوبارہ ڈاؤن لوڈ کریں',
    flowToolSelect: 'منتخب / ڈریگ',
    flowToolAddFrame: 'نیا فریم',
    flowToolConnect: 'ایرو جوڑیں',
    flowToolAddText: 'ٹیکسٹ لکھیں',
    flowConnectStep1: 'مرحلہ 1: کینوس پر پہلے امیج فریم پر کلک کریں۔',
    flowConnectStep2: 'مرحلہ 2: اب اگلے فریم پر کلک کریں تاکہ اینیمیٹڈ ایرو جڑ جائے۔',
    flowAddFrameHint: 'کینوس پر جہاں چاہیں کلک کر کے نیا امیج فریم شامل کریں۔',
    flowAddTextHint: 'کینوس پر کلک کر کے ٹائم لائن ٹیکسٹ لیئر شامل کریں۔',
    flowTabEdit: 'ایڈٹ',
    flowTabStyle: 'اسٹائل',
    flowTabBg: 'بیک گراؤنڈ',
    flowUploadFrameImg: 'فریم میں تصویر اپ لوڈ کریں',
    flowChangeFrameImg: 'فریم کی تصویر تبدیل کریں',
    flowRemoveFrameImg: 'تصویر ہٹائیں (آئیکن رکھیں)',
    flowFrameCaption: 'فریم کے نیچے نام / کیپشن',
    flowFrameShape: 'فریم کی شکل',
    flowFrameSize: 'فریم کا سائز',
    flowArrowStyleLabel: 'ایرو لائن اسٹائل',
    flowCurveBend: 'ایرو کا جھکاؤ (Curve)',
    flowTextLayerTitle: 'ٹائم لائن ٹیکسٹ لیئر',
    flowTextContent: 'ٹیکسٹ لکھیں',
    flowTextAnimLabel: 'ٹیکسٹ اینیمیشن',
    flowFontSize: 'فونٹ سائز',
    flowTextColor: 'ٹیکسٹ کا رنگ',
    flowTextBgBox: 'بیک گراؤنڈ باکس',
    flowEmptyInspect: 'کسی بھی امیج فریم، ایرو یا ٹیکسٹ پر کلک کریں تاکہ اسے کسٹمائز کیا جا سکے۔',
    flowVisualTheme: 'مکمل ڈیزائن تھیم',
    flowAllShapes: 'تمام فریمز کی شکل بدلیں',
    flowAllArrows: 'تمام ایروز کا اسٹائل بدلیں',
    flowBgModeTitle: 'ویڈیو کا بیک گراؤنڈ منتخب کریں',
    flowBgTransparent: 'بیک گراؤنڈ ریموو کریں (ٹرانسپیرنٹ WebM)',
    flowBgChroma: 'گرین اسکرین (Chroma #00FF00)',
    flowBgSolid: 'سنگل کسٹم رنگ',
    flowBgGradient: 'گریڈینٹ بیک گراؤنڈ',
    flowBgImage: 'اپنی تصویر بیک گراؤنڈ لگائیں',
    flowBgTransparentNote: 'یہ ویڈیو ٹرانسپیرنٹ الفا بیک گراؤنڈ (WebM) میں ایکسپورٹ ہوگی جسے کسی بھی ویڈیو پر اوورلے کیا جا سکتا ہے۔',
    flowUploadBgImg: 'بیک گراؤنڈ تصویر اپ لوڈ کریں',
    flowTemplatesBtn: 'ٹیمپلیٹس',
    flowTemplatesTitle: 'ڈایاگرام بی رول ٹیمپلیٹ منتخب کریں',
    flowTemplatesSubtitle: '2، 3، 4، 5، 6 یا 8 امیجز والی کوئی بھی ٹیمپلیٹ چنیں — ہر فریم، ایرو اور ٹیکسٹ مکمل ایڈیٹیبل ہے۔',
    flowFilterCustom: 'خالی کسٹم',
    flowFilterCount: (n) => `${n} امیجز`,
    flowFrameCountLabel: 'امیجز',
    flowBorderWidth: 'فریم بارڈر کی موٹائی',
    flowArrowThickness: 'ایرو لائن کی موٹائی',
    flowArrowReverse: 'ایرو کی سمت الٹیں',
    flowTextBgColor: 'باکس رنگ',
    t3dUploadImage: 'تصویر اپ لوڈ کریں',
    t3dUploadVideo: 'ویڈیو اپ لوڈ کریں',
    t3dAddLayer: 'نیا 3D ٹیکسٹ',
    t3dExportPng: 'PNG محفوظ کریں',
    t3dExportVideo: '1080p ویڈیو بنائیں',
    t3dTab3D: '3D اور موڑ',
    t3dTabFonts: 'فونٹ اور رنگ',
    t3dTabMotion: 'ٹائم لائن',
    t3dNoSelection: 'کینوس یا ٹائم لائن پر کسی 3D ٹیکسٹ پر کلک کریں تاکہ اس کا موڑ، زاویہ، فونٹ یا رنگ بدلا جا سکے۔',
    t3dScenePresets: '3D روڈ اور ڈرون پری سیٹس',
    t3dCurveBend: 'سڑک کا موڑ (Curve)',
    t3dPitch: 'زمین پر جھکاؤ (Pitch)',
    t3dYaw: 'سائیڈ زاویہ (Yaw)',
    t3dRoll: 'سمت گھماؤ (Roll)',
    t3dExtrude: '3D موٹائی (Depth)',
    t3dPerspective: 'پرسپیکٹیو گہرائی',
    t3dSpacing: 'فاصلہ',
    t3dShadow: 'زمینی سایہ (Shadow)',
    t3dFontFamily: 'فونٹ اسٹائل منتخب کریں',
    t3dColorStyles: 'کلر اور میٹیلک اسٹائلز',
    t3dFaceColor: 'سامنے کا رنگ',
    t3dGradient: 'گریڈینٹ',
    t3dGradient2: 'دوسرا رنگ',
    t3dSideColor: '3D سائیڈ',
    t3dOutlineColor: 'بارڈر رنگ',
    t3dGlowColor: 'گلو رنگ',
    t3dNeonGlow: 'نیون گلو چمک',
    t3dAnimRoad: 'روڈ سوئپ',
    t3dAnimRise: 'زمین سے اُبھار',
    t3dMotionDrift: 'چلتی ویڈیو کے ساتھ حرکت',
    t3dMotionDriftHint: 'چلتی سڑک یا ڈرون ویڈیو کے ساتھ میچ کرنے کے لیے 3D ٹیکسٹ کو آہستہ سے حرکت دیں۔',
    frTemplatesBtn: 'ٹیمپلیٹس',
    frTemplatesTitle: 'اینیمیٹڈ اسکرین فریم ٹیمپلیٹ منتخب کریں',
    frTemplatesSubtitle: 'ہر فریم کی وڈتھ، ہائٹ، لینتھ، امیج یا ویڈیو، زوم اور ٹرانسپیرنٹ بیک گراؤنڈ مکمل کسٹمائز کریں۔',
    frBlankTemplate: 'خالی کسٹم اسکرین',
    frBlankTemplateDesc: 'خالی ٹرانسپیرنٹ اسکرین سے شروع کریں اور اپنی مرضی کے فریمز شامل کریں۔',
    frAddFrame: 'نیا فریم',
    frBgTransparentShort: 'ٹرانسپیرنٹ',
    frBgColorShort: 'کلر بیک گراؤنڈ',
    frExportVideo: 'ویڈیو ایکسپورٹ',
    frTabSize: 'فریم اور سائز',
    frTabMedia: 'ویڈیو اور زوم',
    frTabMotion: 'ٹرانزیشن و BG',
    frNoSelection: 'کینوس یا ٹائم لائن پر کسی فریم پر کلک کریں تاکہ اس کا سائز، ویڈیو زوم یا ٹرانزیشن بدلا جا سکے۔',
    frQuickSizes: 'فوری فریم سائز',
    frWidth: 'فریم کی چوڑائی (Width)',
    frHeight: 'فریم کی اونچائی (Height)',
    frLength: 'اسکرین پر دورانیہ (Length)',
    frFrameStyle: 'فریم اسٹائل',
    frRadius: 'گول کنارے',
    frBorder: 'بارڈر',
    frBorderColor: 'بارڈر رنگ',
    frShadow: 'سایہ',
    frRotation: 'جھکاؤ (Rotate)',
    frCaptionToggle: 'فریم کے اندر ٹائٹل دکھائیں',
    frMediaSource: 'فریم میں امیج یا ویڈیو لگائیں',
    frMediaFit: 'آٹو فل اور فٹ موڈ',
    frFitAutoFill: 'آٹو فل',
    frFitInside: 'مکمل فٹ',
    frFitStretch: 'اسٹریچ',
    frZoomLevel: 'مینوئل زوم ان / آؤٹ',
    frZoomOutBtn: 'زوم آؤٹ',
    frZoomInBtn: 'زوم ان',
    frZoomMotion: 'فریم کے اندر اینیمیٹڈ زوم',
    frMotionStatic: 'ساکن',
    frMotionZoomIn: 'آہستہ زوم ان',
    frMotionZoomOut: 'آہستہ زوم آؤٹ',
    frMotionCustom: 'کسٹم شروع→آخر',
    frFocalPan: 'ویڈیو کا حصہ منتخب کریں (Pan)',
    frVideoControls: 'ویڈیو پلے بیک سیٹنگز',
    frVideoOffset: 'شروع کا وقت (Trim)',
    frVideoSpeed: 'ویڈیو رفتار',
    frVideoLoop: 'فریم میں ویڈیو لوپ کریں',
    frTransitionIn: 'فریم آنے کا ٹرانزیشن',
    frTransLeft: 'بائیں سائیڈ سے',
    frTransRight: 'دائیں سائیڈ سے',
    frTransTop: 'اوپر سے نیچے',
    frTransBottom: 'نیچے سے اوپر',
    frTransSlowFade: 'آہستہ سلو ریویل',
    frTransSlowWipe: 'سلو پردہ وائپ',
    frTransZoom: 'زوم پاپ',
    frAnimInDur: 'ٹرانزیشن کی نرمی / رفتار',
    frTransitionOut: 'فریم جانے کا ٹرانزیشن',
    frAddText: 'ٹیکسٹ لکھیں',
    frModeMoveFrame: 'فریم حرکت دیں',
    frModeAdjustMedia: 'تصویر/ویڈیو سیٹ کریں',
    frDropMediaHint: 'کسی بھی فریم کو منتخب کر کے اس میں اپنی تصویر یا ویڈیو ڈراپ یا امپورٹ کریں۔',
    frFlipH: 'اُلٹ (دائیں/بائیں)',
    frFlipV: 'اُلٹ (اوپر/نیچے)',
    frTextInspectorTitle: 'کسٹم ٹیکسٹ لیئر',
    frTextBgOpacity: 'باکس شفافیت',
    frSelectFrameBarHint: 'فریم منتخب کر کے امیج یا ویڈیو لگائیں:',
    srUploadObject: 'بلڈنگ / آبجیکٹ اپ لوڈ کریں',
    srAutoSlices: 'آٹو پیسز',
    srManualCut: 'کسٹم / ٹیڑھا کٹ',
    srTabCut: 'کٹ اور رائز',
    srTabEffects: 'ایفیکٹس (FX)',
    srTabScene: 'سین اور BG',
    srPresets: 'فوری بلڈنگ پری سیٹس',
    srSliceCount: 'فلور پیسز کی تعداد',
    srManualCutsLabel: 'اپنے کٹس (سیدھے یا ٹیڑھے)',
    srManualCutHint: 'بلڈنگ پر کسی بھی زاویے سے ڈریگ کر کے ٹیڑھا یا فری ہینڈ کٹ لگائیں — کٹ کی کوئی لائن نظر نہیں آئے گی۔',
    srAutoSliceHint: 'تمام پیسز نیچے سے تیزی سے اوپر آئیں گے — کٹ کی جگہ کوئی لائن نظر نہیں آئے گی۔',
    srAnimStyle: 'اوپر آنے کا انداز',
    srStyleTelescope: 'نیچے سے تیزی سے اوپر',
    srStyleCompress: 'دب کر اوپر اُٹھیں',
    srStyleDrop: 'اوپر سے گر کر جڑیں',
    srStyleWeave: 'سائیڈ سلائیڈ رائز',
    srOrder: 'ترتیب',
    srEasing: 'رفتار کا احساس',
    srRiseSpeed: 'اوپر آنے کا دورانیہ',
    srWaveOverlap: 'تیز ویو رفتار',
    srCollapseDepth: 'نیچے دبانے کا فاصلہ',
    srClipAtGround: 'زمین کی لائن سے صاف باہر نکلیں',
    srReverseExit: 'آخر میں واپس نیچے جائیں',
    srShowGuides: 'ایڈیٹنگ کے لیے ہینڈلز دکھائیں',
    srEffectsHint: 'مٹی کے بادل، دھواں، چنگاریاں، شاک ویو اور کیمرہ شیک ایک ساتھ ملا کر لگائیں۔',
    srFxDust: 'مٹی اور گرد کا ہلکا ایفیکٹ (Dust)',
    srFxSmoke: 'بھاپ اور دھوئیں کے بادل (Smoke)',
    srFxSparks: 'ویلڈنگ چنگاریاں (Sparks)',
    srFxShockwave: 'زمینی شاک ویو رنگز',
    srFxSeamGlow: 'کٹ لائن پر روشن فلیش',
    srFxCameraShake: 'کیمرہ امپیکٹ شیک',
    srIntensity: 'شدت',
    srAutoCutoutObj: 'تصویر کا بیک گراؤنڈ خودکار صاف کریں',
    srObjectScale: 'آبجیکٹ کا سائز',
    srGroundLine: 'زمین کی لائن (Ground Y)',
    srViewCollapsed: 'نیچے دبا ہوا (0s)',
    srPlayRise: 'اوپر اُٹھتا دیکھیں',
    srCutShape: 'کٹ کا اسٹائل / شکل',
    srShapeStraight: 'سیدھا',
    srShapeSlant: 'ٹیڑھا (Slant)',
    srShapeAlternate: 'الٹ پلٹ ٹیڑھا',
    srShapeWave: 'لہر دار (Wave)',
    srShapeZigzag: 'زگ زیگ',
    srCutAngle: 'کٹ کا جھکاؤ (Angle)',
    srConvertToCustom: 'ہر کٹ کو الگ الگ کسٹمائز کریں',
    srCutToolLine: 'ٹیڑھی کٹ لائن',
    srCutToolFreehand: 'فری ہینڈ کرو کٹ',
    srCutPosLabel: 'جگہ',
    srCutTiltLabel: 'زاویہ',
    srAddAngledCut: '+ نیا کٹ',
    srTabSelect: '1. سلیکٹ',
    srSelectBuildingBtn: 'آبجیکٹ سلیکٹ',
    srStep1BgTitle: 'مرحلہ 1 · پوری تصویر کا بیک گراؤنڈ ریموو کریں',
    srStep2SelectTitle: 'مرحلہ 2 · صرف ایک بلڈنگ / آبجیکٹ سلیکٹ کریں',
    srToolMagicClick: 'کلک سلیکٹ',
    srToolLasso: 'لا سو ڈرا',
    srToolBox: 'باکس سلیکٹ',
    srSelectHintClick: 'پوری تصویر میں کسی ایک بلڈنگ یا آبجیکٹ پر کلک کریں — صرف اسی کے کٹس لگیں گے اور وہی اوپر آئے گی۔',
    srSelectHintLasso: 'جس مخصوص بلڈنگ کو کٹ کرنا ہے اس کے گرد فری ہینڈ گھیرا ڈرا کریں۔',
    srSelectHintBox: 'مخصوص بلڈنگ یا آبجیکٹ کے گرد باکس ڈریگ کر کے اسے الگ سلیکٹ کریں۔',
    srKeepRestScene: 'باقی بلڈنگز سین میں کھڑی رکھیں',
    srSoloSelected: 'صرف سلیکٹ کی گئی بلڈنگ دکھائیں',
    srClearSelection: 'پوری تصویر رکھیں',
    srSelectedReady: '1 آبجیکٹ سلیکٹ ہو گیا · اب صرف اسی کے کٹس لگیں گے',
    srProceedToCut: 'ڈن · اگلا مرحلہ →',
    srWholeSceneActive: 'پوری تصویر سلیکٹ ہے · کسی ایک آبجیکٹ پر کلک یا گھیرا لگائیں',
    srStep1Short: '1. سلیکٹ',
    srStep2Short: '2. موو / سیٹ',
    srStep3Short: '3. سلائس',
    srStep4Short: '4. پلے',
    srDoneNext: 'ڈن · اگلا مرحلہ →',
    srDonePlay: 'ڈن · پلے کریں →',
    srBackStep: '← واپس',
    srMoveHint: 'آبجیکٹ کو کینوس پر ماؤس سے ڈریگ کر کے اپنی جگہ سیٹ کریں، سائز، بیک گراؤنڈ یا شیڈو آن/آف کریں۔',
    srResetPos: 'جگہ ری سیٹ',
    srOptionalBgLabel: 'بیک گراؤنڈ ریموو کریں (اختیاری)',
    srOptionalShadowLabel: 'شیڈو دکھائیں (اختیاری)',
    srSelectedSize: 'سلیکٹ آبجیکٹ کا سائز',
    srMoveOffsetX: 'بائیں / دائیں موو',
    srMoveOffsetY: 'اوپر / نیچے موو',
    srStyleYtVideo: 'یوٹیوب ویڈیو (16:9)',
    srStyleYtShorts: 'یوٹیوب شارٹس (9:16)',
    srAutoFitLabel: 'ویڈیو سائز (آٹو فٹ)',
    chTabData: 'ڈیٹا اور پٹیاں',
    chTabStyle: 'نمبرز اور اسٹائل',
    chTabMotion: 'موشن و بیک گراؤنڈ',
    chGraphType: 'گراف کی قسم',
    chTypeBarV: 'بار گراف',
    chTypeBarH: 'بار ریس',
    chTypeLine: 'لائن گراف',
    chTypeArea: 'ایریا گراف',
    chTypeDonut: 'ڈونٹ / پائی',
    chTypeVersus: 'مقابلہ (VS)',
    chStagesTitle: 'ٹائم لائن مراحل (بڑھنا / کم ہونا)',
    chAddStage: '+ نیا مرحلہ',
    chStageName: 'مرحلے کا نام',
    chStageTime: 'وقت (سیکنڈ)',
    chCategoriesTitle: 'کیٹگریز / پٹیاں',
    chAddCategory: '+ نئی پٹی شامل کریں',
    chStartVal: 'شروع نمبر',
    chTargetVal: 'ٹارگٹ نمبر',
    chStageVal: 'نمبر',
    chUploadBarImg: 'تصویر لگائیں',
    chChangeBarImg: 'تصویر بدلیں',
    chRemoveBarImg: 'ہٹائیں',
    chBarColor: 'پٹی کا رنگ',
    chChartTitle: 'گراف کا عنوان',
    chChartSubtitle: 'ذیلی عنوان',
    chShowTitle: 'عنوان دکھائیں',
    chShowStageBadge: 'مرحلہ بیج دکھائیں',
    chNumberFormat: 'نمبر کا فارمیٹ',
    chPrefix: 'شروع علامت (مثلاً $)',
    chSuffix: 'آخری علامت (مثلاً %)',
    chScaleMode: 'اسکیل موڈ',
    chScaleOverall: 'ٹارگٹ کے مطابق',
    chScaleDynamic: 'خودکار زوم',
    chScaleCustom: 'کسٹم حد',
    chCustomMax: 'زیادہ سے زیادہ حد',
    chImageSettings: 'پٹی پر تصویر کی سیٹنگ',
    chImgPlaceTip: 'پٹی کے اوپر',
    chImgPlaceInside: 'پٹی کے اندر',
    chImgPlaceAxis: 'نام کے ساتھ',
    chImgShapeCircle: 'گول',
    chImgShapeRounded: 'راؤنڈڈ',
    chImgShapeSquare: 'چوکور',
    chImgSize: 'تصویر کا سائز',
    chBarRadius: 'کونوں کی گولائی',
    chBarWidth: 'پٹی کی چوڑائی',
    chLineWidth: 'لائن کی موٹائی',
    chValueSize: 'نمبروں کا سائز',
    chShowNumbers: 'لائیو نمبرز دکھائیں',
    chShowGrid: 'گرڈ لائنز',
    chShowAxes: 'ایکسس لیبلز',
    chShowLegend: 'لیجنڈ دکھائیں',
    chBarGradient: 'چمکدار گریڈینٹ',
    chBarShadow: 'ہلکا شیڈو',
    chAutoSortRace: 'خودکار بار ریس ترتیب',
    chEasingLabel: 'رفتار کا انداز',
    chStaggerDelay: 'پٹیوں کے درمیان وقفہ',
    chAddKeyframeHere: '+ یہاں مرحلہ لگائیں',
    chTimelineHint: 'گراف پر کسی بھی ٹیکسٹ، پٹی یا تصویر پر کلک کر کے سیدھا ایڈٹ کریں۔',
    chBgDark: 'سینیما ڈارک',
    chBgLight: 'اسٹوڈیو لائٹ',
    chComparisonCount: 'کمپیریزن کی تعداد (پٹیاں)',
    chClickToEditHint: 'ٹپ: گراف میں جس بھی پٹی، نمبر یا ٹیکسٹ پر کلک کریں گے وہ سائیڈ میں فوراً ایڈٹ کے لیے کھل جائے گا۔',
    chEditingTitleBanner: 'گراف کا عنوان ایڈٹ ہو رہا ہے',
    chEditingStageBanner: 'ٹائم لائن مرحلہ ایڈٹ ہو رہا ہے',
    calBrowseAll: 'تمام دیکھیں',
    calTabTemplates: 'ٹیمپلیٹس',
    calTabDateText: 'تاریخ و ٹیکسٹ',
    calTabStyleBg: 'اسٹائل و بیک گراؤنڈ',
    calSearchPlaceholder: '120 کیلنڈر ٹیمپلیٹس تلاش کریں (سرکل، رول، فلپ، گرڈ...)',
    calCatAll: 'تمام',
    calNoMatches: 'کوئی کیلنڈر ٹیمپلیٹ نہیں ملا۔',
    calTargetDate: 'ٹارگٹ ڈیٹ (یہاں تک جائے / رکے)',
    calTodayBtn: 'آج کی تاریخ',
    calDayLabel: 'دن',
    calMonthLabel: 'مہینہ',
    calYearLabel: 'سال',
    calStartDateLabel: 'اسٹارٹنگ ڈیٹ (یہاں سے شروع ہو)',
    calStartShort: 'شروع',
    calTargetShort: 'ٹارگٹ',
    calAutoStartHelper: 'آٹو (-12 دن)',
    calStartAuto: 'آٹو',
    calStartCustom: 'کسٹم',
    calStartDateHint: 'اینیمیشن اسٹارٹنگ ڈیٹ سے شروع ہو کر دن، مہینے اور سال بدلتے ہوئے آپ کی ٹارگٹ ڈیٹ پر جا کر رکے گی۔',
    calCustomTextTitle: 'کسٹم ٹیکسٹ اور فارمیٹ',
    calHeadlineLabel: 'ہیڈلائن / اوپر کا ٹیکسٹ',
    calSubtitleLabel: 'ذیلی ٹیکسٹ / ایونٹ نوٹ',
    calShowToggle: 'دکھائیں',
    calDateFormatLabel: 'تاریخ کا انداز',
    calShowWeekday: 'دن کا نام دکھائیں',
    calShowYear: 'سال دکھائیں',
    calAccentColor: 'ہائی لائٹ / سرکل کلر',
    calScaleSize: 'کیلنڈر کا سائز',
    calTimelineTiming: 'ٹائم لائن اور رفتار',
    calRevealSpeed: 'اینیمیشن کی رفتار',
    calExitAnim: 'اختتامی انداز',
    calBgTemplate: 'ٹیمپلیٹ تھیم',
    calClickHint: 'پریویو پر ہیڈلائن، ٹیکسٹ یا کیلنڈر پر کلک کر کے سیدھا ایڈٹ کریں۔',
    calGalleryTitle: 'اینیمیٹڈ کیلنڈر اور ڈیٹ ٹیمپلیٹس',
    calGallerySubtitle: 'ہر ٹیمپلیٹ میں اپنی مرضی کی تاریخ، ٹیکسٹ، ٹائم لائن اور یوٹیوب 16:9 یا شارٹس 9:16 ایکسپورٹ موجود ہے۔',
    mapToolSelect: 'سلیکٹ / موو',
    mapToolAddPin: 'لوکیشن لگائیں',
    mapToolConnect: 'کنکشن ڈرا کریں',
    mapUploadCustom: 'میپ اپ لوڈ کریں',
    mapTabMap: 'میپ',
    mapTabLocations: 'لوکیشنز',
    mapTabConnections: 'کنکشنز',
    mapPresetsTitle: 'تیار شدہ میپ بی رول پری سیٹس',
    mapStyleTitle: 'بلٹ اِن میپ اسٹائل',
    mapCustomUploaded: 'اپ لوڈ شدہ میپ',
    mapDimLabel: 'میپ ڈارکنیس (کنٹراسٹ)',
    mapVignetteLabel: 'کونوں کا شیڈو',
    mapArrivalRipple: 'پہنچنے پر لہر (Ripple)',
    mapAddLocationBtn: 'نئی لوکیشن شامل کریں',
    mapClickToDrop: 'میپ پر کلک',
    mapSelectedLoc: 'ایڈٹ ہو رہا ہے',
    mapLocName: 'لوکیشن کا نام',
    mapLocSub: 'برانچ / ٹیگ',
    mapRoleMain: 'مین برانچ (HQ)',
    mapRoleBranch: 'دوسری برانچ',
    mapSignStyle: 'لوکیشن سائن / آئیکن',
    mapUploadMarkerLogo: 'لوگو / تصویر لگائیں',
    mapSignColor: 'سائن کا رنگ',
    mapSignSize: 'سائن کا سائز',
    mapRadarPulse: 'ریڈار پلس',
    mapShowPinLabel: 'نام دکھائیں',
    mapConnectFromHere: 'یہاں سے کنکشن کھینچیں ←',
    mapSelectLocHint: 'میپ یا نیچے دی گئی فہرست میں کسی بھی لوکیشن پر کلک کر کے اس کا سائن، نام یا رنگ بدلیں۔',
    mapAllLocations: 'میپ پر موجود لوکیشنز',
    mapPlayPattern: 'ایرو چلنے کا انداز',
    mapModeSequential: 'باری باری (1→2→3)',
    mapModeSimultaneous: 'سب اکٹھے',
    mapModeWave: 'تیز لہر (Wave)',
    mapModeCustom: 'کسٹم وقت',
    mapQuickConnect: 'ایک کلک آٹو کنکشن',
    mapConnectHqAll: 'مین برانچ سے تمام برانچز کنیکٹ کریں',
    mapChainAll: 'سب کو ترتیب سے جوڑیں (1→2→3)',
    mapArrowSpeed: 'ایرو پہنچنے کا وقت',
    mapTravelerHead: 'ایرو / آئیکن ہیڈ',
    mapRouteTag: 'روٹ لیبل',
    mapAllConnections: 'موجودہ کنکشنز',
    mapNoConnections: '"کنکشن ڈرا کریں" منتخب کر کے دو لوکیشنز پر کلک کریں یا اوپر آٹو کنکشن بٹن دبائیں۔',
    mapHintSelect: 'میپ پر کسی بھی لوکیشن کو ڈریگ کر کے موو کریں یا ایرو/نام پر کلک کر کے ایڈٹ کریں۔',
    mapHintAddPin: 'میپ پر جہاں بھی کلک کریں گے وہاں نئی لوکیشن کا سائن لگ جائے گا۔',
    mapHintConnectStep1: 'مرحلہ 1: میپ پر شروع والی لوکیشن (مثلاً مین برانچ) پر کلک کریں۔',
    mapHintConnectStep2: 'مرحلہ 2: اب دوسری برانچ پر کلک کریں تاکہ اینیمیٹڈ کنکشن ایرو بن جائے۔',
    mapSetCentralBtn: 'سینٹرل پوائنٹ بنائیں (ساری لائنیں یہاں سے نکلیں)',
    mapIsCentralBadge: 'سینٹرل پوائنٹ · تمام لائنیں یہاں سے نکل رہی ہیں',
    mapCentralPointLabel: 'سینٹرل پوائنٹ منتخب کریں (تمام لائنوں کا مرکز)',
    mapRadiateFromCentral: 'اس سینٹرل پوائنٹ سے تمام پوائنٹس تک لائنیں نکالیں',
    mapAutoConnectCentral: 'نئی لوکیشن لگاتے ہی سینٹرل پوائنٹ سے خودکار لائن جُڑ جائے',
    mapDateRangeTitle: 'اینیمیٹڈ تاریخ (شروع سے اختتام تک)',
    mapStartDate: 'شروع کی تاریخ (Start)',
    mapEndDate: 'آخری تاریخ (End)',
    mapDateStyleLabel: 'تاریخ کا ڈیزائن',
    mapDatePosLabel: 'اسکرین پر جگہ',
    mapShowDaysLabel: 'دن، مہینہ اور سال سب چلیں',
    icoBrowseAll: 'تمام دیکھیں',
    icoTabIcons: 'آئیکنز',
    icoTabMotion: '3D موشن',
    icoTabMaterial: 'میٹیریل و BG',
    icoSearchPlaceholder: '1,673 آئیکنز تلاش کریں (وارننگ، کویسچن، ٹویسٹ، بجٹ، زوم، الٹرا...)',
    icoFoundLabel: 'آئیکنز',
    icoAutoStyleToggle: 'آٹو 3D اسٹائل',
    icoNoMatches: 'کوئی آئیکن نہیں ملا۔',
    icoLoadMore: 'مزید آئیکنز دکھائیں',
    icoMotionStyleLabel: '3D موشن اینیمیشن (14 اسٹائلز)',
    ico3DGeometryLabel: '3D گہرائی، زاویہ اور رفتار',
    icoDepth3D: '3D موٹائی (Depth)',
    icoTiltX: '3D جھکاؤ X',
    icoTiltY: '3D جھکاؤ Y',
    icoSizeLabel: 'آئیکن سائز',
    icoSpeedLabel: 'اینیمیشن رفتار',
    icoFxTitle: 'اردگرد کے ایفیکٹس (FX)',
    icoNoFxBtn: 'کوئی ایفیکٹ نہیں (صرف آئیکن)',
    icoFxPresetsLabel: 'اردگرد ایفیکٹس پری سیٹس',
    icoFxCustomMixLabel: 'ملٹیپل ایفیکٹس ملا کر لگائیں',
    icoFxIntensity: 'ایفیکٹ کی شدت',
    icoFxShadow: 'زمینی سایہ',
    icoFxRings: 'شاک ویو رنگز',
    icoFxParticles: '3D چمک و ذرات',
    icoFxSheen: 'گلوسی چمک',
    icoFxGlow: 'بیک گراؤنڈ گلو',
    icoFxLightning: 'بجلی کے شعلے',
    icoFxOrbitRings: '3D آربٹ رنگز',
    icoFxRays: 'ایکشن کرنیں',
    icoFxFireEmbers: 'آگ و چنگاریاں',
    icoFxRadar: 'وارننگ ریڈار',
    icoFxConfetti: 'کنفیٹی برسٹ',
    icoFxHud: 'سائبر ٹیک HUD',
    icoCaptionTitle: 'آئیکن کے نیچے ٹیکسٹ (اختیاری)',
    icoMaterialLabel: '3D میٹیریل اسٹائل (8 فنشز)',
    icoPlateLabel: '3D بیک گراؤنڈ شیپ',
    icoColorLabel: '3D رنگ اور لائن کی موٹائی',
    icoStrokeLabel: 'آئیکن لائن کی موٹائی',
    icoGalleryTitle: '3D موشن آئیکنز لائبریری',
    icoGallerySubtitle: 'ہر آئیکن حقیقی 3D گہرائی، 14 تھری ڈی اینیمیشنز، 8 میٹیریلز اور ٹرانسپیرنٹ ویڈیو ایکسپورٹ کے ساتھ۔',
    msSendToTimeline: 'ماسٹر ٹائم لائن میں لگائیں',
    msImportVideo: 'ویڈیو امپورٹ کریں',
    msImportMusic: 'میوزک امپورٹ کریں',
    msImportOverlay: 'تصویر/کلپ لگائیں',
    msExportFinal: 'مکمل ویڈیو ایکسپورٹ کریں',
    msTabTools: 'تمام 11 ٹولز',
    msTabMedia: 'ویڈیو و میوزک',
    msTabLayer: 'لیئر ایڈٹ',
    msToolsHeading: 'ویڈیو کے اوپر کوئی بھی ٹول کھول کر لگائیں',
    msToolsSubtext: 'نیچے سے کوئی بھی ٹول کھولیں، اپنا اوپننگ لیپ ٹاپ، آئیکن، کیلنڈر یا بی رول بنائیں اور "ماسٹر ٹائم لائن میں لگائیں" دبا کر سیدھا ٹائم لائن پر رکھ دیں۔',
    msTransparentReady: 'ٹرانسپیرنٹ اوورلے تیار',
    msBRollClipTag: 'بی رول / پکچر ان پکچر',
    msQuickExtras: 'فوری اوورلے شامل کریں',
    msAddQuickText: 'ٹیکسٹ لکھیں',
    msMainVideosLabel: 'مین ویڈیو ٹریک (V1)',
    msNoVideoHint: 'ابھی کوئی ویڈیو امپورٹ نہیں کی — یہ اختیاری ہے! آپ ویڈیو امپورٹ کر سکتے ہیں یا بغیر ویڈیو کے تمام 11 ٹولز + میوزک سے مکمل ویڈیو بنا سکتے ہیں۔',
    msVolumeLabel: 'آواز (Volume)',
    msMusicTracksLabel: 'میوزک اور وائس اوور ٹریکس (A1)',
    msNoMusicHint: 'بیک گراؤنڈ میوزک یا وائس اوور (MP3, WAV) امپورٹ کریں — فائنل ویڈیو میں خودکار مکس ہو کر ایکسپورٹ ہوگا۔',
    msBackdropAndLength: 'بیک گراؤنڈ اور ویڈیو کا دورانیہ',
    msTotalDuration: 'مکمل ویڈیو دورانیہ',
    msSelectLayerHint: 'پریویو یا ٹائم لائن پر کسی بھی اوورلے پر کلک کریں تاکہ اس کا ٹرانسپیرنٹ بیک گراؤنڈ، جگہ، سائز اور وقت سیٹ کر سکیں۔',
    msTransparentBgToggle: 'ٹرانسپیرنٹ بیک گراؤنڈ',
    msTransparentBgDesc: 'بیک گراؤنڈ صاف رکھیں تاکہ پیچھے آپ کی ویڈیو چلتی نظر آئے',
    msTimingSection: 'ٹائم لائن وقت',
    msMoveToPlayhead: 'موجودہ وقت پر لائیں',
    msQuickPlacement: 'ویڈیو پر فوری جگہ سیٹ کریں',
    msLayerOrder: 'لیئر ترتیب',
    msBringUp: 'اوپر',
    msSendDown: 'نیچے',
    msAddedToast: 'ماسٹر ٹائم لائن میں شامل ہو گیا',
    msEmptyTitle: 'تمام 11 ٹولز + ویڈیو اور میوزک ایک ہی ٹائم لائن میں',
    msEmptyDesc: 'مین ویڈیو اور میوزک امپورٹ کریں یا بغیر ویڈیو کے سیدھا اوپننگ لیپ ٹاپ/کتاب، 3D آئیکنز، کیلنڈر، گراف، میپ اور بی رول شامل کر کے اپنی ویڈیو بنائیں۔',
    msStageDragHint: 'ویڈیو کے اوپر کسی بھی آئیکن یا بی رول کو ماؤس سے ڈریگ کر کے جگہ بدلیں · نیلے کونے سے سائز چھوٹا بڑا کریں۔',
    msAddToolAtPlayhead: 'یہاں ٹول شامل کریں',
    msOverlayTrackEmpty: 'بائیں پینل سے کوئی بھی ٹول چنیں، اوورلے یہاں ٹائم لائن پر آجائے گا',
    msVideoTrackEmpty: '+ مین ویڈیو امپورٹ کریں (اختیاری)',
    msAudioTrackEmpty: '+ بیک گراؤنڈ میوزک / وائس اوور امپورٹ کریں',
    msExportReadyTitle: 'ماسٹر ویڈیو تیار ہے',
    msModalHint: (tc) => `ماسٹر ٹائم لائن کے وقت ${tc} پر شامل ہو رہا ہے · تیار ہونے پر "ماسٹر ٹائم لائن میں لگائیں" دبائیں`,
    msBackToTimeline: 'واپس ماسٹر ٹائم لائن پر',
    orTabObjects: 'آبجیکٹس (17)',
    orTabMedia: 'اسکرین میڈیا',
    orTabMotion: 'سائز اور BG',
    orUploadScreenMedia: 'ویڈیو / امیج لگائیں',
    orUploadLeftPageMedia: 'بایاں صفحہ میڈیا (اختیاری)',
    orUsingBuiltInDemo: 'ابھی بلٹ اِن ڈیمو ویڈیو چل رہی ہے — اوپر سے اپنی ویڈیو یا تصویر لگائیں',
    orResetToDemo: 'بلٹ اِن ڈیمو لگائیں',
    orCatAll: 'تمام (17)',
    orCatTech: 'ٹیک ڈیوائسز',
    orCatPrint: 'کتاب و پرنٹ',
    orCatCinema: 'ٹی وی و سینیما',
    orFinishLabel: 'باڈی کلر اور فنش',
    orAccentLabel: 'اسکرین گلو اور ایکسنٹ رنگ',
    orPrimaryMediaTitle: 'اسکرین / صفحے کی ویڈیو یا تصویر',
    orSecondaryMediaTitle: 'بائیں صفحے کی تصویر/ویڈیو (اختیاری)',
    orMediaFitLabel: 'اسکرین میں فٹ موڈ',
    orMediaZoomLabel: 'اسکرین کے اندر زوم',
    orMediaPanX: 'دائیں / بائیں سیٹ (Pan X)',
    orMediaPanY: 'اوپر / نیچے سیٹ (Pan Y)',
    orRealismLabel: 'سائز، پوزیشن اور لائٹنگ',
    orScreenGlare: 'شیشے کی چمک (Glare)',
    orScreenGlow: 'اسکرین کی روشنی (Glow)',
    orDropShadow: 'زمینی سایہ',
    orLabelTextSection: 'کور / اخبار / کیپشن ٹیکسٹ',
    orShowCoverLabel: 'آبجیکٹ یا اخبار پر ٹائٹل دکھائیں',
    orTitlePlaceholder: 'ٹائٹل / اخبار کا نام',
    orSubtitlePlaceholder: 'سب ٹائٹل / تفصیل',
    orTimingSection: 'کھلنے اور بند ہونے کی ٹائم لائن',
    orClosedDelay: 'کھلنے سے پہلے وقفہ',
    orOpenSpeed: 'کھلنے کی رفتار / دورانیہ',
    orCloseAtEnd: 'آخر میں آہستہ بند / آف ہو',
    orEasingLabel: 'کھلنے کا احساس',
    orEaseSmooth: 'نرم (Smooth)',
    orEaseSpring: 'اسپرنگ باؤنس',
    orEaseDramatic: 'ڈرامائی سلو',
    orEaseSnappy: 'تیز (Snappy)',
    orCameraLabel: '3D کیمرہ حرکت',
    orCamStatic: 'ساکن',
    orCamPushIn: 'آہستہ زوم ان',
    orCamOrbit: '3D فلوٹ',
    orCamZoomScreen: 'اسکرین کے اندر زوم',
    orObjectSize: 'آبجیکٹ / اخبار کا سائز',
    orVerticalPos: 'اوپر / نیچے پوزیشن Y',
    orPhaseClosed: 'بند / آف',
    orPhaseOpening: 'کھل رہا ہے',
    orPhasePlaying: 'ویڈیو چل رہی ہے',
    orPhaseClosing: 'بند ہو رہا ہے',
    orDragPanHint: 'کینوس پر آبجیکٹ کو پکڑ کر کہیں بھی لے جائیں · نیلے کونے سے چھوٹا بڑا کریں · یا فل اسکرین آٹو فل دبائیں۔',
    orCatNewspapers: 'اخبارات (6)',
    orFullScreenBtn: 'آٹو فل (فل اسکرین)',
    orResetPositionBtn: 'سینٹر کریں',
    orPositionX: 'دائیں / بائیں پوزیشن X',
    orPaperBgTitle: 'اخبار کے کاغذ کا بیک گراؤنڈ',
    orPaperPreset: 'اصل کاغذ',
    orPaperCustomColor: 'کسٹم رنگ',
    orPaperTransparent: 'ٹرانسپیرنٹ پیپر',
    orSceneBgQuickLabel: 'بیک گراؤنڈ کا رنگ',
  },
};
